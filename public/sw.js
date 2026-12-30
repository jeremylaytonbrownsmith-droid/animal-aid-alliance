// Deliberately not a caching/offline service worker — this app requires
// a live connection to the server for every page (clinical and financial
// data, never cached). This no-op worker exists only so Chrome/Edge/
// desktop treat the app as installable; it passes every request straight
// through to the network.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => event.respondWith(fetch(event.request)));
