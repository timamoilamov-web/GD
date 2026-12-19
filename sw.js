// Service Worker «ГЛАВНАЯ ДЕТАЛЬ»: офлайн-работа и уведомления.
// При каждом обновлении файлов на хостинге увеличивайте CACHE_VERSION.
const CACHE_VERSION = 'gd-v10';
const ASSETS = [
  './',
  './index.html',
  './css/app.css',
  './js/config.js',
  './js/store.js',
  './js/app.js',
  './js/team.js',
  './vendor/html2canvas.min.js',
  './vendor/jspdf.umd.min.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './fonts/RotondaC-Regular.woff2',
  './fonts/RotondaC-Bold.woff2',
  './fonts/nunito-cyrillic-400-normal.woff2',
  './fonts/nunito-latin-400-normal.woff2',
  './fonts/nunito-cyrillic-600-normal.woff2',
  './fonts/nunito-latin-600-normal.woff2',
  './fonts/nunito-cyrillic-700-normal.woff2',
  './fonts/nunito-latin-700-normal.woff2',
  './fonts/nunito-cyrillic-800-normal.woff2',
  './fonts/nunito-latin-800-normal.woff2',
];

// Боевая (/GD/) и тестовая (/GD/test/) копии живут на одном домене — у каждой свой кэш
const SCOPE = self.registration.scope;
const IS_TEST_SCOPE = /\/test\/$/.test(SCOPE);
const CACHE_NAME = `${CACHE_VERSION}|${SCOPE}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && (k.endsWith('|' + SCOPE) || !k.includes('|'))).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Сначала сеть (всегда свежая версия), при отсутствии связи — кэш.
// Запросы к API не кэшируются.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  // Боевой воркер не трогает тестовую копию
  if (!IS_TEST_SCOPE && url.href.startsWith(SCOPE + 'test/')) return;
  // Приложение магазина «Смена» (папка shop/) обслуживает свой воркер
  if (url.href.startsWith(SCOPE + 'shop/')) return;
  event.respondWith(
    // no-cache: всегда спрашиваем сервер о свежей версии (GitHub Pages разрешает кэш на 10 минут)
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
  );
});

// Web Push с сервера (этап 2): {title, body, orderId}
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: 'ГЛАВНАЯ ДЕТАЛЬ', body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'ГЛАВНАЯ ДЕТАЛЬ', {
      body: data.body || '',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      tag: data.tag || undefined,
      data: { orderId: data.orderId || null },
    })
  );
});

// Нажатие на уведомление — открыть акт
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const orderId = event.notification.data && event.notification.data.orderId;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          client.postMessage({ type: 'open-order', orderId });
          return client.focus();
        }
      }
      return self.clients.openWindow(orderId ? `./index.html#order=${encodeURIComponent(orderId)}` : './index.html');
    })
  );
});
