/* Admin service worker — intentionally minimal and privacy-safe.
   It NEVER caches HTML pages, API responses or anything behind sign-in, so a shared phone can't leak data.
   It only keeps a tiny offline notice, shown when a page can't be reached. */
const CACHE = "hp-admin-offline-v1";
const OFFLINE = "/admin-offline.html";
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
});
