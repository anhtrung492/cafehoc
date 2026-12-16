/* Service Worker – giúp EduGame hoạt động 100% Offline trên iPad & máy tính */
const CACHE_NAME = 'edugame-offline-v4';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './data/catalog.json',
  './data/content.json',
  './data/rewards.json',
  './data/audio-manifest.json',
  './js/main.js',
  './js/storage/db.js',
  './js/audio/sound.js',
  './js/ui/dom.js',
  './js/ui/theme-bg.js',
  './js/ui/pet-svg.js',
  './js/ui/runner.js',
  './js/ui/gamification.js',
  './js/ui/screens.js',
  './js/games/engine-core.js',
  './js/games/engine-canvas.js',
  './js/games/engine-music.js',
  './js/games/engine-count.js',
  './js/games/index.js',
  './assets/images/background.jpg',
  './assets/images/backgrounds/bg-rainbow.svg',
  './assets/images/backgrounds/bg-ocean.svg',
  './assets/images/backgrounds/bg-forest.svg',
  './assets/images/backgrounds/bg-sunset.svg',
  './assets/images/mascot.jpg',
  './assets/images/mascot-cheer.jpg',
  './assets/images/icon-192.png',
  './assets/images/icon-512.png',
  './assets/images/worlds/world-mausac.svg',
  './assets/images/worlds/world-hinhhoc.svg',
  './assets/images/worlds/world-demso.svg',
  './assets/images/worlds/world-chucai.svg',
  './assets/images/worlds/world-dongvat.svg',
  './assets/images/worlds/world-logic.svg',
  './assets/images/worlds/world-trinho.svg',
  './assets/images/worlds/world-quansat.svg',
  './assets/images/worlds/world-vandong.svg',
  './assets/images/worlds/world-amnhac.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return resp;
        })
        .catch(() => cached);
    })
  );
});
