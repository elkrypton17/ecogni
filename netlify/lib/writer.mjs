// Writes lessons ahead of time: draft, then a second pass that looks for mistakes, then save. Students never trigger this.
import Anthropic from '@anthropic-ai/sdk';
import { db, rpc } from './core.mjs';
import { MODEL, TOOL, WRITER, CHECKER, FIX, PLAN, PLANNER, progs } from './prompts.mjs';
const str = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '';
export function clean(x) {
  const body = str(x?.body, 30000), checks = (Array.isArray(x?.checks) ? x.checks : []).map(c => [str(c?.question, 600), [c?.correct, ...(Array.isArray(c?.wrong) ? c.wrong : [])].map(o => str(o, 300)), str(c?.why, 600)]).filter(([q, o, w]) => q && w && o.length === 4 && o.every(Boolean) && new Set(o).size === 4);
  const terms = (Array.isArray(x?.terms) ? x.terms : []).map(t => [str(t?.term, 100), str(t?.meaning, 400)]).filter(t => t[0] && t[1]), cards = (Array.isArray(x?.cards) ? x.cards : []).map(t => [str(t?.front, 300), str(t?.back, 500)]).filter(t => t[0] && t[1]);
  if (body.split(/\s+/).length < 600 || checks.length < 4 || cards.length < 4) return null;
  return { goal: str(x.goal, 300), body, terms, checks, cards };
}
/* applies the checker's corrections; a correction that does not match the text exactly means the lesson is written again */
export function repair(l, r) {
  if (!r || r.rewrite) return null; let s = JSON.stringify(l);
  for (const f of Array.isArray(r.fixes) ? r.fixes : []) { const a = JSON.stringify(String(f?.find ?? '')).slice(1, -1), b = JSON.stringify(String(f?.replace ?? '')).slice(1, -1); if (!a || !s.includes(a) || (a.length < 12 && s.split(a).length > 2)) return null; s = s.split(a).join(b); }
  const o = JSON.parse(s), bad = new Set(Array.isArray(r.bad_questions) ? r.bad_questions : []); o.checks = o.checks.filter((_, i) => !bad.has(i + 1));
  if (o.checks.length < 3 || o.checks.some(q => new Set(q[1]).size !== 4)) return null; o.minutes = Math.min(25, Math.max(4, Math.round(o.body.split(/\s+/).length / 110))); return o;
}
// Claude Haiku 5.5 list price in dollars per token, turned into Netlify credits (180 to the dollar)
const cost = u => ((u?.input_tokens || 0) * 1e-7 + (u?.output_tokens || 0) * 5e-7) * 180;
const use = async (system, tool, content, max, bill) => { const m = await new Anthropic({ maxRetries: 1, timeout: 170000 }).messages.create({ model: MODEL, max_tokens: max, system, tools: [tool], tool_choice: { type: 'tool', name: tool.name }, messages: [{ role: 'user', content }] }); bill(cost(m.usage)); return m.stop_reason === 'max_tokens' ? null : m.content.find(b => b.type === 'tool_use')?.input; };
export async function writeOne(c, n) {
  let credits = 0; const bill = x => { credits += x; };
  try {
    const about = `Programme: ${progs(c.programmes)}\nLevel: ${c.level}\nCourse: ${c.title}. ${c.blurb}\nAll lessons in this course: ${c.topics.map((t, i) => `${i + 1}. ${t}`).join('; ')}`;
    const l = clean(await use(WRITER, TOOL, `${about}\n\nWrite lesson ${n + 1}: "${c.topics[n]}".`, 9000, bill)); if (!l) throw new Error('unusable draft');
    const o = repair(l, await use(CHECKER, FIX, `${about}\n\nCheck lesson ${n + 1}: "${c.topics[n]}".\n\nGOAL: ${l.goal}\n\nLESSON\n${l.body}\n\nTERMS\n${l.terms.map(t => t.join(': ')).join('\n')}\n\nQUESTIONS\n${l.checks.map((q, i) => `${i + 1}. ${q[0]}\nMarked correct: ${q[1][0]}\nMarked wrong: ${q[1].slice(1).join(' | ')}\nExplanation: ${q[2]}`).join('\n')}\n\nFLASHCARDS\n${l.cards.map(t => t.join(' => ')).join('\n')}`, 3000, bill)); if (!o) throw new Error('did not pass the check');
    await db('lessons?on_conflict=course_id,n', { method: 'POST', prefer: 'resolution=ignore-duplicates', body: { course_id: c.id, n, title: c.topics[n], source: 'ai', ...o } }); return { credits };
  } catch (e) { return { credits, error: e }; }
}
/* turns a course's 8 units into 24 lesson titles; only for courses that have no lessons yet */
export function tidy(x, units) {
  const u = Array.isArray(x?.units) ? x.units : [], k = u.flatMap(y => Array.isArray(y?.lessons) ? y.lessons.map(t => str(t, 110).replace(/\.$/, '')) : []);
  return u.length === units.length && u.every(y => y?.lessons?.length === 3) && k.every(t => t.length > 3) && new Set(k.map(t => t.toLowerCase())).size === k.length ? { topics: k, units: units.map((t, i) => ({ t, from: i * 3, to: i * 3 + 3 })) } : null;
}
export async function planOne(c) {
  let credits = 0;
  try {
    const p = tidy(await use(PLANNER, PLAN, `Programme: ${progs(c.programmes)}\nLevel: ${c.level}\nCourse: ${c.title}. ${c.blurb}\nUnits:\n${c.topics.map((t, i) => `${i + 1}. ${t}`).join('\n')}`, 2500, x => { credits += x; }), c.topics); if (!p) throw new Error('unusable plan');
    const [r] = await db(`courses?id=eq.${c.id}&planned=is.false&written=eq.{}`, { method: 'PATCH', prefer: 'return=representation', body: { ...p, planned: true } }); if (!r) throw new Error('plan not saved'); return { credits, plan: p };
  } catch (e) { return { credits, error: e }; }
}
/* whole courses at a time: first the ones that serve most programmes, then by level */
export async function queue(fails = {}) {
  const cs = await db('courses?published=is.true&select=id,title,programmes,level,blurb,topics,written,planned&limit=1000'); cs.sort((a, b) => (b.written.length > 0) - (a.written.length > 0) || b.programmes.length - a.programmes.length || a.level - b.level || a.id.localeCompare(b.id));
  const all = cs.flatMap(c => !c.planned ? [{ c, n: 'plan' }] : c.topics.map((_, n) => ({ c, n })).filter(x => !c.written.includes(x.n))), size = c => c.planned ? c.topics.length : c.topics.length * 3, many = l => l.reduce((a, x) => a + (x.n === 'plan' ? size(x.c) : 1), 0), todo = all.filter(x => (fails[x.c.id + '/' + x.n] || 0) < 3);
  return { total: cs.reduce((a, c) => a + size(c), 0), left: many(all), skipped: many(all) - many(todo), todo };
}
export const state = async () => (await db('writer?id=is.true'))[0];
export const set = (body, q = '') => db('writer?id=is.true' + q, { method: 'PATCH', prefer: 'return=representation', body });
export const kick = async (origin, run) => { const r = await fetch(origin + '/api/writer-run', { method: 'POST', headers: { 'x-run': run } }); if (!r.ok) throw new Error('writer did not start ' + r.status); };
export async function work(run, ms = 11.5 * 6e4, wide = 24) {
  const next = crypto.randomUUID(), [w] = await set({ run: next, beat: new Date().toISOString() }, `&run=eq.${run}&running=is.true`); if (!w) return null; // another copy already took over
  const { todo } = await queue(w.fails), end = Date.now() + ms; let go = w.spent_credits < w.cap_credits, stop = '', bad = 0, used = +w.spent_credits, busy = 0; const room = .9; // credits held back for each lesson still being written
  const one = async () => { while (go && !stop && Date.now() < end) { if (used + (busy + 1) * room > w.cap_credits) { if (!busy) go = false; if (!busy || used + room > w.cap_credits) return; await new Promise(f => setTimeout(f, 200)); continue; } const x = todo.shift(); if (!x) { if (!busy) return; await new Promise(f => setTimeout(f, 200)); continue; } busy++; const k = x.c.id + '/' + x.n, plan = x.n === 'plan', r = plan ? await planOne(x.c) : await writeOne(x.c, x.n); busy--; if (r.plan) { Object.assign(x.c, r.plan); todo.unshift(...r.plan.topics.map((_, n) => ({ c: x.c, n }))); } used += r.credits; const net = /Connection|Timeout/.test(r.error?.constructor?.name || ''), s = r.error?.status || (net ? 503 : 0);
    if (s === 402 || s === 401 || s === 403) stop = 'credits'; const wait = s === 429 || s >= 500; if (r.error) { console.error(k, String(r.error.message).slice(0, 200)); if (++bad >= (wait ? 400 : 25)) stop ||= wait ? 'busy' : 'error'; } else bad = 0;
    if (!await rpc('writer_add', { credits: +r.credits.toFixed(4), saved: r.error || plan ? 0 : 1, failed: r.error && !s ? k : null })) go = false;
    if (wait && !stop) { todo.unshift(x); await new Promise(f => setTimeout(f, work.pause ?? 20000)); } else if (r.error && !s) todo.push(x); } };
  // a lesson that failed goes to the back of the queue, and is given up after three tries
  const tries = { ...w.fails }, push = todo.push.bind(todo); todo.push = x => { const k = x.c.id + '/' + x.n; tries[k] = (tries[k] || 0) + 1; return tries[k] < 3 ? push(x) : 0; };
  await Promise.all(Array.from({ length: wide }, one));
  if (todo.length && used + room > w.cap_credits) go = false; const s = await state(); if (!s.running || s.run !== next) return null;
  const note = stop || (!go ? 'limit' : !todo.length && Date.now() < end ? 'done' : ''); if (note) { await set({ running: false, note }); return null; } return next;
}
