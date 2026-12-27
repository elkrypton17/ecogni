// Shared by all functions. Keys come only from Netlify environment variables.
export const SUPA = 'https://gexfgvglepgcfdkvqghc.supabase.co';
const PUB = 'sb_publishable_67GI6HzfW5nEvk7-cXXTag_L0wxixb0';
export const env = k => (globalThis.Netlify?.env.get(k) ?? process.env[k] ?? '').trim();
export const fail = (status, error) => Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
export const ok = o => Response.json(o, { headers: { 'Cache-Control': 'no-store' } });
const secret = () => { const k = env('SUPABASE_SECRET_KEY'); if (!k) throw Object.assign(new Error('SUPABASE_SECRET_KEY is not set'), { status: 503, code: 'setup' }); return { apikey: k, ...(k.startsWith('eyJ') ? { Authorization: 'Bearer ' + k } : {}) }; };
export async function db(path, { method = 'GET', body, prefer } = {}) {
  const r = await fetch(`${SUPA}/rest/v1/${path}`, { method, headers: { ...secret(), 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); if (!r.ok) throw Object.assign(new Error(`database ${r.status} ${t.slice(0, 300)}`), { status: 502, code: 'database' });
  return t ? JSON.parse(t) : null;
}
export const rpc = (name, body) => db('rpc/' + name, { method: 'POST', body });
/* asks Supabase who the visitor is; never trusts the browser */
export async function user(req) {
  const a = req.headers.get('authorization') || ''; if (!/^Bearer \S+$/.test(a)) return null;
  const r = await fetch(SUPA + '/auth/v1/user', { headers: { apikey: PUB, Authorization: a } }); if (!r.ok) return null;
  const u = await r.json(); return u?.id && !u.is_anonymous ? u : null;
}
export const isAdmin = async id => (await db(`profiles?id=eq.${id}&select=role`))[0]?.role === 'admin';
export const wrap = f => async (req, ctx) => { try { return await f(req, ctx); } catch (e) { console.error(e?.message); return fail(e?.status || 500, e?.code || 'error'); } };
export const paystack = async (path, body) => {
  const r = await fetch('https://api.paystack.co/' + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + env('PAYSTACK_SECRET_KEY'), 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => null); if (!r.ok || !j?.status) throw Object.assign(new Error('paystack ' + r.status + ' ' + (j?.message || '')), { status: 502, code: 'payment' }); return j.data;
};
/* the amount is always read back from Paystack, in cedis only */
export async function settle(ref) {
  const d = await paystack('transaction/verify/' + encodeURIComponent(ref));
  if (d.status !== 'success') return d.status || 'pending';
  if (d.currency !== 'GHS' || d.reference !== ref) return 'mismatch';
  return rpc('confirm_payment', { ref, paid: d.amount });
}
