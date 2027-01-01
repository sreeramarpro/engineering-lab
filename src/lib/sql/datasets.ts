import type { SqlRunner } from '@/lib/sql/sqlRunner';

export interface SqlDatasetDefinition {
  id: string;
  version: string;
  title: string;
  description: string;
  bookId: string;
  learningObjectives: string[];
  schemaSql: string;
  seedSql: string;
  expectedTableCounts: Record<string, number>;
  sizeMetadata: {
    approxRows: number;
    targetRuntime: 'pglite' | 'local-psql';
  };
}

export interface DatasetLoadResult {
  ok: boolean;
  datasetId: string;
  version: string;
  tableCounts: Record<string, number>;
  error?: string;
}

/**
 * Representative multi-table relational dataset for validating Stage 1 SQL execution,
 * foreign-key integrity, NULL handling, aggregation, and window/CTE queries.
 */
export const COMMERCE_ORDERS_DATASET: SqlDatasetDefinition = {
  id: 'commerce-orders-v1',
  version: '1.0.0',
  title: 'Commerce Orders & Fulfillment',
  description:
    'Normalized 4-table e-commerce schema (customers, products, orders, order_items) with PK/FK/CHECK/UNIQUE constraints, TIMESTAMPTZ, NUMERIC currency, and intentional NULL/zero-order edge cases.',
  bookId: 'sql-foundations',
  learningObjectives: ['sqlf-lo-1', 'sqlf-lo-3', 'sqlf-lo-4', 'sqlf-lo-5'],
  schemaSql: `
    CREATE TABLE customers (
      customer_id INT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      tier TEXT NOT NULL CHECK (tier IN ('free', 'pro', 'enterprise')),
      region TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE products (
      sku TEXT PRIMARY KEY,
      product_name TEXT NOT NULL,
      category TEXT NOT NULL,
      unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price > 0)
    );

    CREATE TABLE orders (
      order_id INT PRIMARY KEY,
      customer_id INT NOT NULL REFERENCES customers(customer_id) ON DELETE RESTRICT,
      status TEXT NOT NULL CHECK (status IN ('paid', 'pending', 'cancelled')),
      ordered_at TIMESTAMPTZ NOT NULL,
      discount_pct NUMERIC(5, 2) CHECK (discount_pct IS NULL OR (discount_pct >= 0 AND discount_pct <= 100))
    );

    CREATE TABLE order_items (
      order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
      sku TEXT NOT NULL REFERENCES products(sku) ON DELETE RESTRICT,
      quantity INT NOT NULL CHECK (quantity > 0),
      PRIMARY KEY (order_id, sku)
    );
  `,
  seedSql: `
    INSERT INTO customers (customer_id, full_name, email, tier, region, created_at) VALUES
      (1, 'Asha Nair', 'asha@example.com', 'enterprise', 'apac', '2026-01-10T08:00:00Z'),
      (2, 'Ben Carter', 'ben@example.com', 'pro', 'na', '2026-01-14T12:30:00Z'),
      (3, 'Cara Silva', 'cara@example.com', 'free', 'eu', '2026-02-01T09:15:00Z'),
      (4, 'Devon Brooks', 'devon@example.com', 'pro', 'eu', '2026-02-18T17:45:00Z');

    INSERT INTO products (sku, product_name, category, unit_price) VALUES
      ('KB-01', 'Mechanical Keyboard', 'hardware', 120.00),
      ('MS-02', 'Precision Mouse', 'hardware', 65.50),
      ('BK-03', 'Systems Engineering Manual', 'books', 48.00),
      ('HUB-04', 'USB-C Dock', 'accessories', 89.00);

    INSERT INTO orders (order_id, customer_id, status, ordered_at, discount_pct) VALUES
      (1001, 1, 'paid', '2026-03-01T10:00:00Z', 10.00),
      (1002, 1, 'paid', '2026-03-05T14:20:00Z', NULL),
      (1003, 2, 'paid', '2026-03-06T09:05:00Z', 0.00),
      (1004, 2, 'pending', '2026-03-09T18:00:00Z', NULL),
      (1005, 3, 'cancelled', '2026-03-11T11:30:00Z', 15.00);

    INSERT INTO order_items (order_id, sku, quantity) VALUES
      (1001, 'KB-01', 2),
      (1001, 'MS-02', 1),
      (1002, 'BK-03', 3),
      (1003, 'HUB-04', 1),
      (1004, 'KB-01', 1),
      (1005, 'MS-02', 2);
  `,
  expectedTableCounts: {
    customers: 4,
    products: 4,
    orders: 5,
    order_items: 6,
  },
  sizeMetadata: {
    approxRows: 19,
    targetRuntime: 'pglite',
  },
};

const DATASET_REGISTRY = new Map<string, SqlDatasetDefinition>([
  [COMMERCE_ORDERS_DATASET.id, COMMERCE_ORDERS_DATASET],
]);

export function getRegisteredSqlDataset(datasetId: string): SqlDatasetDefinition | undefined {
  return DATASET_REGISTRY.get(datasetId);
}

export function listRegisteredSqlDatasets(): SqlDatasetDefinition[] {
  return Array.from(DATASET_REGISTRY.values());
}

export function buildCombinedSeedSql(dataset: SqlDatasetDefinition): string {
  return `${dataset.schemaSql.trim()}\n\n${dataset.seedSql.trim()}`;
}

export async function validateLoadedDataset(
  runner: Pick<SqlRunner, 'query'>,
  dataset: SqlDatasetDefinition
): Promise<DatasetLoadResult> {
  const actualCounts: Record<string, number> = {};
  try {
    for (const [tableName, expectedCount] of Object.entries(dataset.expectedTableCounts)) {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        return {
          ok: false,
          datasetId: dataset.id,
          version: dataset.version,
          tableCounts: actualCounts,
          error: `Unsafe table identifier "${tableName}" in dataset metadata.`,
        };
      }
      const res = await runner.query(`SELECT COUNT(*)::int AS cnt FROM ${tableName};`);
      const cnt = Number(res.rows[0]?.cnt ?? -1);
      actualCounts[tableName] = cnt;
      if (cnt !== expectedCount) {
        return {
          ok: false,
          datasetId: dataset.id,
          version: dataset.version,
          tableCounts: actualCounts,
          error: `Dataset "${dataset.id}" integrity check failed on "${tableName}": expected ${expectedCount} rows, found ${cnt}.`,
        };
      }
    }
    return {
      ok: true,
      datasetId: dataset.id,
      version: dataset.version,
      tableCounts: actualCounts,
    };
  } catch (err) {
    return {
      ok: false,
      datasetId: dataset.id,
      version: dataset.version,
      tableCounts: actualCounts,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function initializeAndVerifyDataset(
  runner: Pick<SqlRunner, 'init' | 'reset' | 'query'>,
  dataset: SqlDatasetDefinition,
  options?: { dataDir?: string; reset?: boolean }
): Promise<DatasetLoadResult> {
  const seedSql = buildCombinedSeedSql(dataset);
  try {
    if (options?.reset) {
      await runner.reset(seedSql);
    } else {
      await runner.init({
        dataDir: options?.dataDir ?? 'memory://',
        seedSql,
        forceReopen: true,
      });
    }
    return await validateLoadedDataset(runner, dataset);
  } catch (err) {
    return {
      ok: false,
      datasetId: dataset.id,
      version: dataset.version,
      tableCounts: {},
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
