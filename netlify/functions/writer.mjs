// Admin only: progress, start and stop for the lesson writer.
import { user, isAdmin, ok, fail, env, wrap } from '../lib/core.mjs';
import { state, set, queue, kick } from '../lib/writer.mjs';
export default wrap(async req => {
  const u = await user(req); if (!u) return fail(401, 'signin'); if (!await isAdmin(u.id)) return fail(403, 'admin');
  const { start, stop } = await req.json().catch(() => ({})); let w = await state();
  if (stop) await set({ running: false, note: 'stopped' });
  if (start !== undefined) {
    if (!Number.isInteger(start) || start < 5 || start > 20000) return fail(400, 'bad'); if (!env('ANTHROPIC_BASE_URL') && !env('ANTHROPIC_API_KEY')) return fail(503, 'ai');
    if (!w.running) { const run = crypto.randomUUID(); await set({ running: true, run, cap_credits: start, spent_credits: 0, fails: {}, note: '', beat: new Date().toISOString() }); try { await kick(new URL(req.url).origin, run); } catch (e) { await set({ running: false, note: 'error' }); throw e; } }
  }
  w = await state(); const q = await queue(w.fails);
  return ok({ running: w.running, cap: +w.cap_credits, spent: +w.spent_credits, all: +w.total_credits, written: w.written, note: w.note, total: q.total, left: q.left, skipped: q.left - q.todo.length });
});
export const config = { path: '/api/writer', method: 'POST' };
