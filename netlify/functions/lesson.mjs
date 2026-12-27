// Opens a lesson. If nobody has opened it before, AI writes it once and it is saved for everyone as "not yet reviewed".
import Anthropic from '@anthropic-ai/sdk';
import { db, rpc, user, fail, env, wrap } from '../lib/core.mjs';
import { MODEL, TOOL, WRITER, progs } from '../lib/prompts.mjs';
const str = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '';
export function clean(x) {
  const body = str(x?.body, 20000), checks = (Array.isArray(x?.checks) ? x.checks : []).map(c => [str(c?.question, 600), [c?.correct, ...(Array.isArray(c?.wrong) ? c.wrong : [])].map(o => str(o, 300)), str(c?.why, 600)]).filter(([q, o, w]) => q && w && o.length === 4 && o.every(Boolean) && new Set(o).size === 4);
  const terms = (Array.isArray(x?.terms) ? x.terms : []).map(t => [str(t?.term, 100), str(t?.meaning, 400)]).filter(t => t[0] && t[1]), cards = (Array.isArray(x?.cards) ? x.cards : []).map(t => [str(t?.front, 300), str(t?.back, 500)]).filter(t => t[0] && t[1]);
  if (body.length < 1200 || checks.length < 3 || cards.length < 3) return null;
  return { minutes: Math.min(20, Math.max(4, Math.round(body.split(/\s+/).length / 110))), goal: str(x.goal, 300), body, terms, checks, cards };
}
export default wrap(async req => {
  const u = await user(req); if (!u) return fail(401, 'signin');
  const { course, n } = await req.json().catch(() => ({})); if (typeof course !== 'string' || !/^[a-z0-9-]{2,120}$/.test(course) || !Number.isInteger(n) || n < 0 || n > 59) return fail(400, 'bad');
  const [c] = await db(`courses?id=eq.${course}&published=is.true&select=id,title,programmes,level,blurb,topics`); if (!c || n >= c.topics.length) return fail(404, 'missing');
  if (!await rpc('may_read', { u: u.id, c: course, i: n })) return fail(402, 'plan');
  const get = async () => (await db(`lessons?course_id=eq.${course}&n=eq.${n}`))[0], had = await get(); if (had) return Response.json({ lesson: had });
  if (!env('ANTHROPIC_BASE_URL') && !env('ANTHROPIC_API_KEY')) return fail(503, 'ai');
  if (!await rpc('take_ai', { u: u.id, k: 'lesson' })) return fail(429, 'limit');
  const ask = `Programme: ${progs(c.programmes)}\nLevel: ${c.level}\nCourse: ${c.title}. ${c.blurb}\nAll lessons in this course: ${c.topics.map((t, i) => `${i + 1}. ${t}`).join('; ')}\n\nWrite lesson ${n + 1}: "${c.topics[n]}".`;
  const write = async () => {
    const m = await new Anthropic({ maxRetries: 1 }).messages.create({ model: MODEL, max_tokens: 6000, system: WRITER, tools: [TOOL], tool_choice: { type: 'tool', name: TOOL.name }, messages: [{ role: 'user', content: ask }] });
    const x = m.stop_reason === 'max_tokens' ? null : clean(m.content.find(b => b.type === 'tool_use')?.input); if (!x) throw new Error('unusable lesson, stop: ' + m.stop_reason);
    await db('lessons?on_conflict=course_id,n', { method: 'POST', prefer: 'resolution=ignore-duplicates', body: { course_id: course, n, title: c.topics[n], source: 'ai', ...x } });
    return get();
  };
  // spaces keep the connection open while the lesson is being written
  const enc = new TextEncoder(); return new Response(new ReadableStream({ async start(s) {
    const t = setInterval(() => { try { s.enqueue(enc.encode(' ')); } catch { } }, 4000); let out;
    try { out = { lesson: await write() }; } catch (e) { console.error('lesson', course, n, String(e?.message).slice(0, 300)); out = { error: [402, 429].includes(e?.status) ? 'busy' : 'ai' }; }
    clearInterval(t); try { s.enqueue(enc.encode(JSON.stringify(out))); s.close(); } catch { }
  } }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
});
export const config = { path: '/api/lesson', method: 'POST', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
