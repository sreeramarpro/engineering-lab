export const PYODIDE_VERSION = '0.27.3';
export const PYODIDE_CACHE_NAME = `engineering-lab-pyodide-v${PYODIDE_VERSION}`;
export const PYODIDE_REQUIRED_ASSETS = [
  `/pyodide/v${PYODIDE_VERSION}/pyodide.js`,
  `/pyodide/v${PYODIDE_VERSION}/pyodide.asm.js`,
  `/pyodide/v${PYODIDE_VERSION}/pyodide.asm.wasm`,
  `/pyodide/v${PYODIDE_VERSION}/pyodide-lock.json`,
  `/pyodide/v${PYODIDE_VERSION}/python_stdlib.zip`,
] as const;

export type PyodideOfflineCacheStatus =
  | 'unsupported'
  | 'uncached'
  | 'partial'
  | 'cached';

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function registerEngineeringLabSW(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch(() => null);
  }
  return swRegistrationPromise;
}

export async function getPyodideCacheStatus(): Promise<{
  status: PyodideOfflineCacheStatus;
  cachedCount: number;
  totalCount: number;
}> {
  const totalCount = PYODIDE_REQUIRED_ASSETS.length;
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { status: 'unsupported', cachedCount: 0, totalCount };
  }
  try {
    const cache = await window.caches.open(PYODIDE_CACHE_NAME);
    let cachedCount = 0;
    for (const url of PYODIDE_REQUIRED_ASSETS) {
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

export async function prewarmPyodideRuntimeCache(): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { ok: false, error: 'Browser Cache API is unavailable.' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const current = await getPyodideCacheStatus();
    if (current.status === 'cached') return { ok: true };
    return {
      ok: false,
      error: 'Browser is offline and Pyodide runtime assets are not cached locally yet.',
    };
  }
  try {
    await registerEngineeringLabSW();
    const cache = await window.caches.open(PYODIDE_CACHE_NAME);
    for (const assetUrl of PYODIDE_REQUIRED_ASSETS) {
      const existing = await cache.match(assetUrl);
      if (existing) continue;
      const res = await fetch(assetUrl);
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
