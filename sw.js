/* Crema POS: keeps a copy of the app on the device so it opens with no internet.
   Sales data is NOT stored here; it lives in the browser's own storage and is never touched by this file. */
const VERSION = 'crema-pos-v11';
const CORE = ['./index.html'];   /* must be saved, or the install fails */
const EXTRA = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];   /* nice to have: a missing one never blocks the install */

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(CORE).then(function () { return Promise.all(EXTRA.map(function (u) { return c.add(u).catch(function () {}); })); });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    /* open instantly from the saved copy, and quietly fetch a newer copy for next time */
    e.respondWith(caches.match('./index.html').then(function (cached) {
      const fresh = fetch(req).then(function (res) {
        if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(function (c) { c.put('./index.html', copy); }); }
        return res;
      }).catch(function () { return cached; });
      e.waitUntil(fresh.catch(function () {}));
      return cached || fresh;
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
