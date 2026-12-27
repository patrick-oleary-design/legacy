/* So that it opens like an app, and opens at all without a connection. Only the app itself is kept: never anybody's memories. */
const NAME = 'yore-legacy-1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== NAME).map((x) => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/example/') || e.request.headers.has('range')) return
  const keep = (r) => { if (r.ok && r.type === 'basic') { const c = r.clone(); e.waitUntil(caches.open(NAME).then((x) => x.put(e.request.mode === 'navigate' ? '/' : e.request, c))) } return r }
  // (files with a hash in their name never change; everything else is asked for first)
  if (u.pathname.startsWith('/assets/')) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(keep)))
  else e.respondWith(fetch(e.request).then(keep).catch(() => caches.match(e.request.mode === 'navigate' ? '/' : e.request).then((r) => r || Response.error())))
})
