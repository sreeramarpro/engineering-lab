import { PGlite } from '/sql-runtime/v0.6.4/index.js';

const SQL_VERSION = '0.6.4';
const SQL_PREFIX = `/sql-runtime/v${SQL_VERSION}/`;
const SQL_CACHE_NAME = `engineering-lab-sql-v${SQL_VERSION}`;
const REQUIRED_CACHE_URLS = [
  `${SQL_PREFIX}sql-worker.js`,
  `${SQL_PREFIX}index.js`,
  `${SQL_PREFIX}pglite.wasm`,
  `${SQL_PREFIX}initdb.wasm`,
  `${SQL_PREFIX}pglite.data`,
  `${SQL_PREFIX}chunk-3LNCYGQA.js`,
  `${SQL_PREFIX}chunk-7UUTIDJI.js`,
  `${SQL_PREFIX}chunk-BVTJVUF5.js`,
  `${SQL_PREFIX}chunk-CN4FP43F.js`,
  `${SQL_PREFIX}chunk-I3XONW5N.js`,
  `${SQL_PREFIX}chunk-M6BQQ6KB.js`,
  `${SQL_PREFIX}chunk-QYLHZBC4.js`,
  `${SQL_PREFIX}chunk-TOAXALXS.js`,
  `${SQL_PREFIX}chunk-YUK7XDDU.js`,
];

const DEFAULT_MAX_RETURNED_ROWS = 500;

let db = null;
let currentMode = 'memory://';

async function hasCompleteLocalCache() {
  if (typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(SQL_CACHE_NAME);
    for (const url of REQUIRED_CACHE_URLS) {
      const hit = await cache.match(url);
      if (!hit) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function openDatabase(dataDir) {
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (isOffline) {
    const cached = await hasCompleteLocalCache();
    if (!cached) {
      throw new Error(
        'SQL runtime assets are not cached locally yet and the browser is offline. Connect once and initialize SQL to enable offline execution.'
      );
    }
  }
  try {
    const instance = new PGlite(dataDir);
    await instance.waitReady;
    return instance;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/quota|storage|indexeddb/i.test(msg)) {
      throw new Error(
        `Browser storage error while opening SQL database (${msg}). Try freeing browser storage or switching to memory:// exercise mode.`
      );
    }
    throw err;
  }
}

async function introspectSchema(instance) {
  const tablesRes = await instance.query(`
    SELECT table_schema, table_name, table_type
    FROM information_schema.tables
    WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
    ORDER BY table_schema, table_name;
  `);

  const colsRes = await instance.query(`
    SELECT
      c.table_schema,
      c.table_name,
      c.column_name,
      c.data_type,
      c.is_nullable,
      c.column_default,
      c.ordinal_position
    FROM information_schema.columns c
    WHERE c.table_schema NOT IN ('pg_catalog', 'information_schema')
    ORDER BY c.table_schema, c.table_name, c.ordinal_position;
  `);

  const constraintsRes = await instance.query(`
    SELECT
      tc.table_schema,
      tc.table_name,
      tc.constraint_type,
      kcu.column_name,
      ccu.table_name AS foreign_table_name,
      ccu.column_name AS foreign_column_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    LEFT JOIN information_schema.constraint_column_usage ccu
      ON tc.constraint_name = ccu.constraint_name
      AND tc.table_schema = ccu.table_schema
    WHERE tc.table_schema NOT IN ('pg_catalog', 'information_schema')
      AND tc.constraint_type IN ('PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE')
    ORDER BY tc.table_schema, tc.table_name, kcu.ordinal_position;
  `);

  const indexesRes = await instance.query(`
    SELECT schemaname, tablename, indexname, indexdef
    FROM pg_indexes
    WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
    ORDER BY schemaname, tablename, indexname;
  `);

  return {
    tables: tablesRes.rows,
    columns: colsRes.rows,
    constraints: constraintsRes.rows,
    indexes: indexesRes.rows,
  };
}

self.onmessage = async (event) => {
  const { id, generation, type, payload } = event.data ?? {};
  try {
    if (type === 'INIT') {
      const targetMode = payload?.dataDir || 'memory://';
      if (db && currentMode === targetMode && !payload?.forceReopen) {
        self.postMessage({ id, generation, ok: true, type: 'INIT_OK', data: { mode: currentMode } });
        return;
      }
      if (db) {
        try {
          await db.close();
        } catch {
          // ignore close errors on re-init
        }
        db = null;
      }
      currentMode = targetMode;
      db = await openDatabase(currentMode);
      if (payload?.seedSql) {
        await db.exec(payload.seedSql);
      }
      self.postMessage({ id, generation, ok: true, type: 'INIT_OK', data: { mode: currentMode } });
      return;
    }

    if (type === 'DISPOSE') {
      if (db) {
        await db.close();
        db = null;
      }
      self.postMessage({ id, generation, ok: true, type: 'DISPOSE_OK', data: {} });
      return;
    }

    if (!db) {
      throw new Error('SQL runtime is not initialized.');
    }

    if (type === 'EXEC') {
      const start = performance.now();
      await db.exec(payload.sql);
      const durationMs = Math.round((performance.now() - start) * 10) / 10;
      self.postMessage({ id, generation, ok: true, type: 'EXEC_OK', data: { durationMs } });
      return;
    }

async function runQueryWithMultiFallback(instance, sql) {
  try {
    return await instance.query(sql);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/cannot insert multiple commands into a prepared statement/i.test(msg)) {
      const results = await instance.exec(sql);
      if (!Array.isArray(results) || results.length === 0) {
        return { fields: [], rows: [], affectedRows: 0 };
      }
      for (let i = results.length - 1; i >= 0; i -= 1) {
        if (Array.isArray(results[i].fields) && results[i].fields.length > 0) {
          return results[i];
        }
      }
      return results[results.length - 1];
    }
    throw err;
  }
}

    if (type === 'QUERY') {
      const start = performance.now();
      const maxRows = typeof payload?.maxRows === 'number' && payload.maxRows > 0
        ? payload.maxRows
        : DEFAULT_MAX_RETURNED_ROWS;

      let res;
      if (payload?.readOnly) {
        await db.exec('BEGIN READ ONLY;');
        try {
          res = await runQueryWithMultiFallback(db, payload.sql);
        } finally {
          try {
            await db.exec('ROLLBACK;');
          } catch {
            // ignore rollback cleanup error
          }
        }
      } else {
        res = await runQueryWithMultiFallback(db, payload.sql);
      }

      const durationMs = Math.round((performance.now() - start) * 10) / 10;
      const totalRows = Array.isArray(res.rows) ? res.rows.length : 0;
      const truncated = totalRows > maxRows;
      const rows = truncated ? res.rows.slice(0, maxRows) : res.rows;

      self.postMessage({
        id,
        generation,
        ok: true,
        type: 'QUERY_OK',
        data: {
          fields: res.fields ?? [],
          rows,
          totalRows,
          truncated,
          affectedRows: res.affectedRows ?? null,
          durationMs,
        },
      });
      return;
    }

    if (type === 'SCHEMA') {
      const schema = await introspectSchema(db);
      self.postMessage({ id, generation, ok: true, type: 'SCHEMA_OK', data: schema });
      return;
    }

    if (type === 'RESET') {
      if (db) {
        await db.close();
        db = null;
      }
      if (currentMode.startsWith('idb://') && typeof indexedDB !== 'undefined') {
        const dbName = '/pglite/' + currentMode.slice('idb://'.length);
        await new Promise((resolve) => {
          const req = indexedDB.deleteDatabase(dbName);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
          req.onblocked = () => resolve();
        });
      }
      db = await openDatabase(currentMode);
      if (payload?.seedSql) {
        await db.exec(payload.seedSql);
      }
      self.postMessage({ id, generation, ok: true, type: 'RESET_OK', data: { mode: currentMode } });
      return;
    }

    throw new Error(`Unsupported SQL worker command: ${String(type)}`);
  } catch (err) {
    self.postMessage({
      id,
      generation,
      ok: false,
      type: 'ERROR',
      error: {
        message: err instanceof Error ? err.message : String(err),
        code: typeof err?.code === 'string' ? err.code : undefined,
      },
    });
  }
};
