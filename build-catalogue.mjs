import fs from 'fs';
const P = { shared: null, cs: 'C', nursing: 'N', midwifery: 'M', pa: 'P', lab: 'L', more: null }, out = [], seen = new Map();
const slug = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 #+-]/g, '').replace(/c\+\+/g, 'cpp').replace(/c#/g, 'csharp').replace(/[#+]/g, '').trim().replace(/[\s-]+/g, '-');
for (const [f, p] of Object.entries(P)) for (const line of fs.readFileSync(new URL(`catalogue/${f}.txt`, import.meta.url), 'utf8').split('\n')) {
  if (!line || line[0] === '#') continue;
  const [a, t, b, k] = line.split('|'), [lv, ps] = a.split(' '), topics = k.split(';').map(x => x.trim()), id = slug(t);
  if (seen.has(id)) throw new Error('duplicate ' + t); seen.set(id, 1);
  if (topics.length !== 8 || new Set(topics).size !== 8) throw new Error(topics.length + ' topics: ' + t);
  if (!['100', '200', '300', '400'].includes(lv)) throw new Error('level ' + t);
  out.push({ id, t, p: ps || p, l: +lv, b, k: topics });
}
export default out;
if (process.argv[2]) { fs.writeFileSync(process.argv[2], JSON.stringify(out)); const n = {}; for (const c of out) for (const x of c.p) n[x] = (n[x] || 0) + 1; console.log(out.length, 'courses', out.length * 8, 'lessons', n); }
