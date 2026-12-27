// Starts a Paystack payment, or checks one after the student comes back.
import { randomUUID } from 'node:crypto';
import { db, user, ok, fail, env, wrap, paystack, settle } from '../lib/core.mjs';
export default wrap(async req => {
  const u = await user(req); if (!u) return fail(401, 'signin'); if (!env('PAYSTACK_SECRET_KEY')) return fail(503, 'payments');
  const { plan, reference } = await req.json().catch(() => ({}));
  if (reference) { if (typeof reference !== 'string' || !/^eco-[a-f0-9-]{36}$/.test(reference) || !(await db(`payments?reference=eq.${reference}&user_id=eq.${u.id}&select=reference`)).length) return fail(404, 'missing'); return ok({ status: await settle(reference) }); }
  if (typeof plan !== 'string' || !/^[a-z0-9-]{2,40}$/.test(plan)) return fail(400, 'bad');
  const [p] = await db(`plans?id=eq.${plan}&active=is.true`); if (!p) return fail(404, 'missing');
  const ref = 'eco-' + randomUUID(); await db('payments', { method: 'POST', body: { reference: ref, user_id: u.id, plan_id: p.id, amount_pesewas: p.price_pesewas, days: p.days } });
  const d = await paystack('transaction/initialize', { email: u.email, amount: p.price_pesewas, currency: 'GHS', reference: ref, channels: ['mobile_money', 'card'], callback_url: new URL('/', req.url).href, metadata: { plan: p.id } });
  return ok({ url: d.authorization_url });
});
export const config = { path: '/api/pay', method: 'POST', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
