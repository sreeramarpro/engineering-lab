const APP_CACHE = 'engineering-lab-app-v2';
const PYODIDE_VERSION = '0.27.3';
const PYODIDE_CACHE = `engineering-lab-pyodide-v${PYODIDE_VERSION}`;
const PYODIDE_PREFIX = `/pyodide/v${PYODIDE_VERSION}/`;
const PYODIDE_ASSETS = [
  `${PYODIDE_PREFIX}pyodide.js`,
  `${PYODIDE_PREFIX}pyodide.asm.js`,
  `${PYODIDE_PREFIX}pyodide.asm.wasm`,
  `${PYODIDE_PREFIX}pyodide-lock.json`,
  `${PYODIDE_PREFIX}python_stdlib.zip`,
];

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  const expected = new Set([APP_CACHE, PYODIDE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !expected.has(k)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok && response.type === 'basic') {
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw err;
  }
}

async function networkFirstPage(request) {
  return networkFirst(request, APP_CACHE);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith(PYODIDE_PREFIX)) {
    event.respondWith(cacheFirst(request, PYODIDE_CACHE));
    return;
  }

  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/workers/')
  ) {
    event.respondWith(networkFirst(request, APP_CACHE));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
  }
});

self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || msg.type !== 'PREWARM_PYODIDE') return;

  const port = event.ports && event.ports[0];
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(PYODIDE_CACHE);
        for (const assetUrl of PYODIDE_ASSETS) {
          const existing = await cache.match(assetUrl);
          if (existing) continue;
          const res = await fetch(assetUrl, { cache: 'no-cache' });
          if (!res.ok) {
            throw new Error(`Failed to download ${assetUrl} (HTTP ${res.status})`);
          }
          await cache.put(assetUrl, res);
        }
        port?.postMessage({ ok: true, version: PYODIDE_VERSION, count: PYODIDE_ASSETS.length });
      } catch (err) {
        port?.postMessage({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })()
  );
});
