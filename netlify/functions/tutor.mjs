import Anthropic from '@anthropic-ai/sdk';
import { db, rpc, user, fail, env, wrap } from '../lib/core.mjs';
import { MODEL, TUTOR, progs } from '../lib/prompts.mjs';
export default wrap(async req => {
  const u = await user(req); if (!u) return fail(401, 'signin');
  const { messages: m, course, n } = await req.json().catch(() => ({}));
  if (!Array.isArray(m) || !m.length || m.length > 24 || m[0]?.role !== 'user' || m.at(-1).role !== 'user' || !m.every(x => ['user', 'assistant'].includes(x?.role) && typeof x.content === 'string' && x.content.trim()) || m.reduce((k, x) => k + x.content.length, 0) > 30000) return fail(400, 'bad');
  if (!env('ANTHROPIC_BASE_URL') && !env('ANTHROPIC_API_KEY')) return fail(503, 'ai');
  if (!await rpc('take_ai', { u: u.id, k: 'tutor' })) return fail(429, 'limit');
  let ctx = 'The student has no lesson open.';
  if (typeof course === 'string' && /^[a-z0-9-]{2,120}$/.test(course)) {
    const [c] = await db(`courses?id=eq.${course}&select=title,programmes,level,topics`);
    if (c) { ctx = `COURSE OPEN: ${c.title} (${progs(c.programmes)}, level ${c.level}). Lessons: ${c.topics.join('; ')}`;
      if (Number.isInteger(n) && await rpc('may_read', { u: u.id, c: course, i: n })) { const [l] = await db(`lessons?course_id=eq.${course}&n=eq.${n}&select=title,body,status`); if (l) ctx += `\nLESSON OPEN: ${l.title}${l.status === 'reviewed' ? '' : ' (not yet reviewed by a lecturer; correct it if you see an error)'}\n${l.body}`; } }
  }
  let s; try { s = await new Anthropic({ maxRetries: 1 }).messages.create({ model: MODEL, max_tokens: 1500, stream: true, system: TUTOR + '\n\n' + ctx, messages: m.map(({ role, content }) => ({ role, content })) }, { signal: req.signal }); }
  catch (e) { console.error('tutor', e?.status, String(e?.message).slice(0, 300)); return fail([402, 429].includes(e?.status) ? 429 : 502, [402, 429].includes(e?.status) ? 'busy' : 'ai'); }
  const enc = new TextEncoder(), row = o => enc.encode('data: ' + JSON.stringify(o) + '\n\n');
  return new Response(new ReadableStream({
    async start(c) { try { for await (const e of s) { if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') c.enqueue(row({ t: e.delta.text })); else if (e.type === 'message_delta' && e.delta.stop_reason === 'max_tokens') c.enqueue(row({ cut: 1 })); } } catch (e) { console.error('stream', String(e?.message).slice(0, 200)); try { c.enqueue(row({ error: 'ai' })); } catch { } } try { c.close(); } catch { } },
    cancel() { s.controller?.abort(); }
  }), { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store' } });
});
export const config = { path: '/api/tutor', method: 'POST', rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
