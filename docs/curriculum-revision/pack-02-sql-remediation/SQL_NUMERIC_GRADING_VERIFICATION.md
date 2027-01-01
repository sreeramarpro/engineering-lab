# SQL Numeric Grading Verification (F-07)

**Module:** `src/lib/sql/sqlGrader.ts` (`POSTGRES_NUMERIC_OIDS`, `normalizeSqlCell`, `normalizeSqlResult`)

---

## 1. PGlite `0.6.4` Numeric Type Representation

Experimentally verified against `@electric-sql/pglite@0.6.4`:

| PostgreSQL Type | OID (`dataTypeID`) | JS Runtime Value |
|---|---|---|
| `int2` / `smallint` | `21` | `number` |
| `int4` / `integer` | `23` | `number` |
| `int8` / `bigint` | `20` | `number` (or `bigint` if >32-bit) |
| `float4` / `real` | `700` | `number` |
| `float8` / `double precision` | `701` | `number` |
| `numeric` / `decimal` (`AVG`, `SUM`) | `1700` | `string` (e.g. `"2.0000000000000000"`, `"0.000123"`) |
| `text` | `25` | `string` (e.g. `"00123"`, `"1e-4"`) |

---

## 2. Normalization Design

- `POSTGRES_NUMERIC_OIDS` explicitly identifies numeric columns by `dataTypeID`.
- `normalizeSqlCell(value, floatTolerance, { isNumericColumn })`:
  - Applies `floatTolerance` rounding (`Math.round(n / floatTolerance) * floatTolerance`, normalizing `-0` to `0`) for `number`s and for `string`s **only when `isNumericColumn === true`** and the string matches `/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/` within `Number.MAX_SAFE_INTEGER`.
  - Preserves `TEXT`/`VARCHAR` strings like `'00123'` or `'1e-4'` verbatim.
  - Preserves `null` / `undefined` as `null`.
  - Static `expectedRows` are normalized using the same column `dataTypeID` flags from `actualRes.fields` so `expectedRows: [[80.625]]` matches `SELECT AVG(unit_price)` (`"80.6250000000000000"`).

---

## 3. Test Coverage (`tests/sql-platform.test.tsx`)

Verified: `NUMERIC` `AVG()`/`SUM()` strings within & outside `floatTolerance`, `float8` values, scientific notation (`'1.25e-3'`) on `NUMERIC` vs `TEXT`, leading-zero text ID (`'00123'` != `'123'`), and `NULL::numeric`.
