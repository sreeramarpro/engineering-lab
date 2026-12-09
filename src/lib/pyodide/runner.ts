export interface PythonRunResult {
  stdout: string;
  stderr: string;
  testsPassed: boolean | null;
  testError: string | null;
  durationMs: number;
  timedOut?: boolean;
}

type PendingRequest = {
  resolve: (value: PythonRunResult) => void;
  reject: (reason?: unknown) => void;
  timeoutId: ReturnType<typeof setTimeout>;
};

class PyodideRunner {
  private worker: Worker | null = null;
  private reqCounter = 0;
  private pending = new Map<number, PendingRequest>();
  private status: 'idle' | 'loading' | 'ready' | 'error' = 'idle';
  private statusListeners = new Set<(status: 'idle' | 'loading' | 'ready' | 'error') => void>();

  private setStatus(next: 'idle' | 'loading' | 'ready' | 'error') {
    this.status = next;
    this.statusListeners.forEach((cb) => cb(next));
  }

  public getStatus() {
    return this.status;
  }

  public subscribeStatus(cb: (status: 'idle' | 'loading' | 'ready' | 'error') => void) {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  private ensureWorker(): Worker {
    if (typeof window === 'undefined') {
      throw new Error('Pyodide can only run in a browser environment.');
    }
    if (!this.worker) {
      this.setStatus('loading');
      this.worker = new Worker('/workers/pyodide-worker.js');
      this.worker.onmessage = (event) => {
        const data = event.data;
        if (data.type === 'ready') {
          this.setStatus('ready');
          const req = this.pending.get(data.id);
          if (req) {
            clearTimeout(req.timeoutId);
            this.pending.delete(data.id);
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
          this.setStatus('error');
          const req = this.pending.get(data.id);
          if (req) {
            clearTimeout(req.timeoutId);
            this.pending.delete(data.id);
            req.reject(new Error(data.error || 'Pyodide initialization failed'));
          }
          return;
        }
        if (data.type === 'result') {
          this.setStatus('ready');
          const req = this.pending.get(data.id);
          if (req) {
            clearTimeout(req.timeoutId);
            this.pending.delete(data.id);
            req.resolve({
              stdout: data.stdout ?? '',
              stderr: data.stderr ?? '',
              testsPassed: data.testsPassed ?? null,
              testError: data.testError ?? null,
              durationMs: data.durationMs ?? 0,
            });
          }
        }
      };
      this.worker.onerror = (err) => {
        this.setStatus('error');
        for (const [id, req] of this.pending.entries()) {
          clearTimeout(req.timeoutId);
          req.reject(new Error(err.message || 'Web Worker error'));
          this.pending.delete(id);
        }
      };
    }
    return this.worker;
  }

  public async warmup(): Promise<void> {
    if (this.status === 'ready') return;
    const worker = this.ensureWorker();
    const id = ++this.reqCounter;
    await new Promise<PythonRunResult>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('Pyodide runtime initialization timed out. Check network connection or use Local Mode.'));
      }, 45000);
      this.pending.set(id, { resolve, reject, timeoutId });
      worker.postMessage({ id, type: 'init' });
    });
  }

  public async run(code: string, testHarness?: string, timeoutMs = 10000): Promise<PythonRunResult> {
    const worker = this.ensureWorker();
    const id = ++this.reqCounter;
    return new Promise<PythonRunResult>((resolve) => {
      const timeoutId = setTimeout(() => {
        this.pending.delete(id);
        this.resetWorker();
        resolve({
          stdout: '',
          stderr: `Execution timed out after ${timeoutMs / 1000}s (possible infinite loop). Worker was terminated and reset.`,
          testsPassed: false,
          testError: 'Execution timeout',
          durationMs: timeoutMs,
          timedOut: true,
        });
      }, timeoutMs);

      this.pending.set(id, { resolve, reject: (err) => resolve({
        stdout: '',
        stderr: err instanceof Error ? err.message : String(err),
        testsPassed: false,
        testError: String(err),
        durationMs: 0,
      }), timeoutId });

      worker.postMessage({
        id,
        type: 'run',
        code,
        testHarness: testHarness ?? '',
      });
    });
  }

  public resetWorker() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const [id, req] of this.pending.entries()) {
      clearTimeout(req.timeoutId);
      req.resolve({
        stdout: '',
        stderr: 'Execution aborted by reset.',
        testsPassed: false,
        testError: 'Reset',
        durationMs: 0,
      });
      this.pending.delete(id);
    }
    this.setStatus('idle');
  }
}

export const pyodideRunner = new PyodideRunner();
