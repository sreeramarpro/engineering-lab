import { resolveSqlTimeoutMs, type SqlFieldMeta, type SqlQueryResult } from '@/lib/sql/sqlRunner';
import { buildCombinedSeedSql, getRegisteredSqlDataset } from '@/lib/sql/datasets';

export interface SqlTestHarnessConfig {
  datasetId?: string;
  seedSql?: string;
  expectedSql?: string;
  expectedColumns?: string[];
  expectedRows?: unknown[][];
  orderMatters?: boolean;
  floatTolerance?: number;
  readOnly?: boolean;
  assertionSql?: string;
  timeoutMs?: number;
}

export type SqlGradingReason =
  | 'PASSED'
  | 'EMPTY_SUBMISSION'
  | 'SQL_EXECUTION_ERROR'
  | 'COLUMN_MISMATCH'
  | 'ROW_COUNT_MISMATCH'
  | 'ROW_VALUE_MISMATCH'
  | 'ASSERTION_FAILED'
  | 'DATASET_ERROR';

export interface SqlGradingResult {
  passed: boolean;
  reason: SqlGradingReason;
  feedback: string;
  expectedColumns?: string[];
  actualColumns?: string[];
  expectedRowCount?: number;
  actualRowCount?: number;
  durationMs?: number;
}

export interface SqlGradingExecutor {
  init: (options?: { dataDir?: string; seedSql?: string; forceReopen?: boolean; timeoutMs?: number }) => Promise<void>;
  query: (sql: string, options?: { readOnly?: boolean; maxRows?: number; timeoutMs?: number }) => Promise<SqlQueryResult>;
  exec: (sql: string, timeoutMs?: number) => Promise<{ durationMs: number }>;
  dispose?: () => Promise<void>;
}

export const POSTGRES_NUMERIC_OIDS = new Set<number>([
  20, // int8 / bigint
  21, // int2 / smallint
  23, // int4 / integer
  700, // float4 / real
  701, // float8 / double precision
  1700, // numeric / decimal
]);

const NUMERIC_STRING_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

export function normalizeSqlCell(
  value: unknown,
  floatTolerance: number = 1e-6,
  options?: { isNumericColumn?: boolean }
): unknown {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') {
    const asNum = Number(value);
    if (Number.isSafeInteger(asNum)) return asNum;
    return value.toString();
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return String(value);
    const rounded = Math.round(value / floatTolerance) * floatTolerance;
    return Object.is(rounded, -0) ? 0 : rounded;
  }
  if (typeof value === 'string') {
    if (options?.isNumericColumn && NUMERIC_STRING_RE.test(value.trim())) {
      const parsed = Number(value.trim());
      if (Number.isFinite(parsed) && Math.abs(parsed) <= Number.MAX_SAFE_INTEGER) {
        const rounded = Math.round(parsed / floatTolerance) * floatTolerance;
        return Object.is(rounded, -0) ? 0 : rounded;
      }
    }
    return value;
  }
  if (Array.isArray(value) || typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

export function normalizeSqlResult(
  fields: SqlFieldMeta[],
  rows: Record<string, unknown>[],
  options?: { orderMatters?: boolean; floatTolerance?: number }
): { columns: string[]; matrix: unknown[][] } {
  const columns = fields.map((f) => f.name);
  const numericFlags = fields.map(
    (f) => typeof f.dataTypeID === 'number' && POSTGRES_NUMERIC_OIDS.has(f.dataTypeID)
  );
  const tol = options?.floatTolerance ?? 1e-6;
  const matrix = rows.map((row) =>
    columns.map((col, idx) =>
      normalizeSqlCell(row[col], tol, { isNumericColumn: numericFlags[idx] })
    )
  );
  if (!options?.orderMatters) {
    matrix.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  }
  return { columns, matrix };
}

/**
 * Isolated 8-step SQL assessment pipeline:
 * 1. Fresh `memory://` instance per attempt (never shares learner sandbox).
 * 2. Load deterministic schema & seed data.
 * 3. Compute expected result BEFORE learner SQL executes (or use pre-baked expectedRows).
 * 4. Execute learner SQL inside `BEGIN READ ONLY` + extended-query `db.query()` when readOnly=true.
 * 5. Normalize columns, NULLs, dates, numeric tolerance, and optional ordering.
 * 6. Compare multisets strictly (preserving duplicate rows).
 * 7. Return structured feedback.
 * 8. Dispose/close the isolated assessment instance.
 */
export async function evaluateSqlSubmission(
  createExecutor: () => SqlGradingExecutor,
  config: SqlTestHarnessConfig,
  learnerSql: string
): Promise<SqlGradingResult> {
  const trimmed = learnerSql.trim();
  if (!trimmed) {
    return {
      passed: false,
      reason: 'EMPTY_SUBMISSION',
      feedback: 'Write a SQL query before submitting.',
    };
  }

  const executor = createExecutor();
  const readOnly = config.readOnly ?? true;
  const timeoutMs = resolveSqlTimeoutMs({ profile: 'assessment', timeoutMs: config.timeoutMs });
  const floatTolerance = config.floatTolerance ?? 1e-6;
  const orderMatters = config.orderMatters ?? false;

  try {
    const seedParts: string[] = [];
    if (config.datasetId) {
      const ds = getRegisteredSqlDataset(config.datasetId);
      if (!ds) {
        return {
          passed: false,
          reason: 'DATASET_ERROR',
          feedback: `Unknown SQL dataset: ${config.datasetId}`,
        };
      }
      seedParts.push(buildCombinedSeedSql(ds));
    }
    if (config.seedSql?.trim()) {
      seedParts.push(config.seedSql.trim());
    }
    const resolvedSeedSql = seedParts.length > 0 ? seedParts.join('\n\n') : undefined;

    try {
      await executor.init({
        dataDir: 'memory://',
        seedSql: resolvedSeedSql,
        forceReopen: true,
        timeoutMs: 15_000,
      });
    } catch (err) {
      return {
        passed: false,
        reason: 'DATASET_ERROR',
        feedback: `Failed to initialize assessment database: ${err instanceof Error ? err.message : String(err)}`,
      };
    }

    // Step 3: Resolve expected result BEFORE executing untrusted learner SQL
    let expectedCols: string[];
    let expectedMatrix: unknown[][] | null = null;

    if (config.expectedColumns && config.expectedRows) {
      expectedCols = [...config.expectedColumns];
    } else if (config.expectedSql) {
      const refRes = await executor.query(config.expectedSql, {
        readOnly: true,
        maxRows: 5_000,
        timeoutMs,
      });
      const norm = normalizeSqlResult(refRes.fields, refRes.rows, {
        orderMatters,
        floatTolerance,
      });
      expectedCols = norm.columns;
      expectedMatrix = norm.matrix;
    } else {
      return {
        passed: false,
        reason: 'DATASET_ERROR',
        feedback: 'Assessment configuration is missing expectedSql or expectedRows.',
      };
    }

    // Step 4: Execute learner SQL
    let actualRes: SqlQueryResult;
    try {
      if (readOnly) {
        actualRes = await executor.query(trimmed, {
          readOnly: true,
          maxRows: 5_000,
          timeoutMs,
        });
      } else {
        await executor.exec(trimmed, timeoutMs);
        const verifySql = config.assertionSql ?? config.expectedSql;
        if (!verifySql) {
          return {
            passed: false,
            reason: 'ASSERTION_FAILED',
            feedback: 'Missing assertionSql for DML/DDL verification.',
          };
        }
        actualRes = await executor.query(verifySql, {
          readOnly: false,
          maxRows: 5_000,
          timeoutMs,
        });
      }
    } catch (err) {
      return {
        passed: false,
        reason: 'SQL_EXECUTION_ERROR',
        feedback: err instanceof Error ? err.message : String(err),
      };
    }

    // Normalize static expectedRows using actualRes.fields numeric OIDs so NUMERIC strings & numbers match
    if (expectedMatrix === null && config.expectedRows) {
      const numericFlags = actualRes.fields.map(
        (f) => typeof f.dataTypeID === 'number' && POSTGRES_NUMERIC_OIDS.has(f.dataTypeID)
      );
      expectedMatrix = config.expectedRows.map((r) =>
        r.map((cell, idx) =>
          normalizeSqlCell(cell, floatTolerance, { isNumericColumn: numericFlags[idx] })
        )
      );
      if (!orderMatters) {
        expectedMatrix.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
      }
    }
    const finalExpectedMatrix = expectedMatrix ?? [];

    // Step 5 & 6: Normalize and compare
    const actualNorm = normalizeSqlResult(actualRes.fields, actualRes.rows, {
      orderMatters,
      floatTolerance,
    });

    if (JSON.stringify(expectedCols) !== JSON.stringify(actualNorm.columns)) {
      return {
        passed: false,
        reason: 'COLUMN_MISMATCH',
        feedback: `Column mismatch: expected [${expectedCols.join(', ')}], got [${actualNorm.columns.join(', ')}].`,
        expectedColumns: expectedCols,
        actualColumns: actualNorm.columns,
        durationMs: actualRes.durationMs,
      };
    }

    if (finalExpectedMatrix.length !== actualNorm.matrix.length) {
      return {
        passed: false,
        reason: 'ROW_COUNT_MISMATCH',
        feedback: `Row count mismatch: expected ${finalExpectedMatrix.length} row(s), got ${actualNorm.matrix.length}.`,
        expectedColumns: expectedCols,
        actualColumns: actualNorm.columns,
        expectedRowCount: finalExpectedMatrix.length,
        actualRowCount: actualNorm.matrix.length,
        durationMs: actualRes.durationMs,
      };
    }

    for (let i = 0; i < finalExpectedMatrix.length; i++) {
      if (JSON.stringify(finalExpectedMatrix[i]) !== JSON.stringify(actualNorm.matrix[i])) {
        return {
          passed: false,
          reason: 'ROW_VALUE_MISMATCH',
          feedback: `Row ${i + 1} mismatch (${orderMatters ? 'ordered' : 'sorted'}): expected ${JSON.stringify(finalExpectedMatrix[i])}, got ${JSON.stringify(actualNorm.matrix[i])}.`,
          expectedColumns: expectedCols,
          actualColumns: actualNorm.columns,
          expectedRowCount: finalExpectedMatrix.length,
          actualRowCount: actualNorm.matrix.length,
          durationMs: actualRes.durationMs,
        };
      }
    }

    return {
      passed: true,
      reason: 'PASSED',
      feedback: `Passed: matched ${actualNorm.matrix.length} row(s) and ${actualNorm.columns.length} column(s) in ${actualRes.durationMs}ms.`,
      expectedColumns: expectedCols,
      actualColumns: actualNorm.columns,
      expectedRowCount: finalExpectedMatrix.length,
      actualRowCount: actualNorm.matrix.length,
      durationMs: actualRes.durationMs,
    };
  } finally {
    if (typeof executor.dispose === 'function') {
      await executor.dispose().catch(() => undefined);
    }
  }
}
