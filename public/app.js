import { $, $$, esc, shuffle, icon, PROG, DAY, sb, toast, md, C, course, size, ensure, loadCatalogue, refresh, find, kept, forget, call, getLesson, getAll, extras, HAS_CASES, me, staff, admin, S, save, use, pull, push, setDone, setCard, addExam, doneIn, canRead, settings, why } from './core.js';
import { initTutor, openTutor, closeTutor, readAloud, setContext } from './tutor.js';
const main = $('#main'), P = 'CNMPL', bar = p => `<div class="bar" role="img" aria-label="${p}% complete"><i style="width:${p}%"></i></div>`, pct = c => Math.round(doneIn(c) / size(c) * 100);
const go = h => { location.hash = h; }, wait = '<section class="wrap band narrow"><p class="dim" role="status">Loading…</p></section>';
const ART = {
  C: '<path d="M250 45 180 100l70 55M390 45l70 55-70 55M345 30l-50 140" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><g fill="#fff" opacity=".28"><rect x="40" y="60" width="90" height="12" rx="6"/><rect x="40" y="94" width="60" height="12" rx="6"/><rect x="40" y="128" width="104" height="12" rx="6"/><rect x="510" y="60" width="60" height="12" rx="6"/><rect x="510" y="94" width="96" height="12" rx="6"/><rect x="510" y="128" width="70" height="12" rx="6"/></g>',
  N: '<path d="M0 110h200l24-46 38 96 36-134 34 84h308" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M470 34h34v28h28v34h-28v28h-34V96h-28V62h28z" fill="#fff" opacity=".3"/>',
  M: '<circle cx="320" cy="150" r="140" fill="#fff" opacity=".16"/><circle cx="320" cy="150" r="102" fill="#fff" opacity=".22"/><circle cx="296" cy="98" r="30" fill="#fff"/><path d="M288 138c44-10 82 16 82 62h-104c-10-28 0-52 22-62z" fill="#fff"/>',
  P: '<path d="M190 0v62a62 62 0 0 0 124 0V0M252 124c0 70 150 66 150-12" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/><circle cx="402" cy="82" r="27" fill="none" stroke="#fff" stroke-width="15"/><circle cx="402" cy="82" r="8" fill="#fff"/>',
  L: '<path d="M284 18h72M300 18v52l-66 108h172L340 70V18" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M266 126h108l32 52H234z" fill="#fff" opacity=".45"/><g fill="#fff" opacity=".35"><circle cx="110" cy="70" r="24"/><circle cx="160" cy="130" r="15"/><circle cx="500" cy="62" r="17"/><circle cx="548" cy="122" r="27"/></g>'
};
const art = p => `<svg viewBox="0 0 640 180" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${ART[p]}</svg>`;
const row = c => { const d = doneIn(c); return `<li><a href="#c/${c.id}" style="grid-template-columns:minmax(0,1fr) auto"><span><h3>${esc(c.t)}</h3><p>${esc(c.b)}</p></span><span class="tag ${d ? 'on' : ''}">${d ? d + ' of ' + size(c) : 'Level ' + c.l}</span></a></li>`; };
const mine = () => { const s = new Set(Object.entries(S.done).sort((a, b) => b[1] - a[1]).map(([k]) => k.slice(0, k.lastIndexOf('/')))); if (S.last) s.add(S.last.slice(0, S.last.lastIndexOf('/'))); return [...s].map(course).filter(Boolean); };
const dueAll = () => Object.entries(S.cards).filter(([, v]) => v.d <= Date.now()).length;

/* ---------- pages ---------- */
function home() {
  const l = S.last && S.last.lastIndexOf('/'), lc = l && course(S.last.slice(0, l)), ln = l && +S.last.slice(l + 1), due = dueAll(), p = me.profile?.programme, n = C.reduce((a, c) => a + size(c), 0);
  const prog = k => `<a class="prog" data-p="${k}" href="#p/${k}"><h2>${PROG[k]}</h2><p>${C.filter(c => c.p.includes(k)).length} courses</p>${art(k)}</a>`;
  return `<section class="wrap hero"><h1>${me.user ? `Hello${me.profile?.name ? ', ' + esc(me.profile.name.split(' ')[0]) : ''}.` : 'Everything you study. One place.'}</h1><p>${me.user ? 'What are we learning today?' : `${C.length} courses for students in Ghana, with lessons, flashcards, exams and an AI tutor.`}</p><form class="search" data-form="search" role="search"><input type="search" name="q" aria-label="Search courses" placeholder="Search ${C.length} courses" autocomplete="off"></form>${me.user ? '' : '<div class="row" style="margin-top:20px"><a class="btn" href="#join">Create a free account</a><a class="btn alt" href="#signin">Sign in</a></div>'}</section>
${lc && lc.k[ln] ? `<section class="wrap" style="padding-top:28px"><div class="panel on-white rowline" style="border:0"><div><p class="small dim">Continue</p><h3>${esc(lc.k[ln])}</h3><p class="dim small">${esc(lc.t)}</p></div><a class="btn" href="#l/${S.last}">Continue</a></div></section>` : ''}
${due ? `<section class="wrap" style="padding-top:14px"><div class="panel on-white rowline" style="border:0"><div><h3>${due} ${due === 1 ? 'flashcard is' : 'flashcards are'} due</h3><p class="dim small">A few minutes now saves hours later.</p></div><a class="btn alt" href="#review">Review</a></div></section>` : ''}
<section class="wrap band"><div class="progs">${(p ? p + P.replace(p, '') : P).split('').map(prog).join('')}</div></section>
<section class="soft"><div class="wrap band"><h2>Built for how you study</h2><div class="stats"><div><b>${C.length}</b>courses</div><div><b>${n.toLocaleString()}</b>lessons outlined</div><div><b>${C.reduce((a, c) => a + c.on.size, 0).toLocaleString()}</b>ready to read now</div><div><b>5</b>programmes</div></div><p class="dim" style="margin-top:26px;max-width:42em">Read or listen, test yourself, then ask the tutor about anything that is not clear. Every lesson shows whether a lecturer has reviewed it.</p></div></section>`;
}
let filt = { q: '', p: '', l: '', show: 40 };
function list(p) {
  if (p !== filt.p) filt = { ...filt, p, show: 40 };
  return `${p ? `<section class="chead" data-p="${p}"><div class="wrap"><a href="#courses">All courses</a><h1>${PROG[p]}</h1></div></section>` : ''}<section class="wrap band narrow">${p ? '' : '<h1 style="margin-bottom:22px">Courses</h1>'}<form class="search" data-form="search" role="search" style="max-width:none"><input type="search" name="q" id="cq" aria-label="Search courses" placeholder="Search courses and topics" value="${esc(filt.q)}" autocomplete="off"></form>${p ? '' : `<div class="chips" style="margin-top:16px">${P.split('').map(k => `<a class="chip" style="color:inherit;display:inline-flex;align-items:center" href="#p/${k}">${PROG[k]}</a>`).join('')}</div>`}<div class="chips" role="group" aria-label="Level" style="margin:16px 0 10px">${['', 100, 200, 300, 400].map(l => `<button class="chip" data-level="${l}" aria-pressed="${String(filt.l) === String(l)}">${l || 'All levels'}</button>`).join('')}</div><div id="clist">${results()}</div></section>`;
}
const results = () => { const r = find(filt.q, filt.p, filt.l); return r.length ? `<p class="small dim" role="status" style="margin:10px 0">${r.length} ${r.length === 1 ? 'course' : 'courses'}</p><ul class="list">${r.slice(0, filt.show).map(row).join('')}</ul>${r.length > filt.show ? '<div class="end"><button class="btn alt" data-act="more">Show more</button></div>' : ''}` : '<p class="dim" style="padding:26px 0">No course matches that. Try a shorter word, or another level.</p>'; };

const TABS = c => [['', 'Lessons'], ['cards', 'Flashcards'], ['exam', 'Exam'], ...(HAS_CASES.has(c.id) ? [['cases', 'Cases']] : [])];
const shell = (c, tab, body) => `<section class="chead" data-p="${c.p[0]}"><div class="wrap"><a href="#p/${c.p[0]}">${PROG[c.p[0]]}</a><h1>${esc(c.t)}</h1>${tab ? '' : `<p>${esc(c.b)}</p>${bar(pct(c))}<p class="small" style="font-size:15px">Level ${c.l} · ${doneIn(c)} of ${size(c)} lessons finished</p>`}</div></section><div class="wrap"><nav class="seg" aria-label="Course">${TABS(c).map(([k, n]) => `<a href="#c/${c.id}${k ? '/' + k : ''}" ${k === tab ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav></div>${body}`;
function coursePage(c) {
  const off = S.off[c.id], n = c.on.size;
  const li = (t, i) => { const d = S.done[c.id + '/' + i]; return `<li><a href="#l/${c.id}/${i}"><span class="tick ${d ? 'ok' : ''}">${d ? '✓' : i + 1}</span><span><h3>${esc(t)}</h3></span><span class="tag ${c.ok.has(i) ? 'on' : ''}">${!canRead(i) ? 'Paid' : c.ok.has(i) ? 'Reviewed' : c.on.has(i) ? '' : 'Coming soon'}</span></a></li>`; };
  const last = S.last.startsWith(c.id + '/') ? +S.last.slice(c.id.length + 1) : 0, unit = u => { const l = c.k.slice(u.from, u.to), d = l.filter((_, i) => S.done[c.id + '/' + (u.from + i)]).length; return `<details class="unit" ${last >= u.from && last < u.to ? 'open' : ''}><summary><span>${esc(u.t)}</span><span class="tag ${d === l.length ? 'on' : ''}">${d} of ${l.length}</span></summary><ul class="list">${l.map((t, i) => li(t, u.from + i)).join('')}</ul></details>`; };
  const list = c.n ? c.k.map(t => `<div class="rowline"><h3>${esc(t)}</h3><span class="tag">Coming soon</span></div>`).join('') : c.u?.length ? c.u.map(unit).join('') : `<ul class="list">${c.k.map(li).join('')}</ul>`;
  return shell(c, '', `<section class="wrap band narrow" style="padding-top:18px">${list}<div class="panel on-white rowline" style="border:0;margin-top:28px"><div><h3>Study offline</h3><p class="dim small">${off ? `${off.n} lessons saved on this device.` : n ? `Save the ${n} finished ${n === 1 ? 'lesson' : 'lessons'} on this device.` : 'This course is still being prepared.'}</p></div>${n ? `<button class="btn alt" data-act="download">${off ? 'Update' : 'Download'}</button>` : ''}</div></section>`);
}
let cur = null, tick = 0; const picks = {};
async function lessonPage(c, n) {
  const id = ++tick; cur = null; setContext(c, n);
  const top = `<p><a href="#c/${c.id}">${esc(c.t)}</a></p>`, frame = b => { if (id === tick) main.innerHTML = `<article class="wrap band narrow lesson">${top}${b}</article>`; };
  if (!me.user) return frame(`<h1>${esc(c.k[n])}</h1><p class="goal" style="margin-bottom:22px">Create a free account to read lessons and keep your progress.</p><div class="row"><a class="btn" href="#join">Create a free account</a><a class="btn alt" href="#signin">Sign in</a></div>`);
  if (!canRead(n)) return frame(`<h1>${esc(c.k[n])}</h1><p class="goal" style="margin-bottom:22px">The first ${settings.free_lessons} lessons of every course are free. A plan opens the rest.</p><a class="btn" href="#plans">See plans</a>`);
  frame('<p class="dim" role="status" style="margin-top:20px">Loading…</p>'); let l;
  try { l = await getLesson(c.id, n); }
  catch (e) { return frame(`<h1>${esc(c.k[n])}</h1><p class="goal" style="margin-bottom:22px">${why(e)}</p>${e?.code === 'soon' ? `<a class="btn" href="#c/${c.id}">Back to the course</a>` : '<button class="btn" data-act="retry">Try again</button>'}`); }
  if (id !== tick) return; cur = { c, n, l }; S.last = c.id + '/' + n; save(); const done = S.done[S.last], rev = l.status === 'reviewed';
  frame(`<h1>${esc(l.title)}</h1><p class="goal">${esc(l.goal)}</p><div class="row" style="margin-top:14px"><span class="dim small">${l.minutes} min read</span><button class="chip" id="listen" data-act="listen" ${window.VOICE?.tts ? '' : 'hidden'}>Listen</button><button class="chip" data-act="tutor">Ask the tutor</button></div>
<p class="status ${rev ? 'ok' : ''}">${rev ? 'Reviewed by a lecturer.' : `Not yet reviewed by a lecturer. ${l.source === 'ai' ? 'AI wrote this lesson, so check important points against your textbook or national guidelines.' : 'Check important points against your textbook or national guidelines.'}`}</p>
${md(l.body)}
${l.terms.length ? `<h2 style="margin:44px 0 16px">Key terms</h2><dl>${l.terms.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}
${l.checks.length ? `<h2 style="margin:44px 0 4px">Check yourself</h2><div class="stack-v">${l.checks.slice(0, 5).map((q, i) => `<div class="panel on-white" id="ck${i}">${check(q, i)}</div>`).join('')}</div>` : ''}
<div class="row" style="margin-top:36px"><button class="btn ${done ? 'alt' : ''}" data-act="done">${done ? 'Finished ✓' : 'Mark as finished'}</button>${n + 1 < c.k.length ? `<a class="btn alt" href="#l/${c.id}/${n + 1}">Next: ${esc(c.k[n + 1])}</a>` : `<a class="btn alt" href="#c/${c.id}/exam">Take the exam</a>`}${staff() ? `<a class="btn alt" href="#edit/${c.id}/${n}">Edit or review</a>` : ''}</div>
<details style="margin-top:26px"><summary style="cursor:pointer;color:var(--blue);min-height:44px">Report a mistake in this lesson</summary><form class="form" data-form="report"><label>What is wrong?<textarea name="m" rows="3" minlength="3" maxlength="1000" required></textarea></label><p class="err" role="alert"></p><div><button class="btn">Send to a lecturer</button></div></form></details>`);
  if (window.VOICE?.tts) $('#listen')?.removeAttribute('hidden');
}
const check = (q, i) => { const key = cur.c.id + cur.n + '-' + i, p = picks[key] ||= { o: shuffle([0, 1, 2, 3]), a: null }; return `<h3>${esc(q[0])}</h3><div class="opts">${p.o.map(o => opt(q[1][o], o, p.a, `data-check="${i}" data-o="${o}"`)).join('')}</div>${p.a === null ? '' : `<p class="why" role="status">${esc(q[2])}</p>`}`; };
const opt = (t, o, a, attr) => `<button class="opt ${a === null ? '' : o === 0 ? 'right' : o === a ? 'wrong' : ''}" ${attr} ${a === null ? '' : 'disabled'}>${a !== null && (o === 0 || o === a) ? `<em>${o === 0 ? 'Correct answer' : 'Your answer'}</em>` : ''}${esc(t)}</button>`;

/* flashcards: known cards return after 1, 3, 7, 14, then 30 days */
const GAP = [0, 1, 3, 7, 14, 30]; let deck = null; const midnight = () => new Date().setHours(0, 0, 0, 0);
const cardsOf = ls => ls.flatMap(l => l.cards.map(([a, b], i) => ({ a, b, k: `${l.course_id}/${l.n}/${i}`, t: l.title, p: course(l.course_id)?.p[0] })));
const isDue = c => (S.cards[c.k]?.d || 0) <= Date.now();
async function cardsPage(c) {
  const id = ++tick; setContext(c); const ls = me.user ? await getAll(c.id) : []; if (id !== tick) return; const all = cardsOf(ls);
  main.innerHTML = shell(c, 'cards', `<section class="wrap band narrow" id="deck">${all.length ? '' : `<p class="dim">${me.user ? 'Flashcards appear when the first lessons in this course are ready.' : 'Sign in to use flashcards.'}</p><p style="margin-top:18px"><a class="btn" href="#${me.user ? 'c/' + c.id : 'signin'}">${me.user ? 'Back to the course' : 'Sign in'}</a></p>`}</section>`);
  if (all.length) start(all, all.filter(isDue).slice(0, 20));
}
async function review() {
  const id = ++tick, ids = [...new Set(Object.entries(S.cards).filter(([, v]) => v.d <= Date.now()).map(([k]) => k.split('/')[0]))].slice(0, 15), ls = (await Promise.all(ids.map(async c => { const l = await kept(c); return l.length ? l : getAll(c); }))).flat(); if (id !== tick) return;
  const all = cardsOf(ls).filter(c => S.cards[c.k]); main.innerHTML = '<section class="wrap band narrow"><h1 style="margin-bottom:24px">Review</h1><div id="deck"></div></section>'; start(all, all.filter(isDue).slice(0, 30));
}
const start = (all, q) => { deck = { all, q: shuffle(q), total: q.length, ok: 0, miss: new Set() }; drawDeck(); };
function drawDeck() {
  const b = $('#deck'), { all, q } = deck; if (!b) return; const due = all.filter(isDue).length;
  if (!q.length) { b.innerHTML = `<div class="panel on-white" style="text-align:center"><h2>${deck.total ? 'Session complete' : 'Nothing due right now'}</h2><p class="dim" style="margin:12px 0 20px">${deck.total ? `You knew ${deck.ok} of ${deck.total} first time.` : 'Come back tomorrow, or practise anyway.'}</p><div class="row" style="justify-content:center">${due ? `<button class="btn" data-act="deckmore">Next ${Math.min(20, due)} cards</button>` : ''}${all.length ? `<button class="btn alt" data-act="deckall">Practise all ${all.length}</button>` : ''}</div></div>`; return; }
  const c = q[0]; b.innerHTML = `<p class="dim" style="margin-bottom:14px">${q.length} ${q.length === 1 ? 'card' : 'cards'} left</p><button class="fc" data-p="${c.p || 'C'}" data-act="flip" aria-label="Flashcard. ${esc(c.a)} Press to see the answer."><span><span>${esc(c.a)}<small>Tap to see the answer</small></span><span aria-hidden="true">${esc(c.b)}<small>From: ${esc(c.t)}</small></span></span></button><div class="row" style="justify-content:center;margin-top:20px"><button class="btn alt" data-act="again" disabled>Study again</button><button class="btn" data-act="know" disabled>I knew it</button></div>`;
}
function rate(ok) {
  const c = deck.q.shift(), again = deck.miss.has(c.k); if (ok && !again) deck.ok++; if (!ok) { deck.miss.add(c.k); deck.q.push(c); }
  const b = ok ? again ? 1 : Math.min(5, (S.cards[c.k]?.b || 0) + 1) : 0; setCard(c.k, b, ok ? midnight() + GAP[b] * DAY : Date.now() - 1); drawDeck(); $('.fc')?.focus({ preventScroll: true });
}

/* exam */
let ex = null;
async function examPage(c) {
  const id = ++tick; setContext(c); const ls = me.user ? await getAll(c.id) : []; if (id !== tick) return;
  const pool = ls.flatMap(l => l.checks.map(q => ({ q, n: l.n, t: l.title }))), past = S.exams.filter(e => e.c === c.id); ex = { c, pool, run: null };
  main.innerHTML = shell(c, 'exam', '<section class="wrap band narrow" id="exam"></section>');
  $('#exam').innerHTML = pool.length < 5 ? `<p class="dim">${me.user ? 'The exam opens once at least a few lessons in this course are ready.' : 'Sign in to take exams.'}</p>` : `<h2>Exam</h2><p class="dim" style="margin:12px 0 20px">Questions come from ${new Set(pool.map(q => q.n)).size} ready lessons, with explanations at the end. The pass mark is 70%.</p><div class="row"><button class="btn" data-act="exam" data-n="20">Practice exam, ${Math.min(20, pool.length)} questions</button>${pool.length >= 80 ? '<button class="btn alt" data-act="exam" data-n="60">Final exam, 60 questions</button>' : ''}</div>${past.length ? `<h3 style="margin:36px 0 6px">Your results</h3>${past.slice(0, 8).map(e => `<div class="rowline"><div>${new Date(e.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</div><b class="${e.s / e.n >= .7 ? 'good' : ''}">${Math.round(e.s / e.n * 100)}%</b></div>`).join('')}` : ''}`;
}
function drawExam() {
  const r = ex.run, q = r.q[r.i], b = $('#exam'); if (!b) return;
  if (q) { b.innerHTML = `<p class="dim" style="margin-bottom:10px">Question ${r.i + 1} of ${r.q.length}</p>${bar(Math.round(r.i / r.q.length * 100))}<h2 style="margin-top:26px;font-size:24px">${esc(q.q[0])}</h2><div class="opts">${q.o.map(o => `<button class="opt ${q.a === o ? 'pick' : ''}" data-pick="${o}" aria-pressed="${q.a === o}">${esc(q.q[1][o])}</button>`).join('')}</div><div class="row" style="margin-top:22px"><button class="btn alt" data-act="exback" ${r.i ? '' : 'disabled'}>Back</button><button class="btn" data-act="exnext" ${q.a === undefined ? 'disabled' : ''}>${r.i + 1 < r.q.length ? 'Next' : 'Finish'}</button></div>`; return; }
  const s = r.q.filter(q => q.a === 0).length, p = Math.round(s / r.q.length * 100); if (!r.saved) { r.saved = 1; addExam(ex.c.id, s, r.q.length); }
  b.innerHTML = `<div class="end"><p style="font-size:64px;font-weight:700;line-height:1" class="${p >= 70 ? 'good' : ''}">${p}%</p><h2 style="margin-top:10px">${p >= 70 ? 'You passed' : 'Not yet'}</h2><p class="dim" style="margin:8px 0 18px">${s} of ${r.q.length} correct</p><button class="btn" data-act="exam">Try new questions</button></div><div class="stack-v">${r.q.map(q => `<div class="panel on-white"><p class="small ${q.a === 0 ? 'good' : 'bad'}">${q.a === 0 ? 'Correct' : 'Incorrect'}</p><h3>${esc(q.q[0])}</h3>${q.a ? `<p style="margin-top:8px"><span class="dim">You chose:</span> ${esc(q.q[1][q.a])}</p>` : ''}<p style="margin-top:8px"><span class="dim">Answer:</span> ${esc(q.q[1][0])}</p><p style="margin-top:8px">${esc(q.q[2])}</p><p style="margin-top:8px"><a href="#l/${ex.c.id}/${q.n}">${esc(q.t)}</a></p></div>`).join('')}</div>`; scrollTo({ top: 0 });
}

/* patient cases with decisions */
let cs = null; const SAY = ['Not a safe or helpful choice', 'Reasonable, but not the best choice', 'Good decision'];
async function casesPage(c, i) {
  const id = ++tick; setContext(c); const x = await extras(c.id); if (id !== tick) return; if (!x) { main.innerHTML = shell(c, 'cases', `<section class="wrap band narrow"><p class="dim">Cases need a connection the first time you open them.</p></section>`); return; }
  if (i === undefined) { main.innerHTML = shell(c, 'cases', `<section class="wrap band narrow"><h2>Patient cases</h2><p class="dim" style="margin:10px 0 18px">Meet the patient, make each decision and see what follows.</p><ul class="list">${x.cases.map((k, j) => { const r = S.cases[c.id + '/' + j]; return `<li><a style="grid-template-columns:minmax(0,1fr) auto" href="#c/${c.id}/cases/${j}"><span><h3>${esc(k.t)}</h3><p>${esc(k.who)}, ${esc(k.set)}</p></span><span class="tag ${r !== undefined ? 'on' : ''}">${r !== undefined ? r + '%' : ''}</span></a></li>`; }).join('')}</ul></section>`); return; }
  if (!x.cases[i]) return go('c/' + c.id + '/cases'); cs = { c, i, k: x.cases[i], n: 0, pts: [], o: null, a: null, more: x.cases.length > i + 1 }; main.innerHTML = shell(c, 'cases', '<section class="wrap band narrow" id="case"></section>'); drawCase();
}
function drawCase() {
  const { k, n, pts } = cs, s = k.steps[n], b = $('#case'); if (!b) return; const T = x => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
  const dots = `<div class="dots" aria-hidden="true">${k.steps.map((_, i) => `<i class="${pts[i] !== undefined ? 's' + pts[i] : i === n ? 'now' : ''}"></i>`).join('')}</div>`;
  if (!s) { const p = Math.round(pts.reduce((a, x) => a + x, 0) / (pts.length * 2) * 100); S.cases[cs.c.id + '/' + cs.i] = Math.max(p, S.cases[cs.c.id + '/' + cs.i] || 0); save(); b.innerHTML = `<h2>${esc(k.t)}</h2>${dots}<p style="font-size:56px;font-weight:700;line-height:1">${p}%</p><h3 style="margin:26px 0 10px">What to take away</h3>${Array.isArray(k.learn) ? `<ul class="md">${k.learn.map(x => `<li>${T(x)}</li>`).join('')}</ul>` : `<p>${T(k.learn)}</p>`}<div class="row" style="margin-top:26px">${cs.more ? `<a class="btn" href="#c/${cs.c.id}/cases/${cs.i + 1}">Next case</a>` : ''}<button class="btn alt" data-act="caseagain">Try again</button><a class="btn alt" href="#c/${cs.c.id}/cases">All cases</a></div>`; return; }
  cs.o ||= shuffle(s[2].map((_, i) => i)); const a = cs.a === null ? null : s[2][cs.a];
  b.innerHTML = `<p class="dim">${esc(k.who)}, ${esc(k.set)}</p><h2 style="margin-top:6px">${esc(k.t)}</h2>${dots}<p class="sit">${T(s[0])}</p><h3 style="margin-top:24px">${T(s[1])}</h3><div class="opts">${cs.o.map(i => `<button class="opt ${a && i === cs.a ? 'pick' : ''}" data-choose="${i}" ${a ? 'disabled' : ''}>${T(s[2][i][0])}</button>`).join('')}</div>${a ? `<div class="out s${a[1]}" role="status"><b>${SAY[a[1]]}</b>${T(a[2])}</div>${a[1] < 2 ? `<p style="margin-top:14px"><span class="dim">Best choice:</span> ${T(s[2].find(x => x[1] === 2)[0])}</p>` : ''}<button class="btn" style="margin-top:20px" data-act="casenext">${n + 1 < k.steps.length ? 'What happens next' : 'See your result'}</button>` : ''}`;
}

/* ---------- account ---------- */
const progPick = (v, l) => `<label>Programme<select name="programme" required><option value="">Choose one</option>${P.split('').map(k => `<option value="${k}" ${v === k ? 'selected' : ''}>${PROG[k]}</option>`).join('')}</select></label><label>Level<select name="level" required><option value="">Choose one</option>${[100, 200, 300, 400].map(x => `<option ${+l === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
const auth = (t, sub, f, b, foot) => `<section class="wrap band narrow" style="max-width:480px"><h1>${t}</h1><p class="dim" style="margin:12px 0 26px">${sub}</p><form class="form" data-form="${f}">${b}<p class="err" role="alert"></p></form><p style="margin-top:14px">${foot}</p></section>`;
const mail = '<label>Email<input type="email" name="email" autocomplete="email" required></label>', pass = (a, l = 'Password') => `<label>${l}<input type="password" name="password" autocomplete="${a}" minlength="8" required></label>`;
const join = () => auth('Create your account', 'Free to join. Your progress follows you to any device.', 'join', `<label>Name<input name="name" autocomplete="name" maxlength="80" required></label>${progPick()}${mail}${pass('new-password', 'Password, at least 8 characters')}<button class="btn">Create account</button>`, 'Already have one? <a href="#signin">Sign in</a>');
const signin = () => auth('Sign in', 'Welcome back.', 'signin', `${mail}${pass('current-password')}<button class="btn">Sign in</button>`, '<a href="#forgot">Forgot your password?</a><br>New here? <a href="#join">Create an account</a>');
const forgot = () => auth('Reset your password', 'We will email you a link to choose a new one.', 'forgot', `${mail}<button class="btn">Send the link</button>`, '<a href="#signin">Back to sign in</a>');
const newpass = () => auth('Choose a new password', 'Use at least 8 characters.', 'newpass', `${pass('new-password', 'New password')}<button class="btn">Save password</button>`, '');
function account() {
  if (!me.user) return signin(); const p = me.profile || {}, m = mine(), off = Object.entries(S.off).map(([k, v]) => [course(k), v]).filter(x => x[0]), done = Object.keys(S.done).length, avg = S.exams.length ? Math.round(S.exams.reduce((a, e) => a + e.s / e.n, 0) / S.exams.length * 100) + '%' : 'None yet', sub = me.sub && Date.parse(me.sub.ends_at) > Date.now();
  return `<section class="wrap band narrow"><h1>${esc(p.name || 'Your account')}</h1><p class="dim" style="margin-top:8px">${esc(me.user.email)}${p.programme ? '<br>' + PROG[p.programme] + ', level ' + p.level : ''}</p>${staff() ? '<p style="margin-top:18px"><a class="btn" href="#staff">Open the staff area</a></p>' : ''}
<div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><b>${done}</b>lessons finished</div><div><b>${Object.keys(S.cards).length}</b>cards studied</div><div><b style="${avg.length > 4 ? 'font-size:22px;line-height:2' : ''}">${avg}</b>exam average</div></div>
<h2 style="margin:44px 0 8px">My courses</h2>${m.length ? `<ul class="list">${m.slice(0, 12).map(row).join('')}</ul>` : '<p class="dim">Courses you start appear here.</p>'}
<h2 style="margin:44px 0 8px">On this device</h2>${off.length ? off.map(([c, v]) => `<div class="rowline"><div><a href="#c/${c.id}">${esc(c.t)}</a><p class="small dim">${v.n} lessons, saved ${new Date(v.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</p></div></div>`).join('') : '<p class="dim">Download a course from its page to study without internet.</p>'}
<h2 style="margin:44px 0 8px">Plan</h2><p>${sub ? 'Full access until ' + new Date(me.sub.ends_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + '.' : settings.free_for_all ? 'Everything is free right now.' : `Free. The first ${settings.free_lessons} lessons of every course are open to you.`} <a href="#plans">See plans</a></p>
<h2 style="margin:44px 0 14px">Details</h2><form class="form" data-form="profile"><label>Name<input name="name" value="${esc(p.name)}" maxlength="80" required></label>${progPick(p.programme, p.level)}<p class="err" role="alert"></p><div class="row"><button class="btn">Save</button><button type="button" class="btn alt" data-act="signout">Sign out</button></div></form></section>`;
}
async function plansPage() {
  const id = ++tick; main.innerHTML = wait; const { data } = await sb.from('plans').select('*').eq('active', true).order('price_pesewas'); if (id !== tick) return;
  main.innerHTML = `<section class="wrap band"><div class="head"><h1>Plans</h1><p class="dim">${settings.free_for_all ? 'Everything on Ecogni is free right now.' : `The first ${settings.free_lessons} lessons of every course are always free. A plan opens everything.`}</p></div>${settings.free_for_all ? '' : data?.length ? `<div class="plans">${data.map(p => `<div class="panel on-white"><h3>${esc(p.name)}</h3><p class="price">GH₵ ${(p.price_pesewas / 100).toFixed(p.price_pesewas % 100 ? 2 : 0)}</p><p class="dim" style="margin-bottom:20px">${p.days} days of every course</p>${me.user ? `<button class="btn" data-plan="${esc(p.id)}">Pay with MoMo or card</button>` : '<a class="btn" href="#join">Join first</a>'}</div>`).join('')}</div><p class="small dim" style="margin-top:20px">One payment. It does not renew by itself. Payments are handled by Paystack.</p>` : '<p>Plans will appear here soon.</p>'}</section>`;
}
const about = () => `<section class="wrap band narrow"><h1>How our lessons are written and checked</h1><div style="margin-top:22px">${md(`The course list follows subjects commonly taught at universities and training colleges in Ghana. It is not the official curriculum of any one school, so always follow your own course outline.
## Who writes the lessons
- **AI writes them in advance.** Each lesson is written and saved before you open it, and most then pass a second AI check for mistakes. Everyone reads the same lesson.
- **Edited by a lecturer.** Lecturers can correct any lesson in their programme.
## What "Reviewed" means
A lesson shows **Reviewed** only after a lecturer on Ecogni has read and approved it. Until then it says it has not been reviewed. AI can be wrong, even when it sounds sure.
!warn Never use a lesson here to decide a patient's treatment or a medicine dose. Use the current Ghana Standard Treatment Guidelines, your facility's protocol and your supervisor.
## Found a mistake?
Use "Report a mistake" at the end of any lesson. It goes straight to lecturers.
## Your information
We keep your name, email, programme, level and study progress so that your account works. Tutor chats are sent to an AI service to get an answer and are not saved in your account. Please do not enter real patients' details anywhere on Ecogni.`)}</div></section>`;

/* ---------- navigation ---------- */
const NAV = [['home', 'Home', '<path d="M3 11l9-8 9 8M5 9.500V20h5v-6h4v6h5V9.500"/>'], ['courses', 'Courses', '<path d="M12 6c-2-1.600-5-2-8-2v14c3 0 6 .4 8 2 2-1.600 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>'], ['tutor', 'Tutor', ''], ['review', 'Review', '<rect x="3" y="7" width="13" height="14" rx="3"/><path d="M8 3h10a3 3 0 013 3v11"/>'], ['me', 'Account', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>']];
function nav(h) { const k = { c: 'courses', l: 'courses', p: 'courses', edit: 'me', staff: 'me', signin: 'me', join: 'me', plans: 'me' }[h] || h, f = ic => NAV.map(([i, n, d]) => i === 'tutor' ? `<button data-act="tutor">${ic ? '<span class="orbdot"></span>' : ''}${n}</button>` : `<a href="#${i}" ${k === i ? 'aria-current="page"' : ''}>${ic ? icon(d) : ''}${n}</a>`).join(''); $('#nav').innerHTML = f(); $('#tabs').innerHTML = f(1); }
async function render(e) {
  const here = location.hash, [h, a, b, d] = (here.slice(1) || 'home').split('/'), c = ['c', 'l', 'edit'].includes(h) ? course(a) : null; if (c?.n) { await ensure(c).catch(() => { }); if (location.hash !== here) return; } nav(h); if (e) { closeTutor(); scrollTo(0, 0); }
  if (h !== 'l') { cur = null; setContext(null); }
  const put = x => { tick++; main.innerHTML = x; };
  if (['c', 'l', 'edit'].includes(h) && !c) put('<section class="wrap band narrow"><h1>Course not found</h1><p style="margin-top:18px"><a class="btn" href="#courses">All courses</a></p></section>');
  else if (h === 'c') { setContext(c); if (b === 'cards') await cardsPage(c); else if (b === 'exam') await examPage(c); else if (b === 'cases' && HAS_CASES.has(c.id)) await casesPage(c, d === undefined ? undefined : +d); else put(coursePage(c)); }
  else if (h === 'l') { if (c.n || !(+b >= 0 && +b < c.k.length)) return go('c/' + c.id); await lessonPage(c, +b); }
  else if (h === 'staff' || h === 'edit') { if (!staff()) put('<section class="wrap band narrow"><h1>Staff only</h1><p class="dim" style="margin-top:12px">This area is for lecturers and admins.</p></section>'); else { tick++; main.innerHTML = wait; const m = await import('./staff.js'); await m.page(main, h, a, b); } }
  else if (h === 'p' && PROG[a]) put(list(a)); else if (h === 'plans') await plansPage(); else if (h === 'review') { if (me.user) await review(); else put(signin()); }
  else put({ courses: () => list(''), join: () => me.user ? account() : join(), signin: () => me.user ? account() : signin(), forgot, newpass, me: account, about }[h]?.() ?? home());
  document.title = (h === 'l' ? c?.k[+b] : c?.t || { courses: 'Courses', me: 'Account', plans: 'Plans', review: 'Review', staff: 'Staff', p: PROG[a] }[h] || '') + (h === 'home' || !location.hash ? 'Ecogni' : ' | Ecogni');
  if (e) main.focus({ preventScroll: true });
}
const ACT = {
  tutor: () => openTutor(), closetutor: closeTutor, more: () => { filt.show += 40; $('#clist').innerHTML = results(); }, retry: () => render(), listen: () => cur && readAloud(cur.l),
  done: b => { const k = cur.c.id + '/' + cur.n, v = !S.done[k]; setDone(cur.c.id, cur.n, v); b.textContent = v ? 'Finished ✓' : 'Mark as finished'; b.classList.toggle('alt', v); },
  download: async b => { const c = course(location.hash.split('/')[1]); if (!me.user) return go('join'); if (!navigator.onLine) return toast('Connect to the internet to download.'); b.disabled = true; b.textContent = 'Saving…'; const l = await getAll(c.id); if (HAS_CASES.has(c.id)) await extras(c.id); if (l.length) { S.off[c.id] = { n: l.length, t: Date.now() }; save(); navigator.storage?.persist?.(); toast(`${l.length} lessons saved on this device`); } else toast('Could not download. Please try again.'); render(); },
  flip: b => { b.classList.toggle('flip'); $$('#deck .btn').forEach(x => x.disabled = false); const f = b.classList.contains('flip'), s = $$(':scope>span>span', b); s[0].setAttribute('aria-hidden', f); s[1].setAttribute('aria-hidden', !f); b.setAttribute('aria-label', f ? 'Answer: ' + deck.q[0].b : 'Flashcard. ' + deck.q[0].a); },
  again: () => rate(false), know: () => rate(true), deckall: () => start(deck.all, deck.all), deckmore: () => start(deck.all, deck.all.filter(isDue).slice(0, 20)),
  exam: b => { ex.size = +b.dataset.n || ex.size; ex.run = { i: 0, q: shuffle(ex.pool).slice(0, ex.size).map(q => ({ ...q, a: undefined, o: shuffle([0, 1, 2, 3]) })) }; drawExam(); }, exback: () => { ex.run.i--; drawExam(); }, exnext: () => { ex.run.i++; drawExam(); },
  casenext: () => { cs.n++; cs.o = cs.a = null; drawCase(); scrollTo(0, 0); }, caseagain: () => { Object.assign(cs, { n: 0, pts: [], o: null, a: null }); drawCase(); },
  signout: async () => { await push(); if (Object.keys(S.out).length && !confirm('Some progress has not been saved online yet. Sign out anyway?')) return; await forget(); S.off = {}; save(); await sb.auth.signOut({ scope: 'local' }); go('home'); }
};
document.addEventListener('click', async e => {
  const b = e.target.closest('button,[data-act]'); if (!b) return; const d = b.dataset;
  if (d.act && ACT[d.act]) return ACT[d.act](b);
  if (d.level !== undefined) { filt.l = d.level; filt.show = 40; $$('[data-level]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#clist').innerHTML = results(); }
  else if (d.check) { const i = +d.check; picks[cur.c.id + cur.n + '-' + i].a = +d.o; $('#ck' + i).innerHTML = check(cur.l.checks[i], i); }
  else if (d.pick) { ex.run.q[ex.run.i].a = +d.pick; drawExam(); } else if (d.choose) { cs.a = +d.choose; cs.pts[cs.n] = cs.k.steps[cs.n][2][cs.a][1]; drawCase(); }
  else if (d.plan) { b.disabled = true; b.textContent = 'Opening Paystack…'; try { const { url } = await call('pay', { plan: d.plan }); if (new URL(url).hostname.endsWith('.paystack.com')) location.href = url; else throw {}; } catch (x) { toast(why(x)); b.disabled = false; b.textContent = 'Pay with MoMo or card'; } }
});
document.addEventListener('input', e => { if (e.target.id === 'cq') { filt.q = e.target.value; filt.show = 40; $('#clist').innerHTML = results(); } });
const AUTH = m => /already registered/i.test(m) ? 'That email already has an account. Sign in instead.' : /invalid login/i.test(m) ? 'That email or password is not right.' : /not confirmed/i.test(m) ? 'Please confirm your email first. Check your inbox and spam folder.' : /rate limit/i.test(m) ? 'Too many tries. Please wait a while and try again.' : /weak|password/i.test(m) ? 'Please choose a stronger password.' : /fetch|network/i.test(m) ? 'You seem to be offline.' : 'That did not work. Please try again.';
const FORM = {
  search: f => { filt.q = f.q.value; filt.show = 40; if (/^#(p\/|courses)/.test(location.hash)) $('#clist').innerHTML = results(); else go('courses'); },
  join: async f => { const { data, error } = await sb.auth.signUp({ email: f.email.value.trim(), password: f.password.value, options: { emailRedirectTo: location.origin, data: { name: f.name.value.trim(), programme: f.programme.value, level: f.level.value } } }); if (error) throw AUTH(error.message); if (data.session) go('home'); else f.closest('section').innerHTML = `<h1>Check your email</h1><p style="margin-top:14px">We sent a link to <b>${esc(f.email.value)}</b>. Open it to finish creating your account. If it is not there, look in spam.</p>`; },
  signin: async f => { const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value }); if (error) throw AUTH(error.message); go('home'); },
  forgot: async f => { const { error } = await sb.auth.resetPasswordForEmail(f.email.value.trim(), { redirectTo: location.origin }); if (error) throw AUTH(error.message); f.innerHTML = '<p role="status">If that email has an account, a link is on its way.</p>'; },
  newpass: async f => { const { error } = await sb.auth.updateUser({ password: f.password.value }); if (error) throw AUTH(error.message); toast('Password saved'); go('home'); },
  profile: async f => { const v = { name: f.name.value.trim(), programme: f.programme.value, level: +f.level.value }, { error } = await sb.from('profiles').update(v).eq('id', me.user.id); if (error) throw why(); Object.assign(me.profile ||= {}, v); toast('Saved'); },
  report: async f => { const { error } = await sb.from('reports').insert({ course_id: cur.c.id, n: cur.n, message: f.m.value.trim() }); if (error) throw why(); f.innerHTML = '<p role="status">Thank you. A lecturer will look at it.</p>'; }
};
document.addEventListener('submit', async e => {
  const f = e.target, k = f.dataset.form; if (!k || !FORM[k]) return; e.preventDefault(); const b = $('button:not([type=button])', f), er = $('.err', f); if (er) er.textContent = ''; if (b) b.disabled = true;
  try { await FORM[k](new Proxy(f, { get: (t, p) => { const el = t.elements[p]; if (el) return el; const v = t[p]; return typeof v === 'function' ? v.bind(t) : v; }, set: (t, p, v) => { t[p] = v; return true; } })); } catch (x) { if (er) er.textContent = typeof x === 'string' ? x : why(x); }
  if (b?.isConnected) b.disabled = false;
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeTutor(); if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !$('#deck .fc')) return; if (e.key === '1' && !$('[data-act=again]').disabled) rate(false); if (e.key === '2' && !$('[data-act=know]').disabled) rate(true); });
const net = () => { $('#net').hidden = navigator.onLine; if (navigator.onLine) push(); }; addEventListener('online', net); addEventListener('offline', net);
addEventListener('hashchange', () => { if (!/^#access_token|^#error/.test(location.hash)) render(true); });

/* ---------- start ---------- */
await loadCatalogue(); initTutor(call); let first = true; const back = new URLSearchParams(location.search).get('reference');
const arrive = location.hash; if (/^#(access_token|error)/.test(arrive)) { if (arrive.startsWith('#error')) { toast('That link has expired. Please ask for a new one.'); history.replaceState(null, '', '/#signin'); } }
sb.auth.onAuthStateChange((ev, ses) => { setTimeout(async () => {
  const u = ses?.user || null, changed = first || u?.id !== me.user?.id; if (ev === 'PASSWORD_RECOVERY') { use(u); first = false; return go('newpass'); }
  if (!changed) return; first = false; use(u); if (/^#access_token/.test(location.hash)) history.replaceState(null, '', '/#home'); render();
  await Promise.all([refresh().catch(() => { }), pull().catch(() => { })]);
  if (back && u) { history.replaceState(null, '', '/#plans'); try { const { status } = await call('pay', { reference: back }); toast(status === 'paid' ? 'Payment received. Every course is open.' : 'Payment is not complete yet. If you paid, this will update shortly.'); await pull(); } catch (x) { toast(why(x)); } }
  if (!/^#(l|edit|staff|join|signin|forgot|newpass)\b/.test(location.hash) || (/^#(l|staff|edit)\b/.test(location.hash) && !cur)) render();
}, 0); });
net(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
