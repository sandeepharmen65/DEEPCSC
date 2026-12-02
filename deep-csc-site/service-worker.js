self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Customer pages, login sessions, API responses, and uploaded files always use
// the live network. This worker intentionally stores no customer or account data.
self.addEventListener('fetch', () => {});
