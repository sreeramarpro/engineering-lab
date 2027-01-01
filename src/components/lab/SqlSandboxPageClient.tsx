'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Database, HardDriveDownload, RefreshCw, ShieldAlert } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { SqlLab } from '@/components/lab/SqlLab';
import { COMMERCE_ORDERS_DATASET } from '@/lib/sql/datasets';
import {
  getSqlCacheStatus,
  PGLITE_VERSION,
  prewarmSqlRuntimeCache,
} from '@/lib/sql/runtimeCache';
import { SqlEnvironmentMode } from '@/lib/sql/sandboxCoordinator';
import { sharedSqlRunner } from '@/lib/sql/sqlRunner';

const WORKLOAD_PRESETS: { id: string; label: string; sql: string }[] = [
  {
    id: 'foundations',
    label: '1. Foundations',
    sql: `SELECT customer_id, full_name, tier, region
FROM customers
WHERE tier IN ('pro', 'enterprise')
ORDER BY customer_id ASC
LIMIT 10;`,
  },
  {
    id: 'relational',
    label: '2. Joins & GROUP BY',
    sql: `SELECT
  c.customer_id,
  c.full_name,
  COUNT(o.order_id)::int AS order_count,
  COALESCE(SUM(oi.quantity * p.unit_price), 0)::numeric(10, 2) AS gross_spend
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'paid'
LEFT JOIN order_items oi ON oi.order_id = o.order_id
LEFT JOIN products p ON p.sku = oi.sku
GROUP BY c.customer_id, c.full_name
ORDER BY gross_spend DESC, c.customer_id ASC;`,
  },
  {
    id: 'advanced',
    label: '3. CTEs & Windows',
    sql: `WITH paid_totals AS (
  SELECT
    o.order_id,
    o.customer_id,
    o.ordered_at,
    SUM(oi.quantity * p.unit_price * (1 - COALESCE(o.discount_pct, 0) / 100.0))::numeric(10, 2) AS net_amount
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  JOIN products p ON p.sku = oi.sku
  WHERE o.status = 'paid'
  GROUP BY o.order_id, o.customer_id, o.ordered_at
)
SELECT
  order_id,
  customer_id,
  net_amount,
  SUM(net_amount) OVER (PARTITION BY customer_id ORDER BY ordered_at)::numeric(10, 2) AS running_customer_total,
  RANK() OVER (ORDER BY net_amount DESC)::int AS order_rank
FROM paid_totals
ORDER BY order_rank, order_id;`,
  },
  {
    id: 'ddl-dml',
    label: '4. DDL / DML',
    sql: `CREATE TABLE IF NOT EXISTS learner_notes (
  note_id INT PRIMARY KEY,
  topic TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO learner_notes (note_id, topic)
VALUES (1, 'PostgreSQL transactional DDL')
ON CONFLICT (note_id) DO NOTHING;
SELECT note_id, topic FROM learner_notes ORDER BY note_id;`,
  },
  {
    id: 'explain',
    label: '5. EXPLAIN',
    sql: `EXPLAIN
SELECT o.order_id, c.full_name
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE o.status = 'paid';`,
  },
];

export function SqlSandboxPageClient() {
  const [mode, setMode] = useState<SqlEnvironmentMode>('exercise');
  const [sqlText, setSqlText] = useState(WORKLOAD_PRESETS[0].sql);
  const [cacheStatus, setCacheStatus] = useState<Awaited<ReturnType<typeof getSqlCacheStatus>> | null>(null);
  const [prewarming, setPrewarming] = useState(false);
  const [datasetActionMsg, setDatasetActionMsg] = useState<string | null>(null);
  const [labKey, setLabKey] = useState(0);

  const refreshCacheStatus = useCallback(async () => {
    const st = await getSqlCacheStatus();
    setCacheStatus(st);
  }, []);

  useEffect(() => {
    let cancelled = false;
    getSqlCacheStatus()
      .then((st) => {
        if (!cancelled) setCacheStatus(st);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handlePrewarm = async () => {
    setPrewarming(true);
    try {
      await prewarmSqlRuntimeCache();
      await refreshCacheStatus();
    } finally {
      setPrewarming(false);
    }
  };

  const handleLoadDataset = async () => {
    setDatasetActionMsg('Initializing PostgreSQL WASM and loading Commerce Orders dataset…');
    try {
      const dataDir = mode === 'sandbox' ? 'idb://englab-sql-dev-sql-sandbox' : 'memory://';
      await sharedSqlRunner.init({
        dataDir,
        seedSql:
          mode === 'exercise'
            ? `${COMMERCE_ORDERS_DATASET.schemaSql}\n${COMMERCE_ORDERS_DATASET.seedSql}`
            : undefined,
        forceReopen: true,
      });
      if (mode === 'sandbox') {
        const snap = await sharedSqlRunner.getSchema();
        if (snap.tables.length === 0) {
          await sharedSqlRunner.exec(
            `${COMMERCE_ORDERS_DATASET.schemaSql}\n${COMMERCE_ORDERS_DATASET.seedSql}`,
            15_000
          );
        }
      }
      setLabKey((k) => k + 1);
      setDatasetActionMsg('Commerce Orders dataset ready. Run a query or inspect the schema panel.');
      await refreshCacheStatus();
    } catch (err) {
      setDatasetActionMsg(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <AppShell currentCourseLabel="SQL SANDBOX (DEV)">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Development Sandbox Notice */}
        <section
          className="rounded-lg border p-4"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--status-warning)',
                    backgroundColor: 'var(--status-warning-bg)',
                    color: 'var(--status-warning)',
                  }}
                >
                  Development Sandbox · Pack 02 Pre-Release
                </span>
                <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                  PGlite v{PGLITE_VERSION} · PostgreSQL WASM
                </span>
              </div>
              <h1 className="text-xl font-semibold tracking-tight">
                Shared SQL Learning Environment
              </h1>
              <p className="max-w-3xl text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                This route validates the shared browser-based PostgreSQL workspace for Pack 02
                (SQL &amp; Database Engineering). Pack 02 Books remain in draft / pending human
                review and are not yet published.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleLoadDataset()}
                className="inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)]"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                Load Commerce Orders Dataset
              </button>
              <button
                type="button"
                onClick={() => void handlePrewarm()}
                disabled={prewarming}
                className="inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {prewarming ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <HardDriveDownload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {cacheStatus?.status === 'cached'
                  ? `Offline Cache Ready (${cacheStatus.cachedCount}/${cacheStatus.totalCount})`
                  : `Pre-cache Offline Runtime (${cacheStatus?.cachedCount ?? 0}/${cacheStatus?.totalCount ?? 14})`}
              </button>
            </div>
          </div>

          {datasetActionMsg && (
            <div
              className="mt-3 flex items-center gap-2 rounded border px-3 py-2 font-mono text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{datasetActionMsg}</span>
            </div>
          )}

          {/* Persistence Mode Selector & Sample Workloads */}
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                Storage Mode:
              </span>
              <button
                type="button"
                onClick={() => setMode('exercise')}
                aria-pressed={mode === 'exercise'}
                className="rounded border px-2.5 py-1 font-mono text-xs transition-colors"
                style={{
                  borderColor: mode === 'exercise' ? 'var(--border-strong)' : 'var(--border-subtle)',
                  backgroundColor: mode === 'exercise' ? 'var(--bg-elevated)' : 'transparent',
                  color: mode === 'exercise' ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                Exercise (memory://)
              </button>
              <button
                type="button"
                onClick={() => setMode('sandbox')}
                aria-pressed={mode === 'sandbox'}
                className="rounded border px-2.5 py-1 font-mono text-xs transition-colors"
                style={{
                  borderColor: mode === 'sandbox' ? 'var(--border-strong)' : 'var(--border-subtle)',
                  backgroundColor: mode === 'sandbox' ? 'var(--bg-elevated)' : 'transparent',
                  color: mode === 'sandbox' ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                Persistent Sandbox (idb://)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                Presets:
              </span>
              {WORKLOAD_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSqlText(preset.sql)}
                  className="rounded border px-2 py-1 font-mono text-[11px] transition-colors hover:bg-[var(--bg-elevated)]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {mode === 'sandbox' && (
          <div
            className="flex items-start gap-2 rounded-md border px-3.5 py-2.5 text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Persistent Sandbox stores tables and rows in browser IndexedDB (
              <code>idb://englab-sql-dev-sql-sandbox</code>). Changes survive page reloads until
              you click <strong>Reset DB</strong>. Multi-tab writes are serialized with Web Locks
              and broadcast across open tabs.
            </span>
          </div>
        )}

        <SqlLab
          key={`${mode}-${labKey}`}
          title="Commerce Orders & Fulfillment — PostgreSQL Lab"
          instructions="Write PostgreSQL queries against customers, products, orders, and order_items. Press Ctrl+Enter or click Run SQL to execute."
          starterSql={WORKLOAD_PRESETS[0].sql}
          value={sqlText}
          onChange={setSqlText}
          scopeKey="dev-sql-sandbox"
          mode={mode}
          datasetId={COMMERCE_ORDERS_DATASET.id}
        />
      </div>
    </AppShell>
  );
}
