export type PyodideRuntimeStatus =
  | 'idle'
  | 'initializing'
  | 'executing'
  | 'ready'
  | 'error';

export interface PythonRunResult {
  stdout: string;
  stderr: string;
  testsPassed: boolean | null;
  testError: string | null;
  durationMs: number;
  timedOut?: boolean;
  cancelled?: boolean;
  initFailed?: boolean;
  workspaceFilesAfter?: { relativePath: string; content: string }[];
}

export interface WorkerLike {
  postMessage: (msg: unknown) => void;
  terminate: () => void;
  onmessage: ((event: { data: Record<string, unknown> }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}

type PendingRequest = {
  resolve: (value: PythonRunResult) => void;
  reject: (reason?: unknown) => void;
  timeoutId: ReturnType<typeof setTimeout>;
};

export const DEFAULT_PYODIDE_IDLE_RELEASE_MS = 60_000;

export class PyodideRunner {
  private worker: WorkerLike | null = null;
  private reqCounter = 0;
  private pending = new Map<number, PendingRequest>();
  private status: PyodideRuntimeStatus = 'idle';
  private lastError: string | null = null;
  private statusListeners = new Set<(status: PyodideRuntimeStatus) => void>();
  private createWorkerFn: () => WorkerLike;
  private warmupPromise: Promise<void> | null = null;
  private idleReleaseMs: number;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    createWorkerFn?: () => WorkerLike,
    options?: { idleReleaseMs?: number }
  ) {
    this.idleReleaseMs = options?.idleReleaseMs ?? DEFAULT_PYODIDE_IDLE_RELEASE_MS;
    this.createWorkerFn =
      createWorkerFn ??
      (() => {
        if (typeof window === 'undefined' || typeof Worker === 'undefined') {
          throw new Error('Pyodide can only run in a browser environment.');
        }
        return new Worker('/workers/pyodide-worker.js') as unknown as WorkerLike;
      });
  }

  private clearIdleTimer() {
    if (this.idleTimer !== null) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
  }

  private scheduleIdleReleaseIfUnused() {
    this.clearIdleTimer();
    if (
      this.idleReleaseMs <= 0 ||
      !this.worker ||
      this.statusListeners.size > 0 ||
      this.pending.size > 0 ||
      this.warmupPromise !== null ||
      this.status !== 'ready'
    ) {
      return;
    }
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (
        this.worker &&
        this.statusListeners.size === 0 &&
        this.pending.size === 0 &&
        this.warmupPromise === null &&
        this.status === 'ready'
      ) {
        this.terminateWorkerOnly();
        this.setStatus('idle');
      }
    }, this.idleReleaseMs);
  }

  private setStatus(next: PyodideRuntimeStatus) {
    this.status = next;
    this.statusListeners.forEach((cb) => cb(next));
  }

  public getStatus(): PyodideRuntimeStatus {
    return this.status;
  }

  public getLastError(): string | null {
    return this.lastError;
  }

  public subscribeStatus(cb: (status: PyodideRuntimeStatus) => void) {
    this.clearIdleTimer();
    this.statusListeners.add(cb);
    cb(this.status);
    return () => {
      this.statusListeners.delete(cb);
      this.scheduleIdleReleaseIfUnused();
    };
  }

  private ensureWorker(): WorkerLike {
    this.clearIdleTimer();
    if (!this.worker) {
      this.lastError = null;
      this.setStatus('initializing');
      const w = this.createWorkerFn();
      this.worker = w;

      w.onmessage = (event) => {
        if (this.worker !== w) return;
        const data = event.data;

        if (data.type === 'status') {
          if (data.phase === 'initializing') this.setStatus('initializing');
          else if (data.phase === 'executing') this.setStatus('executing');
          return;
        }

        if (data.type === 'ready') {
          this.lastError = null;
          this.setStatus('ready');
          const req = this.pending.get(Number(data.id));
          if (req) {
            clearTimeout(req.timeoutId);
            this.pending.delete(Number(data.id));
            req.resolve({
              stdout: '',
              stderr: '',
              testsPassed: null,
              testError: null,
              durationMs: 0,
            });
          }
          return;
        }

        if (data.type === 'error') {
          const msg =
            typeof data.error === 'string' && data.error
              ? data.error
              : 'Pyodide runtime initialization failed.';
          this.lastError = msg;
          this.terminateWorkerOnly();
          this.setStatus('error');
          const req = this.pending.get(Number(data.id));
          if (req) {
            clearTimeout(req.timeoutId);
            this.pending.delete(Number(data.id));
            req.reject(new Error(msg));
          }
          return;
        }

        if (data.type === 'result') {
          const initFailed = Boolean(data.initFailed);
          if (initFailed) {
            this.lastError =
              typeof data.stderr === 'string' && data.stderr
                ? data.stderr
                : 'Pyodide initialization failed.';
            this.terminateWorkerOnly();
            this.setStatus('error');
          } else {
            this.lastError = null;
            this.setStatus('ready');
          }
          const req = this.pending.get(Number(data.id));
          if (req) {
            clearTimeout(req.timeoutId);
            this.pending.delete(Number(data.id));
            req.resolve({
              stdout: typeof data.stdout === 'string' ? data.stdout : '',
              stderr: typeof data.stderr === 'string' ? data.stderr : '',
              testsPassed:
                typeof data.testsPassed === 'boolean' || data.testsPassed === null
                  ? data.testsPassed
                  : null,
              testError: typeof data.testError === 'string' ? data.testError : null,
              durationMs: typeof data.durationMs === 'number' ? data.durationMs : 0,
              initFailed,
              ...(Array.isArray(data.workspaceFilesAfter)
                ? {
                    workspaceFilesAfter: data.workspaceFilesAfter as {
                      relativePath: string;
                      content: string;
                    }[],
                  }
                : {}),
            });
          }
          if (!initFailed) {
            this.scheduleIdleReleaseIfUnused();
          }
          return;
        }
      };

      w.onerror = (err) => {
        if (this.worker !== w) return;
        const msg = err.message || 'Web Worker error';
        this.lastError = msg;
        this.terminateWorkerOnly();
        this.setStatus('error');
        for (const [id, req] of this.pending.entries()) {
          clearTimeout(req.timeoutId);
          req.reject(new Error(msg));
          this.pending.delete(id);
        }
      };
    }
    return this.worker;
  }

  public async warmup(timeoutMs = 45000): Promise<void> {
    this.clearIdleTimer();
    if (this.status === 'ready') return;
    if (this.warmupPromise) return this.warmupPromise;
    if (this.status === 'error') {
      this.terminateWorkerOnly();
    }
    const worker = this.ensureWorker();
    const id = ++this.reqCounter;
    const p = new Promise<void>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.pending.delete(id);
        this.lastError =
          'Pyodide runtime initialization timed out. Retry or switch to Local Mode.';
        this.terminateWorkerOnly();
        this.setStatus('error');
        reject(new Error(this.lastError));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: () => resolve(),
        reject,
        timeoutId,
      });
      worker.postMessage({ id, type: 'init' });
    }).finally(() => {
      if (this.warmupPromise === p) {
        this.warmupPromise = null;
      }
      this.scheduleIdleReleaseIfUnused();
    });
    this.warmupPromise = p;
    await p;
  }

  public async run(
    code: string,
    testHarness?: string,
    timeoutMs = 10000,
    options?: {
      workspaceFiles?: { relativePath: string; content: string }[];
    }
  ): Promise<PythonRunResult> {
    this.clearIdleTimer();
    if (this.status === 'error') {
      this.terminateWorkerOnly();
    }
    let worker: WorkerLike;
    try {
      worker = this.ensureWorker();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.lastError = msg;
      this.setStatus('error');
      return {
        stdout: '',
        stderr: msg,
        testsPassed: false,
        testError: msg,
        durationMs: 0,
        initFailed: true,
      };
    }

    if (this.status === 'ready') {
      this.setStatus('executing');
    }

    const id = ++this.reqCounter;
    return new Promise<PythonRunResult>((resolve) => {
      const timeoutId = setTimeout(() => {
        this.pending.delete(id);
        this.terminateWorkerOnly();
        this.setStatus('idle');
        resolve({
          stdout: '',
          stderr: `Execution timed out after ${(timeoutMs / 1000).toFixed(1).replace(/\.0$/, '')}s (possible infinite loop). Worker was terminated and reset.`,
          testsPassed: false,
          testError: 'Execution timeout',
          durationMs: timeoutMs,
          timedOut: true,
        });
      }, timeoutMs);

      this.pending.set(id, {
        resolve,
        reject: (err) => {
          const msg = err instanceof Error ? err.message : String(err);
          resolve({
            stdout: '',
            stderr: msg,
            testsPassed: false,
            testError: msg,
            durationMs: 0,
            initFailed: true,
          });
        },
        timeoutId,
      });

      worker.postMessage({
        id,
        type: 'run',
        code,
        testHarness: testHarness ?? '',
        ...(options?.workspaceFiles ? { workspaceFiles: options.workspaceFiles } : {}),
      });
    });
  }

  private terminateWorkerOnly() {
    this.clearIdleTimer();
    this.warmupPromise = null;
    if (this.worker) {
      const w = this.worker;
      w.onmessage = null;
      w.onerror = null;
      w.terminate();
      this.worker = null;
    }
  }

  public resetWorker() {
    this.terminateWorkerOnly();
    for (const [id, req] of this.pending.entries()) {
      clearTimeout(req.timeoutId);
      req.resolve({
        stdout: '',
        stderr: 'Execution cancelled and Python sandbox reset cleanly.',
        testsPassed: null,
        testError: 'Cancelled',
        durationMs: 0,
        cancelled: true,
      });
      this.pending.delete(id);
    }
    this.lastError = null;
    this.setStatus('idle');
  }
}

export const pyodideRunner = new PyodideRunner();
