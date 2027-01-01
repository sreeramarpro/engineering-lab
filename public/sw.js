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

const SQL_VERSION = '0.6.4';
const SQL_CACHE = `engineering-lab-sql-v${SQL_VERSION}`;
const SQL_PREFIX = `/sql-runtime/v${SQL_VERSION}/`;
const SQL_ASSETS = [
  `${SQL_PREFIX}sql-worker.js`,
  `${SQL_PREFIX}index.js`,
  `${SQL_PREFIX}pglite.wasm`,
  `${SQL_PREFIX}initdb.wasm`,
  `${SQL_PREFIX}pglite.data`,
  `${SQL_PREFIX}chunk-3LNCYGQA.js`,
  `${SQL_PREFIX}chunk-7UUTIDJI.js`,
  `${SQL_PREFIX}chunk-BVTJVUF5.js`,
  `${SQL_PREFIX}chunk-CN4FP43F.js`,
  `${SQL_PREFIX}chunk-I3XONW5N.js`,
  `${SQL_PREFIX}chunk-M6BQQ6KB.js`,
  `${SQL_PREFIX}chunk-QYLHZBC4.js`,
  `${SQL_PREFIX}chunk-TOAXALXS.js`,
  `${SQL_PREFIX}chunk-YUK7XDDU.js`,
];

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  const expected = new Set([APP_CACHE, PYODIDE_CACHE, SQL_CACHE]);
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

  if (url.pathname.startsWith(SQL_PREFIX)) {
    event.respondWith(cacheFirst(request, SQL_CACHE));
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
  if (!msg || (msg.type !== 'PREWARM_PYODIDE' && msg.type !== 'PREWARM_SQL')) return;

  const isSql = msg.type === 'PREWARM_SQL';
  const targetCache = isSql ? SQL_CACHE : PYODIDE_CACHE;
  const targetAssets = isSql ? SQL_ASSETS : PYODIDE_ASSETS;
  const targetVersion = isSql ? SQL_VERSION : PYODIDE_VERSION;

  const port = event.ports && event.ports[0];
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(targetCache);
        for (const assetUrl of targetAssets) {
          const existing = await cache.match(assetUrl);
          if (existing) continue;
          const res = await fetch(assetUrl, { cache: 'no-cache' });
          if (!res.ok) {
            throw new Error(`Failed to download ${assetUrl} (HTTP ${res.status})`);
          }
          await cache.put(assetUrl, res);
        }
        port?.postMessage({ ok: true, version: targetVersion, count: targetAssets.length });
      } catch (err) {
        port?.postMessage({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })()
  );
});
