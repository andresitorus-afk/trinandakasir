const CACHE = 'trinandakasir-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          for (const path of ['/pos/material', '/pos/bengkel', '/pos/apotek', '/products']) {
            const hit = await caches.match(path);
            if (hit) return hit;
          }
          return new Response(
            '<!doctype html><meta charset="utf-8"><title>Offline</title><body style="font-family:system-ui;padding:40px;text-align:center"><h2>Anda sedang offline</h2><p>Halaman ini belum pernah dibuka saat online. Buka aplikasi kasir yang sudah terpasang.</p></body>',
            { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } },
          );
        }),
    );
    return;
  }

  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.host);
  if (url.origin === self.location.origin || isFont) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
