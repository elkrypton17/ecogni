// Builds content/written.json (loaded into the database) and public/content/*.json (cases) from the course files and Synapse.
import fs from 'fs'; import vm from 'vm'; import cat from './build-catalogue.mjs';
import more from './content/plans.mjs';
const out = [], by = Object.fromEntries(cat.map(c => [c.id, c])), S = process.argv[2] || '/home/claude/site';
// numbered steps that are really code become a code block
const code = b => b.replace(/(?:^\d+\. .*\n)+/gm, m => /\(indented\)/.test(m) ? '```\n' + m.trim().split('\n').map(l => l.replace(/^\d+\. /, '').replace(/^\(indented\) /, '    ')).join('\n') + '\n```\n' : m);
const add = (id, n, t, min, goal, body, terms, checks, cards) => {
  for (const [q, o, w] of checks) if (!q || o.length !== 4 || new Set(o).size !== 4 || !w) throw new Error('question: ' + q);
  if (terms.some(x => !x[0] || !x[1]) || cards.some(x => x.length !== 2)) throw new Error('terms or cards ' + t);
  out.push({ course_id: id, n, title: t, minutes: min, goal, body: (id.startsWith('programming') ? code(body) : body).trim(), terms, checks, cards, source: 'ecogni', status: 'unreviewed' });
};
for (const f of ['python', 'nursing', 'midwifery', 'lab']) for (const [id, ls] of Object.entries((await import(`./content/${f}.mjs`)).default)) {
  if (!by[id] || ls.length !== 8) throw new Error(id + ' ' + ls.length);
  const names = by[id].k, extra = more[id].split('|').map(x => x.split(';')); if (extra.length !== 8 || extra.some(x => x.length !== 2)) throw new Error('plan ' + id);
  by[id].k = names.flatMap((t, i) => [t, ...extra[i]]); by[id].u = names.map((t, i) => ({ t, from: i * 3, to: i * 3 + 3 })); if (new Set(by[id].k).size !== 24) throw new Error('repeat ' + id);
  ls.forEach(([m, g, b, t, ch, ca], j) => { const n = j * 3; add(id, n, by[id].k[n], m, g, b, t.split(' | ').map(x => { const k = x.indexOf(': '); return [x.slice(0, k), x.slice(k + 2)]; }), ch.map(([q, ...r]) => [q, r.slice(0, 4), r[4]]), ca); });
}
const w = { }; w.window = w; vm.createContext(w);
for (const f of ['c1', 'c2', 'c3', 'clinical', 'more1', 'more2', 'more3', 'cases', 'cases2']) vm.runInContext(fs.readFileSync(`${S}/${f}.js`, 'utf8'), w);
const MAP = { school: 'managing-adhd-autism-learning-disabilities-and-concussion', trauma: 'disorders-related-to-trauma-anxiety-and-stress', cognition: 'cognitive-psychology-and-neuropsychology' };
fs.mkdirSync(new URL('public/content', import.meta.url), { recursive: true });
for (const c of w.COURSES) {
  const id = MAP[c.id]; by[id].k = c.lessons.map(l => l.t); by[id].u = c.units;
  c.lessons.forEach((l, i) => {
    const ch = c.exam.filter(q => q[3] === i).map(q => [q[0], [...q[1]], q[2]]); if (!ch.some(q => q[0] === l.check[0])) ch.unshift([l.check[0], [...l.check[1]], l.check[2]]);
    add(id, i, l.t, l.min, l.goal, l.body, l.terms.map(x => [...x]), ch, c.cards.filter(x => x[2] === i).map(x => [x[0], x[1]]));
  });
  fs.writeFileSync(new URL(`public/content/${id}.json`, import.meta.url), JSON.stringify({ units: c.units, cases: c.cases }));
}
for (const c of cat) { const ns = out.filter(l => l.course_id === c.id).length; if (ns) c.w = out.filter(l => l.course_id === c.id).map(l => l.n); if (!c.u) c.n = 24; }
fs.writeFileSync(new URL('content/written.json', import.meta.url), JSON.stringify(out));
fs.writeFileSync(new URL('public/catalogue.json', import.meta.url), JSON.stringify(cat));
fs.writeFileSync(new URL('netlify/lib/seed.mjs', import.meta.url), 'export const courses = ' + JSON.stringify(cat) + ';\nexport const lessons = ' + JSON.stringify(out) + ';\n');
console.log(cat.length, 'courses,', cat.reduce((n, c) => n + (c.n || c.k.length), 0), 'lessons outlined,', out.length, 'written in', cat.filter(c => c.w).length, 'courses;', out.reduce((n, l) => n + l.checks.length, 0), 'questions,', out.reduce((n, l) => n + l.cards.length, 0), 'cards');
