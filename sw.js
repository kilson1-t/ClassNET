const CACHE = 'classnet-v12';
importScripts('./js/audio-map.js');
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './fonts/bricolage-grotesque-latin.woff2',
  './fonts/figtree-latin.woff2',
  './js/audio-map.js',
  './js/content.js',
  './js/state.js',
  './js/cat-ai.js',
  './js/views.js',
  './js/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  ...Object.values(self.CLASSNET_AUDIO || {})
];

// Pré-cache com concorrência limitada (evita pico de rede/layout no arranque)
async function precache(c, urls) {
  const queue = urls.slice();
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const u = queue.shift();
      try { await c.add(new Request(u, { cache: 'reload' })); } catch (e) { /* retries no fetch */ }
    }
  }));
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => precache(c, ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  // Rede primeiro (garante actualizações); cache como fallback offline
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
