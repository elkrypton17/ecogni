// Paystack calls this when a payment finishes. The signature is checked, then the payment is read back from Paystack.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env, fail, ok, wrap, settle } from '../lib/core.mjs';
export default wrap(async req => {
  const k = env('PAYSTACK_SECRET_KEY'); if (!k) return fail(503, 'payments');
  const raw = await req.text(), want = Buffer.from(createHmac('sha512', k).update(raw).digest('hex')), got = Buffer.from(req.headers.get('x-paystack-signature') || '');
  if (want.length !== got.length || !timingSafeEqual(want, got)) return fail(401, 'signature');
  const e = JSON.parse(raw), ref = e?.data?.reference; if (e?.event === 'charge.success' && /^eco-[a-f0-9-]{36}$/.test(ref || '')) await settle(ref);
  return ok({ received: true });
});
export const config = { path: '/api/paystack', method: 'POST' };
