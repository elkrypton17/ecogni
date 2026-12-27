// Works in the background for up to 15 minutes, then hands over to a fresh copy of itself until everything is written.
import { work, kick } from '../lib/writer.mjs';
export default async req => {
  const run = req.headers.get('x-run') || ''; if (!/^[0-9a-f-]{36}$/.test(run)) return;
  try { const next = await work(run); if (next) await kick(new URL(req.url).origin, next); } catch (e) { console.error('writer', String(e?.message).slice(0, 300)); }
};
export const config = { path: '/api/writer-run', method: 'POST', background: true };
