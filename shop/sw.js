// Service Worker «Смена»: офлайн-работа и уведомления.
const CACHE_VERSION = 'smena-v1';
const ASSETS = ['./', './index.html', './app.css', './store.js', './core.js', './demo.js', './app.js', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './fonts/nunito-cyrillic-400-normal.woff2', './fonts/nunito-latin-400-normal.woff2', './fonts/nunito-cyrillic-700-normal.woff2', './fonts/nunito-latin-700-normal.woff2', './fonts/nunito-cyrillic-800-normal.woff2', './fonts/nunito-latin-800-normal.woff2'];
const SCOPE = self.registration.scope;
const CACHE_NAME = `${CACHE_VERSION}|${SCOPE}`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k.endsWith('|' + SCOPE)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Сначала сеть (свежая версия), без связи — кэш
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
  );
});
// Web Push с сервера (следующий этап): {title, body}
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Смена', { body: d.body || '', icon: 'icons/icon-192.png', tag: d.tag }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => (list.length ? list[0].focus() : self.clients.openWindow('./'))));
});
