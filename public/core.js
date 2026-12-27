// Data, accounts, saved progress and small helpers.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const icon = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const PROG = { C: 'Computer Science and IT', N: 'Nursing', M: 'Midwifery', P: 'Physician Assistantship', L: 'Medical Laboratory Technology' };
export const DAY = 864e5;
export const sb = window.supabase.createClient('https://gexfgvglepgcfdkvqghc.supabase.co', 'sb_publishable_67GI6HzfW5nEvk7-cXXTag_L0wxixb0', { auth: { flowType: 'implicit' } });
let tt; export const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3500); };

/* small, safe markdown: everything is escaped first */
const inline = s => s.split(/(`[^`]+`)/).map(p => /^`[^`]+`$/.test(p) ? `<code>${esc(p.slice(1, -1))}</code>` : esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<i>$2</i>')).join('');
export function md(src) {
  const L = String(src).trim().split('\n'), out = []; let i = 0;
  const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim());
  while (i < L.length) {
    const l = L[i].trim();
    if (!l || /^-{3,}$/.test(l)) { i++; continue; }
    if (l.startsWith('```')) { const c = []; i++; while (i < L.length && !L[i].trim().startsWith('```')) c.push(L[i++]); i++; out.push(`<pre tabindex="0"><code>${esc(c.join('\n'))}</code></pre>`); }
    else if (/^#{1,4} /.test(l)) { out.push(`<h2>${inline(l.replace(/^#+ /, ''))}</h2>`); i++; }
    else if (/^!(tip|key|warn) /.test(l)) { const [, k, t] = l.match(/^!(\w+) (.*)/); out.push(`<p class="note ${k}"><b>${{ tip: 'Tip', key: 'Key idea', warn: 'Important' }[k]}</b>${inline(t)}</p>`); i++; }
    else if (l[0] === '|') { const rows = []; while (i < L.length && L[i].trim()[0] === '|') { const c = cells(L[i++]); if (!c.every(x => /^:?-+:?$/.test(x))) rows.push(c); } if (rows.length) out.push(`<div class="scroll" tabindex="0"><table><thead><tr>${rows[0].map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); }
    else if (/^([-*•]|\d+[.)]) /.test(l)) { const ol = /^\d/.test(l), re = ol ? /^\d+[.)] / : /^[-*•] /, it = [], start = parseInt(l) || 1; while (i < L.length && re.test(L[i].trim())) it.push(`<li>${inline(L[i++].trim().replace(re, ''))}</li>`); out.push(ol ? `<ol start="${start}">${it.join('')}</ol>` : `<ul>${it.join('')}</ul>`); }
    else { out.push(`<p>${inline(l)}</p>`); i++; }
  }
  return `<div class="md">${out.join('')}</div>`;
}

/* ---------- catalogue: a file on the device, plus what the database adds ---------- */
export let C = [], settings = { free_for_all: true, free_lessons: 2 };
const byId = new Map(); export const course = id => byId.get(id);
const index = () => { byId.clear(); C.forEach(c => byId.set(c.id, c)); };
export async function loadCatalogue() { C = await (await fetch('/catalogue.json')).json(); C.forEach(c => { c.on = new Set(c.w || []); c.ok = new Set(); }); index();
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('ecogni-k:')) { const c = byId.get(k.slice(9)), x = JSON.parse(localStorage.getItem(k)); if (c && Array.isArray(x?.k)) { c.k = x.k; c.u = x.u; c.n = 0; } } } catch { }
}
export const size = c => Math.max(c.k.length, c.n || 0);
/* the full lesson list of a course is fetched the first time it is opened, then kept on the device */
export async function ensure(c) {
  if (!c.n || !navigator.onLine) return; const { data } = await sb.from('courses').select('topics,units,planned').eq('id', c.id).maybeSingle();
  if (data?.planned) { c.k = data.topics; c.u = data.units; c.n = 0; try { localStorage.setItem('ecogni-k:' + c.id, JSON.stringify({ k: c.k, u: c.u })); } catch { } }
}
export async function refresh() {
  const [a, b, s] = await Promise.all([sb.from('courses').select('id,written,reviewed').neq('written', '{}').limit(1000), sb.from('courses').select('id,title,programmes,level,blurb,topics,written,reviewed').gt('updated_at', '2026-01-02').limit(1000), sb.from('settings').select('free_for_all,free_lessons').maybeSingle()]);
  if (s.data) settings = s.data;
  for (const r of b.data || []) { let c = course(r.id); if (!c) { c = { id: r.id, on: new Set(), ok: new Set() }; C.push(c); byId.set(r.id, c); } Object.assign(c, { t: r.title, p: r.programmes.join(''), l: r.level, b: r.blurb, k: r.topics, u: [], n: 0 }); }
  for (const r of [...a.data || [], ...b.data || []]) { const c = course(r.id); if (c) { c.on = new Set(r.written); c.ok = new Set(r.reviewed); } }
}
const words = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9+# ]/g, ' ').split(/\s+/).filter(Boolean);
export function find(q, p, l) {
  const w = words(q); return C.filter(c => (!p || c.p.includes(p)) && (!l || c.l === +l)).map(c => { if (!w.length) return [1, c]; const t = c.t.toLowerCase(), k = c.k.join(' ').toLowerCase(), b = c.b.toLowerCase(); let s = 0; for (const x of w) { const v = t.startsWith(x) ? 9 : new RegExp('(^|[^a-z])' + x.replace(/[+#]/g, '\\$&')).test(t) ? 7 : t.includes(x) ? 4 : k.includes(x) ? 2 : b.includes(x) ? 1 : 0; if (!v) return [0, c]; s += v; } return [s, c]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1].l - b[1].l || a[1].t.localeCompare(b[1].t)).map(x => x[1]);
}

/* ---------- lessons kept on this device ---------- */
let dbp; const idb = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open('ecogni', 1); r.onupgradeneeded = () => r.result.createObjectStore('lessons'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (mode, f) => { try { const d = await idb(); return await new Promise((ok, no) => { const t = d.transaction('lessons', mode), r = f(t.objectStore('lessons')); t.oncomplete = () => ok(r?.result); t.onerror = () => no(t.error); }); } catch { return undefined; } };
const lk = (c, n) => c + '/' + String(n).padStart(2, '0');
const keep = ls => store('readwrite', s => { ls.forEach(l => s.put(l, lk(l.course_id, l.n))); });
export const kept = c => store('readonly', s => s.getAll(IDBKeyRange.bound(c + '/', c + '/~'))).then(x => x || []);
export const forget = () => store('readwrite', s => s.clear());
const COLS = 'course_id,n,title,minutes,goal,body,terms,checks,cards,source,status,updated_at';
const api = async (path, body, opt = {}) => { const { data } = await sb.auth.getSession(); return fetch('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(data.session ? { Authorization: 'Bearer ' + data.session.access_token } : {}) }, body: JSON.stringify(body), ...opt }); };
export const call = async (path, body) => { let r, j; try { r = await api(path, body); j = await r.json(); } catch { throw { code: 'offline' }; } if (!r.ok || j.error) throw { code: j?.error || 'error' }; return j; };
export { api };
/* returns the finished lesson from the database, or from this device when there is no connection */
export async function getLesson(c, n) {
  const local = await store('readonly', s => s.get(lk(c, n))); if (!navigator.onLine && local) return local;
  const { data, error } = await sb.from('lessons').select(COLS).eq('course_id', c).eq('n', n).maybeSingle();
  if (data) { keep([data]); return data; } if (error && local) return local; throw { code: error ? navigator.onLine ? 'error' : 'offline' : 'soon' };
}
export async function getAll(c) {
  if (navigator.onLine) { const { data } = await sb.from('lessons').select(COLS).eq('course_id', c).order('n'); if (data?.length) { await keep(data); return data; } }
  return kept(c);
}
export const extras = async c => { try { const r = await fetch(`/content/${c}.json`); return r.ok ? await r.json() : null; } catch { return null; } };
export const HAS_CASES = new Set(['managing-adhd-autism-learning-disabilities-and-concussion', 'disorders-related-to-trauma-anxiety-and-stress', 'cognitive-psychology-and-neuropsychology']);

/* ---------- the student: account and progress ---------- */
export const me = { user: null, profile: null, sub: null }; export const staff = () => ['lecturer', 'admin'].includes(me.profile?.role), admin = () => me.profile?.role === 'admin';
const blank = () => ({ done: {}, cards: {}, exams: [], last: '', off: {}, cases: {}, out: {} }); export let S = blank();
const sk = () => 'ecogni:' + (me.user?.id || 'guest');
export const save = () => { try { localStorage.setItem(sk(), JSON.stringify(S)); } catch { } };
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export function use(user) { me.user = user; S = { ...blank(), ...(read(sk()) || {}) }; me.profile = read('ecogni-p:' + user?.id); me.sub = null; }
export async function pull() {
  if (!me.user || !navigator.onLine) return; const id = me.user.id;
  const [p, d, k, x, s] = await Promise.all([sb.from('profiles').select('name,programme,level,role,teaches').eq('id', id).maybeSingle(), sb.from('progress').select('course_id,n,done_at').limit(1000).order('done_at', { ascending: false }), sb.from('card_state').select('card,box,due').limit(1000).order('due'), sb.from('exam_results').select('course_id,score,total,at').order('at', { ascending: false }).limit(200), sb.from('subscriptions').select('ends_at').eq('user_id', id).maybeSingle()]);
  if (me.user?.id !== id) return;
  if (p.data) { me.profile = p.data; try { localStorage.setItem('ecogni-p:' + id, JSON.stringify(p.data)); } catch { } } me.sub = s.data;
  (d.data || []).forEach(r => { const q = r.course_id + '/' + r.n; if (S.out['d:' + q] !== 0) S.done[q] ||= Date.parse(r.done_at); });
  (k.data || []).forEach(r => { if (!S.out['c:' + r.card]) S.cards[r.card] = { b: r.box, d: Date.parse(r.due) }; });
  if (x.data) S.exams = [...S.exams.filter(e => e.local), ...x.data.map(r => ({ c: r.course_id, s: r.score, n: r.total, t: Date.parse(r.at) }))];
  save(); push();
}
/* changes wait in S.out until they reach the database, so nothing is lost offline */
let pushing = false;
export async function push() {
  if (pushing || !me.user || !navigator.onLine) return; pushing = true; const id = me.user.id;
  try {
    const o = { ...S.out }, d = Object.entries(o).filter(([k]) => k.startsWith('d:')), k = Object.entries(o).filter(([k]) => k.startsWith('c:')), split = q => { const i = q.lastIndexOf('/'); return [q.slice(2, i), +q.slice(i + 1)]; }, clear = l => l.forEach(([q, v]) => { if (S.out[q] === v) delete S.out[q]; });
    const add = d.filter(x => x[1]), del = d.filter(x => !x[1]);
    if (add.length && !(await sb.from('progress').upsert(add.map(([q, t]) => { const [course_id, n] = split(q); return { course_id, n, done_at: new Date(t).toISOString(), user_id: id }; }), { onConflict: 'user_id,course_id,n', ignoreDuplicates: true })).error) clear(add);
    for (const x of del) { const [c, n] = split(x[0]); if (!(await sb.from('progress').delete().eq('user_id', id).eq('course_id', c).eq('n', n)).error) clear([x]); }
    if (k.length && !(await sb.from('card_state').upsert(k.map(([q]) => { const s = S.cards[q.slice(2)]; return { user_id: id, card: q.slice(2), box: s.b, due: new Date(s.d).toISOString() }; }))).error) clear(k);
    for (const e of S.exams.filter(e => e.local)) if (!(await sb.from('exam_results').insert({ course_id: e.c, score: e.s, total: e.n })).error) delete e.local;
    save();
  } catch { } pushing = false;
}
let pt; const later = () => { save(); clearTimeout(pt); pt = setTimeout(push, 1500); };
export const setDone = (c, n, v) => { const q = c + '/' + n; if (v) S.done[q] = Date.now(); else delete S.done[q]; S.out['d:' + q] = v ? Date.now() : 0; later(); };
export const setCard = (k, b, d) => { S.cards[k] = { b, d }; S.out['c:' + k] = Date.now(); later(); };
export const addExam = (c, s, n) => { S.exams.unshift({ c, s, n, t: Date.now(), ...(me.user ? { local: 1 } : {}) }); later(); };
export const doneIn = c => { let n = 0; for (let i = size(c); i--;) if (S.done[c.id + '/' + i]) n++; return n; };
export const canRead = n => settings.free_for_all || n < settings.free_lessons || staff() || (me.sub && Date.parse(me.sub.ends_at) > Date.now());
export const WHY = { offline: 'You are offline and this lesson is not on your device yet. Connect once to open it, or download the whole course.', signin: 'Please sign in to continue.', plan: 'This lesson is part of a paid plan.', soon: 'This lesson is still being prepared. Please check back soon.', limit: 'You have reached today\'s limit. It resets at midnight.', busy: 'The AI is busy right now. Please try again in a few minutes.', ai: 'The AI could not finish this just now. Please try again.', setup: 'Ecogni is still being set up. Please check back soon.', missing: 'This is not available yet.', payments: 'Payments are not open yet.', payment: 'The payment service did not answer. You have not been charged. Please try again.', error: 'Something went wrong. Please try again.' };
export const why = e => WHY[e?.code] || WHY.error;
