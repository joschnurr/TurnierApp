// Service Worker: hält die App für den Offline-Betrieb vor (Sportplatz ohne Netz).
// Cache-Name und Dateiliste setzt der Build; ein neuer Build bekommt einen neuen Cache.
const CACHE = '__CACHE__';
const DATEIEN = __DATEIEN__;

// cache: 'reload' – am HTTP-Cache vorbei, sonst landet nach zwei schnellen Updates die alte Seite im neuen Cache.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((namen) => Promise.all(namen.filter((n) => n.startsWith('turnierapp-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Erst der Cache, dann das Netz; Seitenaufrufe fallen offline auf index.html zurück.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((treffer) => treffer
    ?? fetch(e.request).catch(() => (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
