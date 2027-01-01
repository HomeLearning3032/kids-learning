// Kids Learning offline copy. The version changes whenever the app changes.
const CACHE = 'kids-learning-cdbce5db89';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
// cache: 'reload' skips the browser's own saved copy, so an old page is never stored as the new one
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kids-learning-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
const saved = req => caches.match(req, {ignoreSearch: true}).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
// opening the app: newest page when online, the saved one when offline or slow
const newest = async req => {
  const net = fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}).then(async r => { if (!r.ok) throw new Error(r.status); const c = await caches.open(CACHE); await Promise.all([c.put('./', r.clone()), c.put('index.html', r.clone())]); return r; });
  net.catch(() => {});
  const late = new Promise(ok => setTimeout(ok, 4000)).then(() => saved(req)).then(r => r || net);
  return Promise.race([net, late]).catch(async () => (await saved(req)) || net);
};
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { const root = new URL('./', self.registration.scope).pathname; if (u.pathname === root || u.pathname === root + 'index.html') { const p = newest(e.request); e.respondWith(p); e.waitUntil(p.catch(() => {})); return; } }
  e.respondWith(saved(e.request).then(r => r || fetch(e.request)));
});
