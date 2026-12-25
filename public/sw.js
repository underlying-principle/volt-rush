// Repeat loads come straight from disk; each file is refreshed in the
// background so a new deploy shows up on the following visit.
const CACHE = 'volt-rush-v2';
const CORE = ['./', 'engine.html', 'three.module.js', 'coachwork.js', 'cockpit.js', 'podium.js', 'victory.js', 'victory/rig.js',
  'instruments.js', 'helmet.js', 'workshop.js', 'playgama-bridge.js', 'playgama-bridge-config.json'];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => Promise.allSettled(CORE.map(url => cache.add(url)))));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('volt-rush-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || request.headers.has('range')
    || url.pathname.includes('/api/')) return;
  const opened = caches.open(CACHE);
  const cached = opened.then(c => c.match(request, { ignoreSearch: request.mode === 'navigate' }));
  const network = cached.then(hit => fetch(request, hit ? { cache: 'no-cache' } : undefined)).then(response => {
    if (response.status === 200) {
      const copy = response.clone();
      event.waitUntil(opened.then(c => c.put(request, copy)).catch(() => {}));
    }
    return response;
  });
  event.respondWith(cached.then(hit => hit || network));
  event.waitUntil(network.catch(() => {}));
});
