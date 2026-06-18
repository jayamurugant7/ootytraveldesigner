const CACHE_NAME = 'otd-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/blog.html',
  '/dashboard.html',
  '/admin.html',
  '/css/style.css',
  '/js/main.js',
  '/js/auth.js',
  '/js/admin.js',
  '/manifest.json',
  '/locales/en.json',
  '/locales/ta.json',
  '/locales/ml.json',
  '/locales/kn.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
});

self.addEventListener('fetch', (event) => {
  // Only cache GET requests and avoid API calls
  if (event.request.method !== 'GET' || event.request.url.includes('/api/')) {
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse;
        }
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return networkResponse;
      }).catch(() => {
        // Fallback for offline if matching HTML page is cached
        return caches.match('/index.html');
      });
    })
  );
});
