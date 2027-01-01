import { SQL_WORKER_URL } from '@/lib/sql/runtimeCache';

export type SqlRuntimeStatus =
  | 'UNINITIALIZED'
  | 'INITIALIZING'
  | 'READY'
  | 'EXECUTING'
  | 'TERMINATING'
  | 'ERROR';

export interface SqlFieldMeta {
  name: string;
  dataTypeID?: number;
}

export interface SqlQueryResult {
  fields: SqlFieldMeta[];
  rows: Record<string, unknown>[];
  totalRows: number;
  truncated: boolean;
  affectedRows: number | null;
  durationMs: number;
}

export interface SqlSchemaSnapshot {
  tables: { table_schema: string; table_name: string; table_type: string }[];
  columns: {
    table_schema: string;
    table_name: string;
    column_name: string;
    data_type: string;
    is_nullable: string;
    column_default: string | null;
  }[];
  constraints: {
    table_schema: string;
    table_name: string;
    constraint_type: 'PRIMARY KEY' | 'FOREIGN KEY' | 'UNIQUE';
    column_name: string;
    foreign_table_name: string | null;
    foreign_column_name: string | null;
  }[];
  indexes: {
    schemaname: string;
    tablename: string;
    indexname: string;
    indexdef: string;
  }[];
}

export interface SqlWorkerLike {
  postMessage: (msg: unknown) => void;
  terminate: () => void;
  onmessage: ((event: { data: Record<string, unknown> }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}

type PendingSqlRequest = {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  timeoutId: ReturnType<typeof setTimeout>;
  generation: number;
};

export const MIN_SQL_TIMEOUT_MS = 500;
export const DEFAULT_SQL_TIMEOUT_MS = 8_000;
export const MAX_SQL_TIMEOUT_MS = 30_000;
export const DEFAULT_SQL_IDLE_RELEASE_MS = 60_000;

export type SqlExecutionProfile = 'interactive' | 'assessment' | 'heavy-dataset';

export interface SqlExecutionPolicy {
  profile?: SqlExecutionProfile;
  timeoutMs?: number;
}

export function resolveSqlTimeoutMs(policy?: SqlExecutionPolicy): number {
  const defaultByProfile =
    policy?.profile === 'heavy-dataset' ? 15_000 : DEFAULT_SQL_TIMEOUT_MS;
  const raw = typeof policy?.timeoutMs === 'number' && Number.isFinite(policy.timeoutMs)
    ? policy.timeoutMs
    : defaultByProfile;
  return Math.min(MAX_SQL_TIMEOUT_MS, Math.max(MIN_SQL_TIMEOUT_MS, Math.round(raw)));
}

export class SqlRunner {
  private worker: SqlWorkerLike | null = null;
  private workerGeneration = 0;
  private reqCounter = 0;
  private pending = new Map<number, PendingSqlRequest>();
  private status: SqlRuntimeStatus = 'UNINITIALIZED';
  private lastError: string | null = null;
  private currentDataDir: string | null = null;
  private initPromise: Promise<void> | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private idleReleaseMs: number;
  private statusListeners = new Set<(status: SqlRuntimeStatus) => void>();
  private createWorkerFn: () => SqlWorkerLike;

  constructor(
    createWorkerFn?: () => SqlWorkerLike,
    options?: { idleReleaseMs?: number }
  ) {
    this.idleReleaseMs = options?.idleReleaseMs ?? DEFAULT_SQL_IDLE_RELEASE_MS;
    this.createWorkerFn =
      createWorkerFn ??
      (() => {
        if (typeof window === 'undefined' || typeof Worker === 'undefined') {
          throw new Error('SQL Web Worker runtime requires a browser environment.');
        }
        return new Worker(SQL_WORKER_URL, { type: 'module' }) as unknown as SqlWorkerLike;
      });
  }

  getStatus(): SqlRuntimeStatus {
    return this.status;
  }

  getLastError(): string | null {
    return this.lastError;
  }

  getCurrentDataDir(): string | null {
    return this.currentDataDir;
  }

  subscribeStatus(listener: (status: SqlRuntimeStatus) => void): () => void {
    this.statusListeners.add(listener);
    this.clearIdleTimer();
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
      this.scheduleIdleReleaseIfUnused();
    };
  }

  private setStatus(next: SqlRuntimeStatus) {
    this.status = next;
    this.statusListeners.forEach((cb) => cb(next));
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
      this.initPromise !== null ||
      this.status !== 'READY'
    ) {
      return;
    }
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (
        this.worker &&
        this.statusListeners.size === 0 &&
        this.pending.size === 0 &&
        this.initPromise === null &&
        this.status === 'READY'
      ) {
        this.terminate('Idle worker released');
      }
    }, this.idleReleaseMs);
  }

  private ensureWorker(): { worker: SqlWorkerLike; generation: number } {
    if (!this.worker) {
      this.workerGeneration += 1;
      const gen = this.workerGeneration;
      const w = this.createWorkerFn();
      w.onmessage = (event) => {
        const msg = event.data ?? {};
        // Ignore stale responses from any previously terminated worker generation
        if (typeof msg.generation === 'number' && msg.generation !== this.workerGeneration) {
          return;
        }
        const reqId = typeof msg.id === 'number' ? msg.id : -1;
        const req = this.pending.get(reqId);
        if (!req || req.generation !== this.workerGeneration) {
          return;
        }
        clearTimeout(req.timeoutId);
        this.pending.delete(reqId);
        if (msg.ok) {
          req.resolve(msg.data);
        } else {
          const errMsg =
            (msg.error as { message?: string } | undefined)?.message ??
            'SQL execution failed.';
          req.reject(new Error(errMsg));
        }
      };
      w.onerror = (event) => {
        if (gen !== this.workerGeneration) return;
        const errMsg = event?.message || 'SQL Web Worker crashed unexpectedly.';
        this.lastError = errMsg;
        this.rejectAllPending(new Error(errMsg));
        this.setStatus('ERROR');
      };
      this.worker = w;
    }
    return { worker: this.worker, generation: this.workerGeneration };
  }

  private rejectAllPending(err: Error) {
    for (const [, req] of this.pending) {
      clearTimeout(req.timeoutId);
      req.reject(err);
    }
    this.pending.clear();
  }

  private sendRequest<T>(
    type: 'INIT' | 'EXEC' | 'QUERY' | 'SCHEMA' | 'RESET' | 'DISPOSE',
    payload: Record<string, unknown>,
    timeoutMs: number = DEFAULT_SQL_TIMEOUT_MS
  ): Promise<T> {
    this.clearIdleTimer();
    const { worker, generation } = this.ensureWorker();
    const id = ++this.reqCounter;

    return new Promise<T>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        this.terminate(`SQL query timed out after ${timeoutMs}ms (worker terminated).`);
        reject(new Error(`SQL query timed out after ${timeoutMs}ms and the worker was safely terminated.`));
      }, timeoutMs);

      this.pending.set(id, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timeoutId,
        generation,
      });

      worker.postMessage({ id, generation, type, payload });
    });
  }

  async init(options?: { dataDir?: string; seedSql?: string; forceReopen?: boolean; timeoutMs?: number }): Promise<void> {
    const targetDir = options?.dataDir ?? 'memory://';
    if (
      this.status === 'READY' &&
      this.worker &&
      this.currentDataDir === targetDir &&
      !options?.forceReopen &&
      !options?.seedSql
    ) {
      return;
    }
    if (this.initPromise && this.currentDataDir === targetDir && !options?.forceReopen) {
      return this.initPromise;
    }

    this.currentDataDir = targetDir;
    this.lastError = null;
    this.setStatus('INITIALIZING');

    const runInit = async () => {
      try {
        await this.sendRequest(
          'INIT',
          {
            dataDir: targetDir,
            seedSql: options?.seedSql,
            forceReopen: options?.forceReopen,
          },
          options?.timeoutMs ?? 20_000
        );
        this.setStatus('READY');
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.lastError = msg;
        this.setStatus('ERROR');
        throw err;
      } finally {
        this.initPromise = null;
        this.scheduleIdleReleaseIfUnused();
      }
    };

    this.initPromise = runInit();
    return this.initPromise;
  }

  async exec(sql: string, timeoutMs: number = DEFAULT_SQL_TIMEOUT_MS): Promise<{ durationMs: number }> {
    if (this.status === 'UNINITIALIZED' || this.status === 'ERROR') {
      await this.init({ dataDir: this.currentDataDir ?? 'memory://' });
    }
    this.setStatus('EXECUTING');
    try {
      const res = await this.sendRequest<{ durationMs: number }>('EXEC', { sql }, timeoutMs);
      this.setStatus('READY');
      return res;
    } catch (err) {
      if (this.worker) {
        this.setStatus('READY');
      }
      throw err;
    } finally {
      this.scheduleIdleReleaseIfUnused();
    }
  }

  async query(
    sql: string,
    options?: { readOnly?: boolean; maxRows?: number; timeoutMs?: number }
  ): Promise<SqlQueryResult> {
    if (this.status === 'UNINITIALIZED' || this.status === 'ERROR') {
      await this.init({ dataDir: this.currentDataDir ?? 'memory://' });
    }
    this.setStatus('EXECUTING');
    try {
      const res = await this.sendRequest<SqlQueryResult>(
        'QUERY',
        {
          sql,
          readOnly: options?.readOnly ?? false,
          maxRows: options?.maxRows,
        },
        options?.timeoutMs ?? DEFAULT_SQL_TIMEOUT_MS
      );
      this.setStatus('READY');
      return res;
    } catch (err) {
      if (this.worker) {
        // SQL errors do NOT crash or break the worker; return to READY.
        this.setStatus('READY');
      }
      throw err;
    } finally {
      this.scheduleIdleReleaseIfUnused();
    }
  }

  async getSchema(): Promise<SqlSchemaSnapshot> {
    if (this.status === 'UNINITIALIZED' || this.status === 'ERROR') {
      await this.init({ dataDir: this.currentDataDir ?? 'memory://' });
    }
    this.setStatus('EXECUTING');
    try {
      const res = await this.sendRequest<SqlSchemaSnapshot>('SCHEMA', {}, DEFAULT_SQL_TIMEOUT_MS);
      this.setStatus('READY');
      return res;
    } catch (err) {
      if (this.worker) this.setStatus('READY');
      throw err;
    } finally {
      this.scheduleIdleReleaseIfUnused();
    }
  }

  async reset(seedSql?: string): Promise<void> {
    if (!this.worker) {
      await this.init({ dataDir: this.currentDataDir ?? 'memory://', seedSql, forceReopen: true });
      return;
    }
    this.setStatus('EXECUTING');
    try {
      await this.sendRequest('RESET', { seedSql }, 15_000);
      this.setStatus('READY');
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : String(err);
      this.setStatus('ERROR');
      throw err;
    } finally {
      this.scheduleIdleReleaseIfUnused();
    }
  }

  terminate(reason: string = 'SQL execution cancelled by user.'): void {
    this.clearIdleTimer();
    this.initPromise = null;
    if (!this.worker) {
      this.setStatus('UNINITIALIZED');
      return;
    }
    this.setStatus('TERMINATING');
    const w = this.worker;
    this.worker = null;
    this.workerGeneration += 1;
    try {
      w.terminate();
    } catch {
      // ignore terminate error
    }
    this.rejectAllPending(new Error(reason));
    this.lastError = reason;
    this.setStatus('UNINITIALIZED');
  }

  async dispose(): Promise<void> {
    this.clearIdleTimer();
    if (!this.worker) {
      this.setStatus('UNINITIALIZED');
      return;
    }
    try {
      await this.sendRequest('DISPOSE', {}, 2_000);
    } catch {
      // fallback to terminate
    }
    this.terminate('SQL runtime disposed.');
  }
}

export const sharedSqlRunner = new SqlRunner();
