export const PGLITE_VERSION = '0.6.4';
export const SQL_RUNTIME_PREFIX = `/sql-runtime/v${PGLITE_VERSION}/`;
export const SQL_WORKER_URL = `${SQL_RUNTIME_PREFIX}sql-worker.js`;
export const SQL_CACHE_NAME = `engineering-lab-sql-v${PGLITE_VERSION}`;

export const SQL_REQUIRED_ASSETS = [
  `${SQL_RUNTIME_PREFIX}sql-worker.js`,
  `${SQL_RUNTIME_PREFIX}index.js`,
  `${SQL_RUNTIME_PREFIX}pglite.wasm`,
  `${SQL_RUNTIME_PREFIX}initdb.wasm`,
  `${SQL_RUNTIME_PREFIX}pglite.data`,
  `${SQL_RUNTIME_PREFIX}chunk-3LNCYGQA.js`,
  `${SQL_RUNTIME_PREFIX}chunk-7UUTIDJI.js`,
  `${SQL_RUNTIME_PREFIX}chunk-BVTJVUF5.js`,
  `${SQL_RUNTIME_PREFIX}chunk-CN4FP43F.js`,
  `${SQL_RUNTIME_PREFIX}chunk-I3XONW5N.js`,
  `${SQL_RUNTIME_PREFIX}chunk-M6BQQ6KB.js`,
  `${SQL_RUNTIME_PREFIX}chunk-QYLHZBC4.js`,
  `${SQL_RUNTIME_PREFIX}chunk-TOAXALXS.js`,
  `${SQL_RUNTIME_PREFIX}chunk-YUK7XDDU.js`,
] as const;

export type SqlOfflineCacheStatus = 'unsupported' | 'uncached' | 'partial' | 'cached';

export async function getSqlCacheStatus(): Promise<{
  status: SqlOfflineCacheStatus;
  cachedCount: number;
  totalCount: number;
}> {
  const totalCount = SQL_REQUIRED_ASSETS.length;
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { status: 'unsupported', cachedCount: 0, totalCount };
  }
  try {
    const cache = await window.caches.open(SQL_CACHE_NAME);
    let cachedCount = 0;
    for (const url of SQL_REQUIRED_ASSETS) {
      const hit = await cache.match(url);
      if (hit) cachedCount += 1;
    }
    if (cachedCount === totalCount) {
      return { status: 'cached', cachedCount, totalCount };
    }
    if (cachedCount > 0) {
      return { status: 'partial', cachedCount, totalCount };
    }
    return { status: 'uncached', cachedCount: 0, totalCount };
  } catch {
    return { status: 'unsupported', cachedCount: 0, totalCount };
  }
}

export async function prewarmSqlRuntimeCache(): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { ok: false, error: 'Browser Cache API is unavailable.' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const current = await getSqlCacheStatus();
    if (current.status === 'cached') return { ok: true };
    return {
      ok: false,
      error: 'Browser is offline and SQL runtime assets are not cached locally yet.',
    };
  }
  try {
    const cache = await window.caches.open(SQL_CACHE_NAME);
    for (const assetUrl of SQL_REQUIRED_ASSETS) {
      const existing = await cache.match(assetUrl);
      if (existing) continue;
      const res = await fetch(assetUrl, { cache: 'no-cache' });
      if (!res.ok) {
        return { ok: false, error: `Failed to cache ${assetUrl} (HTTP ${res.status}).` };
      }
      await cache.put(assetUrl, res);
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
