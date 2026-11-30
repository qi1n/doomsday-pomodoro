const CACHE = 'doomsday-pomo-v4-2';
const FILES = [
  './', './index.html', './css/style.css', './icon.svg', './manifest.webmanifest',
  './js/util.js', './js/data.js', './js/story.js', './js/pixel.js', './js/store.js', './js/meta.js', './js/cards.js', './js/ai.js',
  './js/combat.js', './js/run.js', './js/scene.js', './js/ui.js', './js/main.js',
  './img/enc/enc-sick.jpg', './img/enc/enc-mold.jpg', './img/enc/enc-rats.jpg',
  './img/enc/enc-neighbor.jpg', './img/enc/enc-biscuit.jpg', './img/enc/enc-empty.jpg',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 联网时优先拿最新文件，离线时用缓存
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request))
  );
});
