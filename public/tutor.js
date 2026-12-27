// The AI tutor panel: chat, voice and the animated orb.
import { $, $$, esc, icon, md, me, api, why, course } from './core.js';
let chat = [], busy = null, ctx = null, opener, tts = null, dict = null, speaking = false, listening = false, heard = '';
let vset = { on: false, name: '', rate: 1 }; try { vset = { ...vset, ...JSON.parse(localStorage.getItem('ecogni-voice') || '{}') }; } catch { }
const vopts = () => ({ ...(vset.name ? { voice: vset.name } : {}), rate: +vset.rate || 1 });
const spoken = s => s.replace(/```[\s\S]*?```/g, 'See the code on screen.').replace(/^!(tip|key|warn) /gm, (_, k) => ({ tip: 'Tip. ', key: 'Key idea. ', warn: 'Important. ' }[k])).replace(/^\s*\|[\s:|-]+\|\s*$/gm, '').replace(/^\s*\|(.*)\|\s*$/gm, (_, r) => r.split('|').map(x => x.trim()).filter(Boolean).join(': ') + '.').replace(/^#+ (.*)$/gm, '$1.').replace(/^\s*[-*•] /gm, '').replace(/[*_`]/g, '').trim();
const lines = s => spoken(s).split(/\n+/).flatMap(p => p.length < 1800 ? [p] : p.match(/[\s\S]{1,1800}(\s|$)/g) || []).map(x => x.trim()).filter(Boolean);
const stopVoice = () => { try { tts?.stop(); } catch { } };
const speak = s => { if (!tts) return; if (speaking) return stopVoice(); tts.speak(lines(s).map(text => ({ text })), vopts()); };
export const readAloud = l => speak(l.title + '.\n' + l.goal + '\n' + l.body);
/* speaks an answer sentence by sentence while it is still arriving */
function speaker() { let at = 0; return (text, end) => { if (!tts || !vset.on) return; const rest = text.slice(at); let cut = end ? rest.length : 0; if (!end) for (const m of rest.matchAll(/[^\d\s][.!?]["”)]?\s|\n/g)) cut = m.index + m[0].length; if (!cut || (!end && cut < 40)) return; const part = lines(rest.slice(0, cut)); at += cut; if (part.length) tts.add(part.map(t => ({ text: t, ...vopts() }))); }; }
function voiceUI() { $('#vwrap').hidden = !tts; $('#tutor').classList.toggle('voice', !!tts && vset.on); mood(); $('#mic').hidden = !dict; const b = $('#listen'); if (b) { b.hidden = !tts; b.textContent = speaking ? 'Stop reading' : 'Listen'; } $$('.say').forEach(x => { x.hidden = !tts; x.textContent = speaking ? 'Stop' : 'Listen'; }); $('#mic').classList.toggle('on', listening); $('#mic').setAttribute('aria-label', listening ? 'Stop listening' : 'Speak your question'); $('#q').placeholder = listening ? 'Listening…' : 'Ask anything'; }

const MOOD = { idle: [.05, .5, ''], listening: [.17, 1.5, 'Listening'], thinking: [.09, 3.2, 'Thinking'], speaking: [.22, 2, 'Speaking'] };
const orb = { a: .05, v: .5, t: 0, last: 0, on: false }, still = matchMedia('(prefers-reduced-motion:reduce)');
const RING = [['56,214,255', 0, 3], ['61,107,255', 1.7, 2], ['255,95,143', 3.1, 3], ['255,196,92', 4.6, 2], ['150,235,255', 5.5, 4]];
function paintOrb(cv) {
  const x = cv.getContext('2d'), w = cv.width, r = w * .31, t = orb.t; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, w); x.translate(w / 2, w / 2);
  const g = (r0, r1, stops) => { const q = x.createRadialGradient(0, 0, r0, 0, 0, r1); stops.forEach(([p, c]) => q.addColorStop(p, c)); return q; };
  x.fillStyle = g(r * .5, w / 2, [[0, `rgba(61,107,255,${.42 + orb.a})`], [.55, 'rgba(56,150,255,.13)'], [1, 'rgba(56,150,255,0)']]); x.fillRect(-w / 2, -w / 2, w, w);
  x.globalCompositeOperation = 'lighter';
  RING.forEach(([c, ph, k], i) => {
    const dir = i % 2 ? -1 : 1, off = r * .16, ox = Math.cos(t * .7 * dir + ph) * off, oy = Math.sin(t * .9 + ph) * off; x.beginPath();
    for (let n = 0; n <= 72; n++) { const p = n / 72 * Math.PI * 2, d = r * (.86 + orb.a * Math.sin(k * p + t * 1.6 * dir + ph) + orb.a * .55 * Math.sin((k + 2) * p - t * 2.3 + ph * 2)); x[n ? 'lineTo' : 'moveTo'](ox + Math.cos(p) * d, oy + Math.sin(p) * d); }
    x.closePath(); const q = x.createRadialGradient(ox * 2.5, oy * 2.5, r * .1, ox, oy, r * 1.15); q.addColorStop(0, `rgba(${c},.02)`); q.addColorStop(.62, `rgba(${c},.2)`); q.addColorStop(1, `rgba(${c},.78)`); x.fillStyle = q; x.fill(); x.lineWidth = w * .005; x.strokeStyle = `rgba(${c},.85)`; x.stroke();
  });
  x.fillStyle = g(0, r * .62, [[0, `rgba(255,255,255,${.75 + orb.a})`], [.3, 'rgba(210,240,255,.34)'], [1, 'rgba(120,190,255,0)']]); x.fillRect(-r, -r, r * 2, r * 2); x.globalCompositeOperation = 'source-over';
}
const now = () => listening ? 'listening' : speaking ? 'speaking' : busy ? 'thinking' : 'idle';
function frame(ts) {
  if (!$('#tutor').classList.contains('open')) { orb.on = false; return; }
  const dt = Math.min(.05, (ts - orb.last) / 1000 || 0), s = now(), [a, v] = MOOD[s]; orb.last = ts;
  const beat = s === 'speaking' ? .55 + .45 * Math.abs(Math.sin(ts / 170) * Math.sin(ts / 410)) : s === 'listening' ? .75 + .25 * Math.sin(ts / 260) : 1;
  orb.a += (a * beat - orb.a) * Math.min(1, dt * 7); orb.v += (v - orb.v) * Math.min(1, dt * 3); orb.t += dt * orb.v;
  paintOrb($('#tutor').classList.contains('big') ? $('#orb') : $('#orbs')); if (!still.matches) requestAnimationFrame(frame); else orb.on = false;
}
const wake = () => { if (!orb.on) { orb.on = true; requestAnimationFrame(frame); } };
function mood() { const s = now(), t = $('#tutor'); t.dataset.s = s; t.classList.toggle('big', !chat.length || listening); $('#ostate').textContent = MOOD[s][2]; if (chat.length && s !== 'idle') $('#ctx').textContent = MOOD[s][2] + '…'; else label(); $('#send').innerHTML = busy ? icon('<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>') : icon('<path d="M12 19V5M5.500 11.500L12 5l6.500 6.500"/>'); $('#send').setAttribute('aria-label', busy ? 'Stop' : 'Send'); wake(); }
const label = () => { $('#ctx').textContent = ctx ? ctx.n === undefined ? ctx.c.t : 'Reading with you: ' + ctx.c.k[ctx.n] : 'Ask about any course'; };
export const setContext = (c, n) => { ctx = c ? { c, n } : null; label(); };

const bubble = (role, html) => { const d = document.createElement('div'); d.className = 'msg' + (role === 'user' ? ' me' : ''); if (role === 'user') d.textContent = html; else d.innerHTML = html; $('#log').append(d); $('#log').scrollTop = 1e9; return d; };
const finish = (b, raw) => { b.dataset.raw = raw; b.insertAdjacentHTML('beforeend', `<button class="say" data-say="1" ${tts ? '' : 'hidden'}>Listen</button>`); };
const ASKS = () => ctx?.n !== undefined && ctx ? ['Explain this lesson simply', 'Quiz me on this lesson', 'Give me a real example', 'What do students get wrong here?'] : ctx ? ['What will I learn in this course?', 'Quiz me on this course', 'Make me a 7-day study plan', 'What should I know first?'] : ['Help me plan my study week', 'Explain a topic I find hard', 'How do I revise for exams?', 'Quiz me on basic anatomy'];
function draw() { $('#log').innerHTML = chat.length ? '' : `<div class="hello"><h2>What shall we work out?</h2>${me.user ? `<div class="asks">${ASKS().map(x => `<button data-ask="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '<p><a class="btn" href="#join">Create a free account to ask</a></p>'}</div>`; mood(); chat.forEach(m => m.role === 'user' ? bubble('user', m.content) : finish(bubble('ai', md(m.content)), m.content)); }
export function openTutor() { opener = document.activeElement; const t = $('#tutor'); t.classList.add('open'); t.setAttribute('aria-hidden', 'false'); if (!busy) draw(); mood(); if (innerWidth > 700) $('#q').focus(); }
export function closeTutor() { const t = $('#tutor'); if (!t.classList.contains('open')) { stopVoice(); return; } stopVoice(); if (listening) dict?.stop(); t.classList.remove('open'); t.setAttribute('aria-hidden', 'true'); opener?.focus?.({ preventScroll: true }); }
async function send(q) {
  q = q.trim(); if (!q || busy) return; if (!me.user) { location.hash = 'join'; return; }
  if (!chat.length) $('#log').innerHTML = ''; stopVoice(); chat.push({ role: 'user', content: q.slice(0, 6000) }); bubble('user', q); const b = bubble('ai', '<span class="think">Thinking it through</span>');
  busy = new AbortController(); mood(); let text = '', cut = false; const say = speaker(), log = $('#log'); let h = chat.slice(-12); while (h[0].role !== 'user') h = h.slice(1); while (h.length > 1 && h.reduce((n, m) => n + m.content.length, 0) > 28000) h = h.slice(2);
  try {
    const r = await api('tutor', { messages: h, course: ctx?.c.id, n: ctx?.n }, { signal: busy.signal }); if (!r.ok) throw { code: (await r.json().catch(() => ({}))).error };
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) { const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); const rows = buf.split('\n'); buf = rows.pop(); for (const x of rows) { if (!x.startsWith('data: ')) continue; const o = JSON.parse(x.slice(6)); if (o.error) throw { code: 'ai' }; if (o.cut) cut = true; if (o.t) { const s = log.scrollHeight - log.scrollTop - log.clientHeight < 90; text += o.t; b.innerHTML = md(text); say(text); if (s) log.scrollTop = 1e9; } } }
    if (!text) throw { code: 'ai' }; b.innerHTML = md(text + (cut ? '\n\n*The answer was cut short. Ask me to continue.*' : '')); say(text, true); finish(b, text); chat.push({ role: 'assistant', content: text });
  } catch (e) { if (text) { b.innerHTML = md(text); chat.push({ role: 'assistant', content: text }); } else { b.innerHTML = md(busy.signal.aborted ? 'Stopped.' : e?.code === 'limit' ? 'You have used all of today\'s tutor questions. They reset at midnight.' : why(navigator.onLine ? e : { code: 'error' }) + (navigator.onLine ? '' : ' The tutor needs an internet connection.')); chat.pop(); } }
  busy = null; voiceUI();
}
export function initTutor() {
  ({ tts, dict } = window.VOICE || {}); $('#von').checked = vset.on; $('#vrate').value = String(vset.rate);
  for (const x of ['#von', '#vname', '#vrate']) $(x).addEventListener('change', () => { vset = { on: $('#von').checked, name: $('#vname').value, rate: +$('#vrate').value }; try { localStorage.setItem('ecogni-voice', JSON.stringify(vset)); } catch { } if (!vset.on) stopVoice(); voiceUI(); });
  tts?.onState(({ state }) => { speaking = state === 'speaking'; voiceUI(); });
  if (dict) { const q = $('#q'), show = x => { q.value = (heard + ' ' + x).trim(); }; dict.onPartial(({ text }) => show(text)); dict.onFinal(({ text }) => { heard = (heard + ' ' + text).trim(); show(''); }); dict.onState(({ state }) => { const was = listening; listening = state === 'listening'; voiceUI(); if (was && !listening && vset.on && q.value.trim() && !busy) $('#ask').requestSubmit(); }); }
  $('#mic').addEventListener('click', () => { if (!dict) return; if (listening) return void dict.stop(); stopVoice(); heard = $('#q').value.trim(); dict.start().catch(e => { if (e?.code === 'not_granted') { dict = null; voiceUI(); } }); });
  $('#ask').addEventListener('submit', e => { e.preventDefault(); if (busy) return busy.abort(); const q = $('#q'), v = q.value; q.value = ''; heard = ''; send(v); });
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && innerWidth > 700) { e.preventDefault(); if (!busy) $('#ask').requestSubmit(); } });
  $('#tutor').addEventListener('click', e => { const b = e.target.closest('button,a'); if (!b) return; if (b.dataset.ask) send(b.dataset.ask); else if (b.dataset.say) speak(b.closest('.msg').dataset.raw); else if (b.dataset.act === 'clearchat') { busy?.abort(); chat = []; stopVoice(); draw(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }); voiceUI();
}
