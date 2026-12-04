const CACHE_NAME = 'cbt-pwa-v3';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './qris-pkbm-modal.jpg',
  './qris-pkbm-unduh.jpg'
];

self.addEventListener('install', event => {
  self.skipWaiting(); // versi baru langsung siap dipakai
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)) // hapus cache lama (v1)
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;

  // Hanya tangani GET dari situs ini. Permintaan ke Supabase dan CDN dibiarkan langsung ke jaringan.
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Halaman (index.html): utamakan versi terbaru dari jaringan, cadangan dari cache jika offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const salinan = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, salinan));
          return res;
        })
        .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // File lain (icon, manifest, QRIS): cache dulu, jaringan sebagai cadangan.
  event.respondWith(
    caches.match(req).then(res => res || fetch(req))
  );
});
