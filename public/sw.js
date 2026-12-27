// Keeps the app itself on the device so it opens without internet. Lessons are stored separately, when a student downloads a course.
const V = 'ecogni-1', SHELL = ['/', '/app.css', '/app.js', '/core.js', '/tutor.js', '/staff.js', '/voice.js', '/supabase.js', '/catalogue.json', '/icon.svg', '/app.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const key = e.request.mode === 'navigate' ? '/' : u.pathname;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.type === 'basic') { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(key, c))); } return r; }).catch(async () => await caches.match(key) || Response.error()));
});
