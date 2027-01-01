import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PGlite } from '@electric-sql/pglite';
import {
  DEFAULT_SQL_TIMEOUT_MS,
  MAX_SQL_TIMEOUT_MS,
  MIN_SQL_TIMEOUT_MS,
  resolveSqlTimeoutMs,
  SqlRunner,
  SqlRuntimeStatus,
  SqlWorkerLike,
} from '../src/lib/sql/sqlRunner';
import {
  COMMERCE_ORDERS_DATASET,
  initializeAndVerifyDataset,
  validateLoadedDataset,
} from '../src/lib/sql/datasets';
import {
  evaluateSqlSubmission,
  normalizeSqlCell,
  normalizeSqlResult,
} from '../src/lib/sql/sqlGrader';
import {
  buildSqlDataDir,
  buildSqlDraftId,
  buildSqlExecutionTargetKey,
  createSqlSandboxCoordinator,
} from '../src/lib/sql/sandboxCoordinator';
import { SqlResultsGrid } from '../src/components/lab/SqlResultsGrid';
import { SqlSchemaBrowser } from '../src/components/lab/SqlSchemaBrowser';
import { ValidatedExerciseSchema } from '../src/lib/assessment/schemas';
import { LabExperimentSchema } from '../src/lib/packages/schemas';
import { SQL_REQUIRED_ASSETS, PGLITE_VERSION } from '../src/lib/sql/runtimeCache';

/**
 * In-process PGlite bridge implementing SqlWorkerLike so SqlRunner's exact
 * message protocol, workerGeneration fencing, and watchdog termination can be
 * tested deterministically in Node against real PostgreSQL WASM.
 */
function createInProcessPgliteWorker(options?: { hangOnSqlPattern?: RegExp }): SqlWorkerLike {
  let db: PGlite | null = null;
  let terminated = false;

  const worker: SqlWorkerLike = {
    onmessage: null,
    onerror: null,
    terminate() {
      terminated = true;
      if (db) {
        void db.close().catch(() => {});
        db = null;
      }
    },
    postMessage(rawMsg: unknown) {
      if (terminated) return;
      const msg = rawMsg as {
        id: number;
        generation: number;
        type: string;
        payload?: {
          dataDir?: string;
          seedSql?: string;
          sql?: string;
          readOnly?: boolean;
          maxRows?: number;
        };
      };
      const payload = msg.payload ?? {};
      const emit = (body: Record<string, unknown>) => {
        if (terminated) return;
        queueMicrotask(() => {
          if (!terminated && worker.onmessage) {
            worker.onmessage({ data: { id: msg.id, generation: msg.generation, ...body } });
          }
        });
      };

      void (async () => {
        try {
          if (msg.type === 'INIT') {
            if (db) {
              await db.close();
              db = null;
            }
            db = new PGlite(payload.dataDir || 'memory://');
            await db.waitReady;
            if (payload.seedSql && payload.seedSql.trim()) {
              await db.exec(payload.seedSql);
            }
            emit({ ok: true, data: { ready: true } });
            return;
          }

          if (!db) {
            throw new Error('PGlite worker is not initialized');
          }

          if (msg.type === 'EXEC') {
            const started = performance.now();
            await db.exec(payload.sql || '');
            emit({
              ok: true,
              data: { durationMs: Math.round((performance.now() - started) * 100) / 100 },
            });
            return;
          }

          if (msg.type === 'QUERY') {
            const sqlText = payload.sql || '';
            if (options?.hangOnSqlPattern && options.hangOnSqlPattern.test(sqlText)) {
              // Simulate an unresponsive WASM loop so the watchdog fires.
              return;
            }
            const started = performance.now();
            if (payload.readOnly) {
              await db.exec('BEGIN READ ONLY;');
              try {
                const res = await db.query<Record<string, unknown>>(sqlText);
                await db.exec('COMMIT;');
                const maxRows = typeof payload.maxRows === 'number' ? payload.maxRows : 500;
                const totalRows = res.rows.length;
                const truncated = totalRows > maxRows;
                emit({
                  ok: true,
                  data: {
                    fields: res.fields.map((f) => ({ name: f.name, dataTypeID: f.dataTypeID })),
                    rows: truncated ? res.rows.slice(0, maxRows) : res.rows,
                    totalRows,
                    truncated,
                    affectedRows: res.affectedRows ?? null,
                    durationMs: Math.round((performance.now() - started) * 100) / 100,
                  },
                });
              } catch (err) {
                try {
                  await db.exec('ROLLBACK;');
                } catch {
                  // ignore rollback error
                }
                throw err;
              }
              return;
            }

            const res = await db.query<Record<string, unknown>>(sqlText);
            const maxRows = typeof payload.maxRows === 'number' ? payload.maxRows : 500;
            const totalRows = res.rows.length;
            const truncated = totalRows > maxRows;
            emit({
              ok: true,
              data: {
                fields: res.fields.map((f) => ({ name: f.name, dataTypeID: f.dataTypeID })),
                rows: truncated ? res.rows.slice(0, maxRows) : res.rows,
                totalRows,
                truncated,
                affectedRows: res.affectedRows ?? null,
                durationMs: Math.round((performance.now() - started) * 100) / 100,
              },
            });
            return;
          }

          if (msg.type === 'RESET') {
            await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
            if (payload.seedSql && payload.seedSql.trim()) {
              await db.exec(payload.seedSql);
            }
            emit({ ok: true, data: { reset: true } });
            return;
          }

          if (msg.type === 'DISPOSE') {
            await db.close();
            db = null;
            emit({ ok: true, data: { disposed: true } });
            return;
          }

          throw new Error(`Unknown worker message: ${msg.type}`);
        } catch (err) {
          emit({
            ok: false,
            error: { message: err instanceof Error ? err.message : String(err) },
          });
        }
      })();
    },
  };

  return worker;
}

test('SQL runtime assets and worker file are staged in public/sql-runtime', () => {
  const runtimeDir = path.join(process.cwd(), 'public', 'sql-runtime', `v${PGLITE_VERSION}`);
  assert.equal(fs.existsSync(runtimeDir), true);
  assert.equal(SQL_REQUIRED_ASSETS.length, 14);

  for (const urlPath of SQL_REQUIRED_ASSETS) {
    const fileName = path.basename(urlPath);
    const fullPath = path.join(runtimeDir, fileName);
    assert.equal(fs.existsSync(fullPath), true, `Missing staged SQL asset: ${fileName}`);
    assert.ok(fs.statSync(fullPath).size > 0, `Empty SQL asset: ${fileName}`);
  }
});

test('SqlRunner lifecycle: UNINITIALIZED -> INITIALIZING -> READY -> EXECUTING -> READY and error recovery', async () => {
  const observed: SqlRuntimeStatus[] = [];
  const runner = new SqlRunner(() => createInProcessPgliteWorker(), { idleReleaseMs: 0 });
  const unsub = runner.subscribeStatus((s) => observed.push(s));

  assert.equal(runner.getStatus(), 'UNINITIALIZED');
  await runner.init({ dataDir: 'memory://' });
  assert.equal(runner.getStatus(), 'READY');

  const res = await runner.query('SELECT 1 AS num, NULL AS missing;');
  assert.equal(res.rows.length, 1);
  assert.equal(res.rows[0].num, 1);
  assert.equal(res.rows[0].missing, null);
  assert.equal(runner.getStatus(), 'READY');

  // Invalid SQL throws cleanly without leaving runner in ERROR
  await assert.rejects(() => runner.query('SELECT * FROM nonexistent_table_xyz;'));
  assert.equal(runner.getStatus(), 'READY');

  // Sequential execution works reliably after an error
  const res2 = await runner.query('SELECT 42 AS answer;');
  assert.equal(res2.rows[0].answer, 42);

  assert.ok(observed.includes('UNINITIALIZED'));
  assert.ok(observed.includes('INITIALIZING'));
  assert.ok(observed.includes('READY'));
  assert.ok(observed.includes('EXECUTING'));

  unsub();
  await runner.dispose();
  assert.equal(runner.getStatus(), 'UNINITIALIZED');
});

test('SqlRunner watchdog terminates hanging worker and recovers on next init', async () => {
  let spawnCount = 0;
  const runner = new SqlRunner(
    () => {
      spawnCount += 1;
      return createInProcessPgliteWorker({ hangOnSqlPattern: /HANG_FOREVER/ });
    },
    { idleReleaseMs: 0 }
  );

  await runner.init({ dataDir: 'memory://' });
  await assert.rejects(
    () => runner.query('SELECT 1; -- HANG_FOREVER', { timeoutMs: 80 }),
    /timed out/i
  );
  assert.equal(runner.getStatus(), 'UNINITIALIZED');

  // Re-initializing creates a new worker generation cleanly
  await runner.init({ dataDir: 'memory://' });
  assert.equal(runner.getStatus(), 'READY');
  assert.equal(spawnCount, 2);

  const ok = await runner.query('SELECT 7 AS recovered;');
  assert.equal(ok.rows[0].recovered, 7);
  await runner.dispose();
});

test('SqlRunner ignores stale responses from a terminated worker generation', async () => {
  let staleWorker: SqlWorkerLike | null = null;
  let callIndex = 0;
  const runner = new SqlRunner(
    () => {
      callIndex += 1;
      if (callIndex === 1) {
        staleWorker = {
          onmessage: null,
          onerror: null,
          terminate() {},
          postMessage(rawMsg: unknown) {
            const msg = rawMsg as { id: number; generation: number; type: string };
            if (msg.type === 'INIT') {
              queueMicrotask(() => staleWorker?.onmessage?.({ data: { id: msg.id, generation: msg.generation, ok: true, data: {} } }));
            }
            // Delay QUERY response intentionally past terminate()
            if (msg.type === 'QUERY') {
              setTimeout(() => {
                staleWorker?.onmessage?.({
                  data: {
                    id: msg.id,
                    generation: msg.generation,
                    ok: true,
                    data: { fields: [{ name: 'v' }], rows: [{ v: 'stale' }], totalRows: 1, truncated: false, affectedRows: null, durationMs: 1 },
                  },
                });
              }, 30);
            }
          },
        };
        return staleWorker;
      }
      return createInProcessPgliteWorker();
    },
    { idleReleaseMs: 0 }
  );

  await runner.init({ dataDir: 'memory://' });
  const pendingQuery = runner.query('SELECT 1;');
  runner.terminate('Cancelled by user');
  await assert.rejects(() => pendingQuery, /Cancelled by user/);

  // Wait longer than stale timer and ensure status stays UNINITIALIZED
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(runner.getStatus(), 'UNINITIALIZED');

  // Fresh worker works
  await runner.init({ dataDir: 'memory://' });
  const fresh = await runner.query('SELECT 99 AS fresh;');
  assert.equal(fresh.rows[0].fresh, 99);
  await runner.dispose();
});

test('Dataset loader: commerce-orders-v1 loads deterministically, enforces FKs, and resets cleanly', async () => {
  const runner = new SqlRunner(() => createInProcessPgliteWorker(), { idleReleaseMs: 0 });
  const loaded = await initializeAndVerifyDataset(runner, COMMERCE_ORDERS_DATASET, { dataDir: 'memory://' });

  assert.equal(loaded.ok, true);
  assert.deepEqual(loaded.tableCounts, COMMERCE_ORDERS_DATASET.expectedTableCounts);

  // FK violation must fail
  await assert.rejects(() =>
    runner.exec("INSERT INTO orders (order_id, customer_id, status, ordered_at) VALUES (999, 999999, 'paid', '2026-03-15T00:00:00Z');")
  );

  // Mutate valid row, then reset and re-verify
  await runner.exec("DELETE FROM order_items WHERE order_id = 1001 AND sku = 'KB-01';");
  const afterDelete = await validateLoadedDataset(runner, COMMERCE_ORDERS_DATASET);
  assert.equal(afterDelete.ok, false);

  await runner.reset(
    `${COMMERCE_ORDERS_DATASET.schemaSql}\n${COMMERCE_ORDERS_DATASET.seedSql}`
  );
  const afterReset = await validateLoadedDataset(runner, COMMERCE_ORDERS_DATASET);
  assert.equal(afterReset.ok, true);
  assert.deepEqual(afterReset.tableCounts, COMMERCE_ORDERS_DATASET.expectedTableCounts);

  await runner.dispose();
});

test('SQL assessment engine: covers all 9 deterministic grading scenarios', async () => {
  const makeRunner = () => new SqlRunner(() => createInProcessPgliteWorker(), { idleReleaseMs: 0 });

  // 1. Correct query passes
  const passRes = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: 'SELECT customer_id, full_name FROM customers ORDER BY customer_id;',
      orderMatters: true,
    },
    'SELECT customer_id, full_name FROM customers ORDER BY customer_id;'
  );
  assert.equal(passRes.passed, true);
  assert.equal(passRes.reason, 'PASSED');

  // 2. Incorrect query fails with ROW_VALUE_MISMATCH
  const wrongRes = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: 'SELECT customer_id, full_name FROM customers ORDER BY customer_id;',
      orderMatters: true,
    },
    'SELECT customer_id, email AS full_name FROM customers ORDER BY customer_id;'
  );
  assert.equal(wrongRes.passed, false);
  assert.equal(wrongRes.reason, 'ROW_VALUE_MISMATCH');

  // 3. orderMatters: false accepts reversed ordering; orderMatters: true rejects it
  const unorderedPass = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: 'SELECT customer_id FROM customers ORDER BY customer_id ASC;',
      orderMatters: false,
    },
    'SELECT customer_id FROM customers ORDER BY customer_id DESC;'
  );
  assert.equal(unorderedPass.passed, true);

  const orderedFail = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: 'SELECT customer_id FROM customers ORDER BY customer_id ASC;',
      orderMatters: true,
    },
    'SELECT customer_id FROM customers ORDER BY customer_id DESC;'
  );
  assert.equal(orderedFail.passed, false);
  assert.equal(orderedFail.reason, 'ROW_VALUE_MISMATCH');

  // 4. Duplicate rows mismatch
  const dupFail = await evaluateSqlSubmission(
    makeRunner,
    {
      expectedColumns: ['n'],
      expectedRows: [[1], [2]],
      orderMatters: false,
    },
    'SELECT 1 AS n UNION ALL SELECT 1 AS n UNION ALL SELECT 2 AS n;'
  );
  assert.equal(dupFail.passed, false);
  assert.equal(dupFail.reason, 'ROW_COUNT_MISMATCH');

  // 5. NULL vs 0 distinction
  const nullVsZero = await evaluateSqlSubmission(
    makeRunner,
    {
      expectedColumns: ['v'],
      expectedRows: [[null]],
    },
    'SELECT 0 AS v;'
  );
  assert.equal(nullVsZero.passed, false);
  assert.equal(nullVsZero.reason, 'ROW_VALUE_MISMATCH');
  assert.equal(normalizeSqlCell(null), null);
  assert.equal(normalizeSqlCell(0), 0);

  // 6. Numeric float tolerance
  const tolPass = await evaluateSqlSubmission(
    makeRunner,
    {
      expectedColumns: ['ratio'],
      expectedRows: [[0.333333]],
      floatTolerance: 1e-4,
    },
    'SELECT (1.0 / 3.0)::float8 AS ratio;'
  );
  assert.equal(tolPass.passed, true);

  const tolFail = await evaluateSqlSubmission(
    makeRunner,
    {
      expectedColumns: ['ratio'],
      expectedRows: [[0.33]],
      floatTolerance: 1e-5,
    },
    'SELECT (1.0 / 3.0)::float8 AS ratio;'
  );
  assert.equal(tolFail.passed, false);

  // 7. Invalid SQL returns SQL_EXECUTION_ERROR
  const syntaxFail = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: 'SELECT 1;',
    },
    'SELEC BROKEN SQL;'
  );
  assert.equal(syntaxFail.passed, false);
  assert.equal(syntaxFail.reason, 'SQL_EXECUTION_ERROR');

  // 8. Mutation attempt (DELETE / DROP) blocked by READ ONLY transaction
  const mutationBlocked = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: 'SELECT COUNT(*) AS c FROM customers;',
      readOnly: true,
    },
    'DELETE FROM customers;'
  );
  assert.equal(mutationBlocked.passed, false);
  assert.equal(mutationBlocked.reason, 'SQL_EXECUTION_ERROR');

  // 9. Isolation between attempts & expectedSql computed before learnerSql
  const isolatedRes = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: 'SELECT COUNT(*)::int AS cnt FROM orders;',
      readOnly: false,
    },
    'DELETE FROM order_items; DELETE FROM orders; SELECT COUNT(*)::int AS cnt FROM orders;'
  );
  assert.equal(isolatedRes.passed, false);

  const cleanAfter = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: 'SELECT COUNT(*)::int AS cnt FROM orders;',
    },
    'SELECT COUNT(*)::int AS cnt FROM orders;'
  );
  assert.equal(cleanAfter.passed, true);
});

test('normalizeSqlResult handles column names and row values consistently', () => {
  const norm = normalizeSqlResult(
    [{ name: 'a' }, { name: 'b' }],
    [{ a: 1.0000001, b: null }],
    { floatTolerance: 1e-5 }
  );
  assert.deepEqual(norm.columns, ['a', 'b']);
  assert.deepEqual(norm.matrix, [[1, null]]);
});

test('Sandbox coordinator separates memory:// vs idb:// and detects multi-tab mutations', () => {
  assert.equal(buildSqlDataDir('exercise', 'lesson:sql-01:ex1'), 'memory://');
  assert.equal(buildSqlDataDir('sandbox', 'book:sql-01'), 'idb://englab-sql-book_sql-01');
  assert.equal(buildSqlDraftId('sql-sandbox'), 'sql-draft:sql-sandbox');
  assert.equal(buildSqlExecutionTargetKey('sql-sandbox'), 'sql:sql-sandbox');

  let receivedConflict = false;
  const origChannel = globalThis.BroadcastChannel;
  const listeners = new Set<(event: { data: unknown }) => void>();
  class MockChannel {
    name: string;
    onmessage: ((event: { data: unknown }) => void) | null = null;
    constructor(name: string) {
      this.name = name;
      queueMicrotask(() => {
        if (this.onmessage) listeners.add(this.onmessage);
      });
    }
    postMessage(data: unknown) {
      for (const fn of listeners) {
        if (fn !== this.onmessage) fn({ data });
      }
    }
    close() {
      if (this.onmessage) listeners.delete(this.onmessage);
    }
  }
  (globalThis as unknown as { BroadcastChannel: typeof BroadcastChannel }).BroadcastChannel =
    MockChannel as unknown as typeof BroadcastChannel;

  try {
    const tabA = createSqlSandboxCoordinator('book:sql-01', () => {
      receivedConflict = true;
    });
    const tabB = createSqlSandboxCoordinator('book:sql-01', () => {});
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        tabB.notifyMutated();
        assert.equal(receivedConflict, true);
        tabA.dispose();
        tabB.dispose();
        resolve();
      }, 10);
    });
  } finally {
    (globalThis as unknown as { BroadcastChannel: typeof BroadcastChannel }).BroadcastChannel = origChannel;
  }
});

test('SqlResultsGrid & SqlSchemaBrowser SSR render empty state, NULL pills, truncation banner, and schema', () => {
  const emptyHtml = renderToStaticMarkup(<SqlResultsGrid result={null} />);
  assert.match(emptyHtml, /Run a SQL query to inspect results here/i);

  const populatedHtml = renderToStaticMarkup(
    <SqlResultsGrid
      result={{
        fields: [{ name: 'id' }, { name: 'notes' }],
        rows: [{ id: 1, notes: null }],
        totalRows: 1200,
        truncated: true,
        affectedRows: null,
        durationMs: 4.5,
      }}
    />
  );
  assert.match(populatedHtml, /NULL/);
  assert.match(populatedHtml, /Result truncated at 1 of 1200 rows/i);
  assert.match(populatedHtml, /4\.5ms/);

  const schemaHtml = renderToStaticMarkup(
    <SqlSchemaBrowser
      schema={{
        tables: [{ table_schema: 'public', table_name: 'customers', table_type: 'BASE TABLE' }],
        columns: [
          {
            table_schema: 'public',
            table_name: 'customers',
            column_name: 'id',
            data_type: 'integer',
            is_nullable: 'NO',
            column_default: null,
          },
        ],
        constraints: [
          {
            table_schema: 'public',
            table_name: 'customers',
            constraint_type: 'PRIMARY KEY',
            column_name: 'id',
            foreign_table_name: null,
            foreign_column_name: null,
          },
        ],
        indexes: [],
      }}
      onPreviewTable={() => {}}
    />
  );
  assert.match(schemaHtml, /customers/);
  assert.match(schemaHtml, /Preview/);
});

test('Schemas accept backward-compatible sql-challenge and pglite runtime definitions', () => {
  const parsedExercise = ValidatedExerciseSchema.safeParse({
    id: 'sql-ex-1',
    kind: 'sql-challenge',
    title: 'List customers',
    prompt: 'Select all customers ordered by id.',
    starterCode: 'SELECT * FROM customers;',
    sqlTestHarness: {
      datasetId: 'commerce-orders-v1',
      expectedSql: 'SELECT id, full_name FROM customers ORDER BY id;',
      orderMatters: true,
    },
    hints: ['Use ORDER BY id'],
    explanation: 'Orders customer rows deterministically.',
  });
  assert.equal(parsedExercise.success, true);

  const parsedExperiment = LabExperimentSchema.safeParse({
    title: 'Explore Commerce Orders',
    instructions: 'Run a JOIN query.',
    runtime: 'pglite',
    datasetId: 'commerce-orders-v1',
    starterCode: 'SELECT * FROM orders LIMIT 5;',
    suggestedTweaks: ['Filter by status'],
    whyItHappens: 'JOIN combines rows across normalized tables.',
    localGuide: {
      environmentLabel: 'WSL2 PostgreSQL 16',
      filename: 'query.sql',
      terminalCommands: ['psql -f query.sql'],
      comparisonNote: 'Matches PostgreSQL 16 behavior.',
    },
  });
  assert.equal(parsedExperiment.success, true);
});

test('Stage 1.5 regression: resolveSqlTimeoutMs enforces profile defaults and safe min/max bounds', () => {
  assert.equal(resolveSqlTimeoutMs(), DEFAULT_SQL_TIMEOUT_MS);
  assert.equal(resolveSqlTimeoutMs({ profile: 'interactive' }), 8_000);
  assert.equal(resolveSqlTimeoutMs({ profile: 'assessment' }), 8_000);
  assert.equal(resolveSqlTimeoutMs({ profile: 'heavy-dataset' }), 15_000);
  assert.equal(resolveSqlTimeoutMs({ timeoutMs: 10 }), MIN_SQL_TIMEOUT_MS);
  assert.equal(resolveSqlTimeoutMs({ timeoutMs: 999_999 }), MAX_SQL_TIMEOUT_MS);
  assert.equal(resolveSqlTimeoutMs({ timeoutMs: 12_345.6 }), 12_346);
});

test('Stage 1.5 regression: empty result sets, concurrent submissions, and sandbox withLock/notifyReset', async () => {
  const makeRunner = () => new SqlRunner(() => createInProcessPgliteWorker(), { idleReleaseMs: 0 });

  // Empty result set with matching columns passes; mismatched columns fails
  const emptyPass = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: "SELECT customer_id, full_name FROM customers WHERE tier = 'nonexistent';",
    },
    'SELECT customer_id, full_name FROM customers WHERE customer_id < 0;'
  );
  assert.equal(emptyPass.passed, true);

  const emptyColMismatch = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedSql: "SELECT customer_id, full_name FROM customers WHERE tier = 'nonexistent';",
    },
    'SELECT customer_id FROM customers WHERE customer_id < 0;'
  );
  assert.equal(emptyColMismatch.passed, false);
  assert.equal(emptyColMismatch.reason, 'COLUMN_MISMATCH');

  // Concurrent isolated submissions do not cross-contaminate
  const [r1, r2] = await Promise.all([
    evaluateSqlSubmission(
      makeRunner,
      { datasetId: 'commerce-orders-v1', expectedSql: 'SELECT COUNT(*)::int AS c FROM customers;' },
      'SELECT COUNT(*)::int AS c FROM customers;'
    ),
    evaluateSqlSubmission(
      makeRunner,
      { datasetId: 'commerce-orders-v1', expectedSql: 'SELECT COUNT(*)::int AS c FROM orders;' },
      'SELECT 999 AS c;'
    ),
  ]);
  assert.equal(r1.passed, true);
  assert.equal(r2.passed, false);

  // withLock falls back cleanly when navigator.locks is absent
  const coord = createSqlSandboxCoordinator('lock-test', () => {});
  const lockedVal = await coord.withLock(async () => 'ok');
  assert.equal(lockedVal, 'ok');
  coord.notifyReset();
  coord.dispose();
});

test('Stage 1.8 F-01: dataset-only, seedSql-only, and dataset + seedSql combined grading', async () => {
  const makeRunner = () => new SqlRunner(() => createInProcessPgliteWorker(), { idleReleaseMs: 0 });

  // Seed-SQL-only exercise
  const seedOnly = await evaluateSqlSubmission(
    makeRunner,
    {
      seedSql: 'CREATE TABLE metrics (k TEXT PRIMARY KEY, v INT); INSERT INTO metrics VALUES (\'a\', 10);',
      expectedSql: 'SELECT k, v FROM metrics;',
    },
    'SELECT k, v FROM metrics;'
  );
  assert.equal(seedOnly.passed, true);

  // Dataset + Seed-SQL combined deterministically (dataset first, then seedSql)
  const combined = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      seedSql: 'CREATE TABLE vip_flags (customer_id INT PRIMARY KEY REFERENCES customers(customer_id)); INSERT INTO vip_flags VALUES (1);',
      expectedSql: 'SELECT c.full_name FROM customers c JOIN vip_flags v ON v.customer_id = c.customer_id;',
    },
    'SELECT c.full_name FROM customers c JOIN vip_flags v ON v.customer_id = c.customer_id;'
  );
  assert.equal(combined.passed, true);
});

test('Stage 1.8 F-03: LabExperimentSchema accepts and validates seedSql, timeoutMs, and readOnly', () => {
  const valid = LabExperimentSchema.safeParse({
    title: 'Read-only SQL',
    instructions: 'Inspect customers.',
    runtime: 'pglite',
    datasetId: 'commerce-orders-v1',
    seedSql: 'CREATE TABLE extra(id INT);',
    timeoutMs: 12000,
    readOnly: true,
    starterCode: 'SELECT * FROM customers;',
    suggestedTweaks: ['Add WHERE'],
    whyItHappens: 'Tests config.',
    localGuide: {
      environmentLabel: 'WSL2',
      filename: 'q.sql',
      terminalCommands: ['psql -f q.sql'],
      comparisonNote: 'Matches PG 16.',
    },
  });
  assert.equal(valid.success, true);

  const invalidTimeout = LabExperimentSchema.safeParse({
    title: 'Bad timeout',
    instructions: 'Inspect.',
    runtime: 'pglite',
    timeoutMs: 100,
    starterCode: 'SELECT 1;',
    suggestedTweaks: [],
    whyItHappens: 'Invalid.',
    localGuide: {
      environmentLabel: 'WSL2',
      filename: 'q.sql',
      terminalCommands: ['psql'],
      comparisonNote: 'N/A',
    },
  });
  assert.equal(invalidTimeout.success, false);
});

test('Stage 1.8 F-07 & F-02: NUMERIC string tolerance, text ID preservation, scientific notation, NULL, and DDL assertionSql', async () => {
  const makeRunner = () => new SqlRunner(() => createInProcessPgliteWorker(), { idleReleaseMs: 0 });

  // NUMERIC (OID 1700) returned as string by PGlite matches static expectedRows number within tolerance
  const avgPass = await evaluateSqlSubmission(
    makeRunner,
    {
      datasetId: 'commerce-orders-v1',
      expectedColumns: ['avg_price'],
      expectedRows: [[80.625]],
      floatTolerance: 1e-3,
    },
    'SELECT AVG(unit_price) AS avg_price FROM products;'
  );
  assert.equal(avgPass.passed, true);

  const sumPass = await evaluateSqlSubmission(
    makeRunner,
    {
      expectedColumns: ['total'],
      expectedRows: [[0.3333]],
      floatTolerance: 1e-4,
    },
    'SELECT (1.0 / 3.0)::numeric AS total;'
  );
  assert.equal(sumPass.passed, true);

  const sumFailOutsideTol = await evaluateSqlSubmission(
    makeRunner,
    {
      expectedColumns: ['total'],
      expectedRows: [[0.33]],
      floatTolerance: 1e-5,
    },
    'SELECT (1.0 / 3.0)::numeric AS total;'
  );
  assert.equal(sumFailOutsideTol.passed, false);

  // Scientific notation on NUMERIC column vs TEXT column
  assert.equal(normalizeSqlCell('1.25e-3', 1e-6, { isNumericColumn: true }), 0.00125);
  assert.equal(normalizeSqlCell('1.25e-3', 1e-6, { isNumericColumn: false }), '1.25e-3');

  // Numeric-looking text identifiers (e.g. '00123') must NOT be coerced to numbers
  const textIdMismatch = await evaluateSqlSubmission(
    makeRunner,
    {
      expectedColumns: ['code'],
      expectedRows: [['00123']],
    },
    "SELECT '123'::text AS code;"
  );
  assert.equal(textIdMismatch.passed, false);
  assert.equal(textIdMismatch.reason, 'ROW_VALUE_MISMATCH');

  // NULL preserved in NUMERIC column
  const nullNumeric = await evaluateSqlSubmission(
    makeRunner,
    {
      expectedColumns: ['n'],
      expectedRows: [[null]],
    },
    'SELECT NULL::numeric AS n;'
  );
  assert.equal(nullNumeric.passed, true);

  // F-02: DDL/DML readOnly: false with assertionSql + static expectedColumns/expectedRows
  const ddlPass = await evaluateSqlSubmission(
    makeRunner,
    {
      readOnly: false,
      expectedColumns: ['id', 'label'],
      expectedRows: [[1, 'created']],
      assertionSql: 'SELECT id, label FROM created_tbl ORDER BY id;',
    },
    "CREATE TABLE created_tbl (id INT PRIMARY KEY, label TEXT); INSERT INTO created_tbl VALUES (1, 'created');"
  );
  assert.equal(ddlPass.passed, true);
});
