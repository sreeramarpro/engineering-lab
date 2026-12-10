/* eslint-disable no-undef */
let pyodideInstance = null;
let pyodideReadyPromise = null;

const PYODIDE_VERSION = '0.27.3';
const PYODIDE_BASE_URL = `/pyodide/v${PYODIDE_VERSION}/`;
const PYODIDE_CACHE_NAME = `engineering-lab-pyodide-v${PYODIDE_VERSION}`;
const REQUIRED_CACHE_URLS = [
  `${PYODIDE_BASE_URL}pyodide.js`,
  `${PYODIDE_BASE_URL}pyodide.asm.js`,
  `${PYODIDE_BASE_URL}pyodide.asm.wasm`,
  `${PYODIDE_BASE_URL}pyodide-lock.json`,
  `${PYODIDE_BASE_URL}python_stdlib.zip`,
];

async function hasCompleteLocalCache() {
  if (typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(PYODIDE_CACHE_NAME);
    for (const url of REQUIRED_CACHE_URLS) {
      const hit = await cache.match(url);
      if (!hit) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function ensurePyodide() {
  if (pyodideInstance) return pyodideInstance;
  if (!pyodideReadyPromise) {
    pyodideReadyPromise = (async () => {
      try {
        const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
        if (isOffline) {
          const cached = await hasCompleteLocalCache();
          if (!cached) {
            throw new Error(
              'Python runtime assets are not cached locally yet and the browser is offline. Connect once and run or cache Python to enable offline execution.'
            );
          }
        }
        importScripts(`${PYODIDE_BASE_URL}pyodide.js`);
        const pyodide = await loadPyodide({
          indexURL: PYODIDE_BASE_URL,
        });
        pyodideInstance = pyodide;
        return pyodide;
      } catch (err) {
        pyodideReadyPromise = null;
        pyodideInstance = null;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          throw new Error(
            'Python runtime could not initialize while offline because local runtime assets are missing or incomplete.'
          );
        }
        throw err;
      }
    })();
  }
  return pyodideReadyPromise;
}

self.onmessage = async (event) => {
  const { id, type, code, testHarness } = event.data;

  if (type === 'init') {
    try {
      self.postMessage({ id, type: 'status', phase: 'initializing' });
      await ensurePyodide();
      self.postMessage({ id, type: 'ready' });
    } catch (err) {
      self.postMessage({
        id,
        type: 'error',
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (type === 'run') {
    const startTime = performance.now();
    let pyodide;
    try {
      if (!pyodideInstance) {
        self.postMessage({ id, type: 'status', phase: 'initializing' });
      }
      pyodide = await ensurePyodide();
    } catch (initErr) {
      const durationMs = Math.round(performance.now() - startTime);
      const errMsg = initErr instanceof Error ? initErr.message : String(initErr);
      self.postMessage({
        id,
        type: 'result',
        stdout: '',
        stderr: errMsg,
        testsPassed: false,
        testError: errMsg,
        durationMs,
        initFailed: true,
      });
      return;
    }

    try {
      self.postMessage({ id, type: 'status', phase: 'executing' });
      const stdoutLines = [];
      const stderrLines = [];

      pyodide.setStdout({
        batched: (text) => stdoutLines.push(text),
      });
      pyodide.setStderr({
        batched: (text) => stderrLines.push(text),
      });

      // Fresh isolated globals dictionary per run for deterministic lab behavior
      const namespace = pyodide.globals.get('dict')();

      let testsPassed = null;
      let testError = null;

      try {
        await pyodide.runPythonAsync(code, { globals: namespace });

        if (testHarness && testHarness.trim().length > 0) {
          try {
            await pyodide.runPythonAsync(testHarness, { globals: namespace });
            testsPassed = true;
          } catch (tErr) {
            testsPassed = false;
            testError = tErr instanceof Error ? tErr.message : String(tErr);
          }
        }
      } finally {
        namespace.destroy();
      }

      const durationMs = Math.round(performance.now() - startTime);
      self.postMessage({
        id,
        type: 'result',
        stdout: stdoutLines.join('\n'),
        stderr: stderrLines.join('\n'),
        testsPassed,
        testError,
        durationMs,
      });
    } catch (err) {
      const durationMs = Math.round(performance.now() - startTime);
      self.postMessage({
        id,
        type: 'result',
        stdout: '',
        stderr: err instanceof Error ? err.message : String(err),
        testsPassed: false,
        testError: err instanceof Error ? err.message : String(err),
        durationMs,
      });
    }
  }
};
