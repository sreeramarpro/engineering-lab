export type SqlEnvironmentMode = 'exercise' | 'sandbox';

export interface SqlSandboxConflict {
  sandboxId: string;
  message: string;
  detectedAt: string;
}

const SQL_SYNC_CHANNEL = 'engineering-lab-sql-sync';

export function buildSqlDataDir(mode: SqlEnvironmentMode, scopeKey: string): string {
  if (mode === 'exercise') {
    return 'memory://';
  }
  const safeKey = scopeKey.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `idb://englab-sql-${safeKey}`;
}

export function buildSqlDraftId(scopeKey: string): string {
  return `sql-draft:${scopeKey}`;
}

export function buildSqlExecutionTargetKey(scopeKey: string): string {
  return `sql:${scopeKey}`;
}

/**
 * Coordinates persistent `idb://` SQL sandboxes across browser tabs so concurrent
 * mutations in another tab are surfaced explicitly instead of silently overwriting state.
 */
export function createSqlSandboxCoordinator(
  sandboxId: string,
  onExternalUpdate: (conflict: SqlSandboxConflict) => void
): {
  notifyMutated: () => void;
  notifyReset: () => void;
  withLock: <T>(fn: () => Promise<T>) => Promise<T>;
  dispose: () => void;
} {
  const senderId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `tab-${Math.random().toString(36).slice(2)}`;

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(SQL_SYNC_CHANNEL);
    channel.onmessage = (event) => {
      const msg = event.data as
        | { kind?: string; senderId?: string; sandboxId?: string; timestamp?: string }
        | undefined;
      if (!msg || msg.senderId === senderId || msg.sandboxId !== sandboxId) return;
      if (msg.kind === 'sql-sandbox-mutated' || msg.kind === 'sql-sandbox-reset') {
        onExternalUpdate({
          sandboxId,
          message:
            msg.kind === 'sql-sandbox-reset'
              ? 'Another browser tab reset this SQL sandbox database. Reload schema or reset before running more writes.'
              : 'Another browser tab modified this persistent SQL sandbox database. Reload schema or reset to avoid conflicting state.',
          detectedAt: msg.timestamp ?? new Date().toISOString(),
        });
      }
    };
  }

  const withLock = async <T>(fn: () => Promise<T>): Promise<T> => {
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
    if (locks && typeof locks.request === 'function') {
      return locks.request(`englab-sql-lock-${sandboxId}`, async () => fn());
    }
    return fn();
  };

  return {
    notifyMutated: () => {
      channel?.postMessage({
        kind: 'sql-sandbox-mutated',
        senderId,
        sandboxId,
        timestamp: new Date().toISOString(),
      });
    },
    notifyReset: () => {
      channel?.postMessage({
        kind: 'sql-sandbox-reset',
        senderId,
        sandboxId,
        timestamp: new Date().toISOString(),
      });
    },
    withLock,
    dispose: () => {
      channel?.close();
      channel = null;
    },
  };
}
