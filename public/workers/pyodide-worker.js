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

const WORKSPACE_ROOT = '/workspace';
const MAX_SYNC_FILES = 200;
const MAX_SYNC_FILE_BYTES = 512 * 1024;

function rmTreeSafe(FS, targetPath) {
  try {
    const stat = FS.stat(targetPath);
    if (FS.isDir(stat.mode)) {
      for (const name of FS.readdir(targetPath)) {
        if (name === '.' || name === '..') continue;
        rmTreeSafe(FS, `${targetPath}/${name}`);
      }
      if (targetPath !== WORKSPACE_ROOT) {
        FS.rmdir(targetPath);
      }
    } else {
      FS.unlink(targetPath);
    }
  } catch {
    // Ignore missing path
  }
}

function ensureDirRecursive(FS, dirPath) {
  const parts = dirPath.split('/').filter(Boolean);
  let cur = '';
  for (const part of parts) {
    cur += `/${part}`;
    try {
      FS.stat(cur);
    } catch {
      FS.mkdir(cur);
    }
  }
}

function isSafeRelativePath(rel) {
  if (typeof rel !== 'string' || !rel || rel.startsWith('/') || rel.includes('\\') || rel.includes('\0')) {
    return false;
  }
  const segs = rel.split('/');
  return segs.every((s) => s && s !== '.' && s !== '..' && s !== '__pycache__' && !s.endsWith('.pyc'));
}

function snapshotWorkspaceTree(FS, dirPath, prefix, out) {
  if (out.length >= MAX_SYNC_FILES) return;
  let entries = [];
  try {
    entries = FS.readdir(dirPath);
  } catch {
    return;
  }
  for (const name of entries) {
    if (out.length >= MAX_SYNC_FILES) break;
    if (name === '.' || name === '..' || name === '__pycache__' || name.endsWith('.pyc')) continue;
    const full = `${dirPath}/${name}`;
    const rel = prefix ? `${prefix}/${name}` : name;
    try {
      const stat = FS.stat(full);
      if (FS.isDir(stat.mode)) {
        snapshotWorkspaceTree(FS, full, rel, out);
      } else if (FS.isFile(stat.mode)) {
        if (stat.size > MAX_SYNC_FILE_BYTES) continue;
        const text = FS.readFile(full, { encoding: 'utf8' });
        out.push({ relativePath: rel, content: text });
      }
    } catch {
      // Skip unreadable or binary file
    }
  }
}

self.onmessage = async (event) => {
  const { id, type, code, testHarness, workspaceFiles } = event.data;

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

      const hasWorkspace = Array.isArray(workspaceFiles);
      if (hasWorkspace) {
        ensureDirRecursive(pyodide.FS, WORKSPACE_ROOT);
        rmTreeSafe(pyodide.FS, WORKSPACE_ROOT);
        ensureDirRecursive(pyodide.FS, WORKSPACE_ROOT);
        for (const f of workspaceFiles) {
          if (!f || !isSafeRelativePath(f.relativePath) || typeof f.content !== 'string') continue;
          const fullPath = `${WORKSPACE_ROOT}/${f.relativePath}`;
          const lastSlash = fullPath.lastIndexOf('/');
          if (lastSlash > WORKSPACE_ROOT.length) {
            ensureDirRecursive(pyodide.FS, fullPath.slice(0, lastSlash));
          }
          pyodide.FS.writeFile(fullPath, f.content, { encoding: 'utf8' });
        }
        pyodide.FS.chdir(WORKSPACE_ROOT);
        await pyodide.runPythonAsync(
          `import sys\nif "${WORKSPACE_ROOT}" not in sys.path:\n    sys.path.insert(0, "${WORKSPACE_ROOT}")`
        );
      }

      // Fresh isolated globals dictionary per run for deterministic lab behavior
      const namespace = pyodide.globals.get('dict')();

      let testsPassed = null;
      let testError = null;
      let workspaceFilesAfter = undefined;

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
        if (hasWorkspace) {
          workspaceFilesAfter = [];
          snapshotWorkspaceTree(pyodide.FS, WORKSPACE_ROOT, '', workspaceFilesAfter);
        }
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
        ...(workspaceFilesAfter !== undefined ? { workspaceFilesAfter } : {}),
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
