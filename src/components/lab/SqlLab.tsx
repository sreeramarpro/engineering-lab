'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { PostgreSQL, sql as sqlLang } from '@codemirror/lang-sql';
import { EditorView } from '@codemirror/view';
import {
  AlertTriangle,
  Database,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import {
  resolveSqlTimeoutMs,
  sharedSqlRunner,
  SqlQueryResult,
  SqlRuntimeStatus,
  SqlSchemaSnapshot,
} from '@/lib/sql/sqlRunner';
import {
  buildCombinedSeedSql,
  getRegisteredSqlDataset,
  SqlDatasetDefinition,
  validateLoadedDataset,
} from '@/lib/sql/datasets';
import {
  buildSqlDataDir,
  buildSqlDraftId,
  buildSqlExecutionTargetKey,
  createSqlSandboxCoordinator,
  SqlEnvironmentMode,
  SqlSandboxConflict,
} from '@/lib/sql/sandboxCoordinator';
import { SqlResultsGrid } from '@/components/lab/SqlResultsGrid';
import { SqlSchemaBrowser } from '@/components/lab/SqlSchemaBrowser';
import { useOptionalWorkspace } from '@/context/WorkspaceContext';

const sqlThemeEditor = EditorView.theme(
  {
    '&.cm-editor': {
      color: 'var(--code-text)',
      backgroundColor: 'var(--bg-code)',
    },
    '&.cm-editor .cm-content': {
      caretColor: 'var(--accent)',
    },
    '&.cm-editor .cm-gutters': {
      color: 'var(--code-muted)',
      backgroundColor: 'var(--bg-code)',
      borderRight: '1px solid var(--border-subtle)',
    },
    '&.cm-editor .cm-activeLine': {
      backgroundColor: 'var(--bg-hover)',
    },
  },
  { dark: true }
);

export interface SqlLabProps {
  title?: string;
  instructions?: string;
  starterSql: string;
  value?: string;
  onChange?: (sql: string) => void;
  scopeKey: string;
  mode?: SqlEnvironmentMode;
  datasetId?: string;
  dataset?: SqlDatasetDefinition;
  seedSql?: string;
  timeoutMs?: number;
  readOnly?: boolean;
  onRunComplete?: (result: SqlQueryResult | null, error: string | null, sql: string) => void;
  hideSchemaBrowser?: boolean;
}

const STATUS_LABELS: Record<SqlRuntimeStatus, string> = {
  UNINITIALIZED: 'SQL idle',
  INITIALIZING: 'Starting PostgreSQL WASM…',
  READY: 'PostgreSQL ready',
  EXECUTING: 'Running SQL…',
  TERMINATING: 'Stopping worker…',
  ERROR: 'Runtime error',
};

export function SqlLab({
  title = 'SQL Laboratory',
  instructions,
  starterSql,
  value,
  onChange,
  scopeKey,
  mode = 'exercise',
  datasetId,
  dataset,
  seedSql,
  timeoutMs,
  readOnly = false,
  onRunComplete,
  hideSchemaBrowser = false,
}: SqlLabProps) {
  const workspace = useOptionalWorkspace();
  const activeDataset = dataset ?? (datasetId ? getRegisteredSqlDataset(datasetId) : undefined);
  const combinedSeedSql = [
    activeDataset ? buildCombinedSeedSql(activeDataset) : '',
    seedSql?.trim() ?? '',
  ]
    .filter(Boolean)
    .join('\n\n');
  const effectiveTimeoutMs = resolveSqlTimeoutMs({ profile: 'interactive', timeoutMs });
  const draftId = buildSqlDraftId(scopeKey);
  const targetKey = buildSqlExecutionTargetKey(scopeKey);
  const dataDir = buildSqlDataDir(mode, scopeKey);
  const initializedKeyRef = useRef<string | null>(null);

  const [internalSql, setInternalSql] = useState(starterSql);
  const currentSql = value !== undefined ? value : internalSql;

  const [status, setStatus] = useState<SqlRuntimeStatus>(() => sharedSqlRunner.getStatus());
  const [result, setResult] = useState<SqlQueryResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [schema, setSchema] = useState<SqlSchemaSnapshot | null>(null);
  const [sandboxConflict, setSandboxConflict] = useState<SqlSandboxConflict | null>(null);
  const coordinatorRef = useRef<ReturnType<typeof createSqlSandboxCoordinator> | null>(null);

  useEffect(() => {
    const unsub = sharedSqlRunner.subscribeStatus(setStatus);
    return unsub;
  }, []);

  useEffect(() => {
    if (mode !== 'sandbox') return;
    const coord = createSqlSandboxCoordinator(scopeKey, (c) => setSandboxConflict(c));
    coordinatorRef.current = coord;
    return () => {
      coord.dispose();
      coordinatorRef.current = null;
    };
  }, [mode, scopeKey]);

  const ensureInitialized = useCallback(async () => {
    const initSignature = `${dataDir}::${combinedSeedSql}`;
    const alreadyReadyForTarget =
      sharedSqlRunner.getStatus() === 'READY' &&
      sharedSqlRunner.getCurrentDataDir() === dataDir &&
      initializedKeyRef.current === initSignature;
    if (alreadyReadyForTarget) {
      return;
    }

    if (mode === 'sandbox') {
      // Open persistent idb:// without clobbering learner tables; seed only if empty.
      await sharedSqlRunner.init({ dataDir, forceReopen: true });
      const snap = await sharedSqlRunner.getSchema();
      if (snap.tables.length === 0 && combinedSeedSql) {
        await sharedSqlRunner.exec(combinedSeedSql, 15_000);
      }
      initializedKeyRef.current = initSignature;
      return;
    }

    await sharedSqlRunner.init({
      dataDir,
      seedSql: combinedSeedSql || undefined,
      forceReopen: true,
    });
    if (activeDataset && !seedSql?.trim()) {
      const check = await validateLoadedDataset(sharedSqlRunner, activeDataset);
      if (!check.ok) {
        throw new Error(check.error ?? `Failed to load dataset "${activeDataset.id}".`);
      }
    }
    initializedKeyRef.current = initSignature;
  }, [activeDataset, combinedSeedSql, dataDir, mode, seedSql]);

  const refreshSchema = useCallback(async () => {
    try {
      const snap = await sharedSqlRunner.getSchema();
      setSchema(snap);
    } catch {
      // ignore schema refresh errors if runtime errored
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (sharedSqlRunner.getStatus() === 'READY' && sharedSqlRunner.getCurrentDataDir() === dataDir) {
      sharedSqlRunner
        .getSchema()
        .then((snap) => {
          if (!cancelled) setSchema(snap);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [dataDir]);

  const handleSqlChange = (next: string) => {
    if (value === undefined) {
      setInternalSql(next);
    }
    onChange?.(next);
    workspace?.saveDraft({
      draftId,
      scope: 'exercise',
      content: next,
    });
  };

  const handleRunSql = useCallback(
    async (sqlOverride?: string) => {
      const sqlToRun = (sqlOverride ?? currentSql).trim();
      if (!sqlToRun) return;
      setErrorMsg(null);
      try {
        const runExec = async () => {
          await ensureInitialized();
          return sharedSqlRunner.query(sqlToRun, { readOnly, timeoutMs: effectiveTimeoutMs });
        };
        const res =
          mode === 'sandbox' && coordinatorRef.current
            ? await coordinatorRef.current.withLock(runExec)
            : await runExec();
        setResult(res);
        if (mode === 'sandbox' && !readOnly) {
          coordinatorRef.current?.notifyMutated();
        }
        await refreshSchema();
        workspace?.recordExecution({
          targetKey,
          runtime: 'pglite',
          stdout: `${res.totalRows} row(s) returned in ${res.durationMs}ms`,
          stderr: '',
          durationMs: res.durationMs,
          testsPassed: null,
          testError: null,
        });
        onRunComplete?.(res, null, sqlToRun);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setErrorMsg(msg);
        workspace?.recordExecution({
          targetKey,
          runtime: 'pglite',
          stdout: '',
          stderr: msg,
          durationMs: 0,
          testsPassed: false,
          testError: msg,
        });
        onRunComplete?.(null, msg, sqlToRun);
      }
    },
    [currentSql, effectiveTimeoutMs, ensureInitialized, mode, onRunComplete, readOnly, refreshSchema, targetKey, workspace]
  );

  const handleStop = () => {
    initializedKeyRef.current = null;
    sharedSqlRunner.terminate('SQL execution stopped by user.');
    setErrorMsg('Execution stopped. Click Run SQL to reinitialize PostgreSQL.');
  };

  const handleReset = async () => {
    setErrorMsg(null);
    setResult(null);
    setSandboxConflict(null);
    try {
      const initSignature = `${dataDir}::${combinedSeedSql}`;
      const runReset = async () => {
        if (sharedSqlRunner.getCurrentDataDir() !== dataDir || sharedSqlRunner.getStatus() === 'UNINITIALIZED') {
          await sharedSqlRunner.init({ dataDir, forceReopen: true });
        }
        await sharedSqlRunner.reset(combinedSeedSql || undefined);
        if (activeDataset && !seedSql?.trim()) {
          const check = await validateLoadedDataset(sharedSqlRunner, activeDataset);
          if (!check.ok) {
            throw new Error(check.error ?? `Dataset "${activeDataset.id}" reset verification failed.`);
          }
        }
        initializedKeyRef.current = initSignature;
      };
      if (mode === 'sandbox' && coordinatorRef.current) {
        await coordinatorRef.current.withLock(runReset);
        coordinatorRef.current.notifyReset();
      } else {
        await runReset();
      }
      await refreshSchema();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePreviewTable = (tableName: string) => {
    if (!/^[a-zA-Z0-9_.]+$/.test(tableName)) return;
    void handleRunSql(`SELECT * FROM ${tableName} LIMIT 10;`);
  };

  const isBusy = status === 'INITIALIZING' || status === 'EXECUTING' || status === 'TERMINATING';

  return (
    <div
      className="space-y-4 rounded-lg border p-4"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
      }}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault();
          if (!isBusy) void handleRunSql();
        }
      }}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-semibold">{title}</h3>
            <span
              className="rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              {mode === 'sandbox' ? 'idb:// sandbox' : 'memory:// exercise'}
            </span>
          </div>
          {instructions && (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {instructions}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            {STATUS_LABELS[status]}
          </span>
          {isBusy ? (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-semibold"
              style={{
                borderColor: 'var(--status-error)',
                backgroundColor: 'var(--status-error-bg)',
                color: 'var(--status-error)',
              }}
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleRunSql()}
              className="inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Run SQL (Ctrl+Enter)
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleReset()}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            title="Reset database state and reload initial dataset"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset DB
          </button>
        </div>
      </div>

      {sandboxConflict && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
          style={{
            borderColor: 'var(--status-warning)',
            backgroundColor: 'var(--status-warning-bg)',
            color: 'var(--status-warning)',
          }}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{sandboxConflict.message}</span>
        </div>
      )}

      <div className={hideSchemaBrowser ? 'space-y-3' : 'grid gap-4 lg:grid-cols-[1fr_280px]'}>
        <div className="min-w-0 space-y-3">
          {/* SQL Editor */}
          <div
            className="overflow-hidden rounded-md border"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <CodeMirror
              value={currentSql}
              height="190px"
              extensions={[sqlLang({ dialect: PostgreSQL }), sqlThemeEditor]}
              onChange={handleSqlChange}
              basicSetup={{
                lineNumbers: true,
                highlightActiveLine: true,
                bracketMatching: true,
                indentOnInput: true,
              }}
            />
          </div>

          {/* Error Panel */}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-md border px-3.5 py-2.5 font-mono text-xs"
              style={{
                borderColor: 'var(--status-error)',
                backgroundColor: 'var(--status-error-bg)',
                color: 'var(--status-error)',
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Results Grid */}
          <SqlResultsGrid result={result} caption={`${title} results`} />
        </div>

        {!hideSchemaBrowser && (
          <div className="min-w-0">
            <SqlSchemaBrowser
              schema={schema}
              onPreviewTable={handlePreviewTable}
              disabled={isBusy}
            />
          </div>
        )}
      </div>
    </div>
  );
}
