/* Service worker — appli Devis L'Univers de la Rénovation
   Cache l'appli pour l'ouvrir vite et hors ligne.
   Les données (clients, devis) restent dans localStorage, jamais dans ce cache. */
const CACHE = 'devis-lunivers-v9';
const ASSETS = [
  './',
  './index.html',
  './signer.html',
  './manifest.webmanifest',
  './logo.js',
  './icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return; /* envois mail/signature : toujours le réseau */
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* BAN, Google, polices : réseau direct */

  if (req.mode === 'navigate') {
    /* Page : réseau d'abord (nouvelle version), cache en secours hors ligne */
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }
  /* Fichiers de l'appli : cache d'abord, réseau en secours */
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(cache => cache.put(req, copy));
      return res;
    }))
  );
});
