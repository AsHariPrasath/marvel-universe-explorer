// Service worker: app shell cached on install, assets cache-first,
// API network-first with a cached fallback, offline page for navigations.
// Paths are relative to where the worker is served, so it also works from a
// GitHub Pages sub-path such as /my-repo/.
const VERSION = 'mue-v2';
const BASE = new URL('./', self.location).pathname; // e.g. "/" or "/my-repo/"
const SHELL = [BASE, `${BASE}offline.html`, `${BASE}icon.svg`, `${BASE}manifest.webmanifest`];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const put = (key, res) => caches.open(VERSION).then((c) => c.put(key, res));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  const rel = url.pathname.slice(BASE.length); // path after the base, no leading slash

  // Server API: network first, fall back to the last cached response. Admin and personal data are never cached.
  if (rel.startsWith('api/')) {
    if (rel.startsWith('api/admin') || rel.startsWith('api/me')) return;
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) put(req, res.clone());
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || new Response(JSON.stringify({ error: 'Offline' }), { status: 503, headers: { 'content-type': 'application/json' } })))
    );
    return;
  }

  // Static build's content database: versioned URL, so cache first; drop older versions when a new one arrives.
  if (rel.startsWith('data/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then(async (c) => {
                for (const k of await c.keys()) if (new URL(k.url).pathname === url.pathname && k.url !== req.url) await c.delete(k);
                await c.put(req, copy);
              });
            }
            return res;
          })
      )
    );
    return;
  }

  // Page navigations: network, then cached shell, then the offline page.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          put(BASE, res.clone());
          return res;
        })
        .catch(() => caches.match(BASE).then((r) => r || caches.match(`${BASE}offline.html`)))
    );
    return;
  }

  // Static assets (hashed filenames): cache first.
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && (rel.startsWith('assets/') || SHELL.includes(url.pathname))) put(req, res.clone());
          return res;
        })
    )
  );
});
