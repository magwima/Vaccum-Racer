/* Vacuum Racers offline cache. When you upload a change, raise the number in VERSION, in the js/ list below, and after ?v= in index.html (all three the same), so players get the update. */
const VERSION = 'vacuum-racer-v16';
const CORE = ['./', 'three.min.js', 'GLTFLoader.js', ...['circuit', 'items', 'drivers', 'build', 'tracks', 'music', 'grandprix', 'post', 'load'].map(f => 'js/' + f + '.js?v=16'), 'models/avocado.glb', 'models/pineapple.glb', 'models/dragon.glb', 'models/citrus.glb', 'models/sunset.glb', 'models/mantis.glb', 'models/coco.glb', 'models/grape.glb', 'models/mite.glb', 'models/dune.glb', 'models/milo.glb', 'models/lupe.glb', 'models/bobby.glb', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'poster.jpg', 'fonts/bungee.woff2', 'fonts/nunito.woff2', 'img/track-1.jpg', 'img/track-2.jpg', 'img/track-3.jpg', 'img/track-4.jpg', 'img/track-5.jpg', 'img/track-6.jpg', 'img/track-7.jpg', 'img/track-8.jpg', 'img/track-9.jpg', 'img/track-10.jpg', 'img/truck-avocado.webp', 'img/truck-pineapple.webp', 'img/truck-dragon.webp', 'img/truck-citrus.webp', 'img/truck-sunset.webp', 'img/truck-mantis.webp', 'img/truck-coco.webp', 'img/truck-grape.webp', 'img/truck-mite.webp', 'img/truck-dune.webp', 'img/driver-milo.webp', 'img/driver-milo-2.webp', 'img/driver-lupe.webp', 'img/driver-lupe-2.webp', 'img/driver-bobby.webp', 'img/driver-bobby-2.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('vacuum-racer-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // The page itself: try the network first so updates arrive, fall back to the cached copy offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { if (r.ok && !r.redirected) { const copy = r.clone(); caches.open(VERSION).then(c => c.put('./', copy)); } return r; })
      .catch(() => caches.open(VERSION).then(c => c.match('./'))));
    return;
  }
  // Everything else: use the cache when we have it, and refresh it in the background.
  if (url.origin === location.origin) {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
