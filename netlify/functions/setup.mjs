// Admin only: shows what is connected, and loads the catalogue. Loading never overwrites anything already in the database.
import { db, user, isAdmin, ok, fail, env, wrap } from '../lib/core.mjs';
import { courses, lessons } from '../lib/seed.mjs';
export default wrap(async req => {
  const u = await user(req); if (!u) return fail(401, 'signin'); if (!await isAdmin(u.id)) return fail(403, 'admin');
  const { load } = await req.json().catch(() => ({}));
  if (load) {
    await db('courses?on_conflict=id', { method: 'POST', prefer: 'resolution=ignore-duplicates', body: courses.map(c => ({ id: c.id, title: c.t, programmes: [...c.p], level: c.l, blurb: c.b, topics: c.k, units: c.u || [], planned: !!c.u, updated_at: '2026-01-01T00:00:00Z' })) });
    for (let i = 0; i < lessons.length; i += 40) await db('lessons?on_conflict=course_id,n', { method: 'POST', prefer: 'resolution=ignore-duplicates', body: lessons.slice(i, i + 40) });
  }
  return ok({ ai: !!(env('ANTHROPIC_BASE_URL') || env('ANTHROPIC_API_KEY')), payments: !!env('PAYSTACK_SECRET_KEY'), testPayments: env('PAYSTACK_SECRET_KEY').startsWith('sk_test_'), loaded: load ? { courses: courses.length, lessons: lessons.length } : null });
});
export const config = { path: '/api/setup', method: 'POST' };
