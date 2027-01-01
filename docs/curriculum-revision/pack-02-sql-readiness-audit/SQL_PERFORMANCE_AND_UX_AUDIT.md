# SQL Performance & UX Audit (Audit H)

**Sources Inspected:** `src/components/lab/SqlLab.tsx`, `SqlResultsGrid.tsx`, `SqlSchemaBrowser.tsx`, `SqlSandboxPageClient.tsx`  
**Live Environment Observed:** `http://localhost:3005/sql-lab` in Chromium (`1280x900` desktop & `390x844` mobile)

---

## 1. Learner Experience & Performance (`4 / 5`)

### Observed Strengths
- **Editor:** CodeMirror 6 (`@codemirror/lang-sql` PostgreSQL dialect) with line numbers, bracket matching, `Ctrl+Enter` execution, and clean syntax error recovery without clearing editor text.
- **Results Grid:** Sticky header, horizontal scroll container, distinct `NULL` pill badges, millisecond duration readout (`1.8–14.4 ms` on `commerce-orders-v1`), and `500`-row truncation cap (`role="status"` banner) preventing DOM freezes on large queries.
- **Schema Explorer:** Collapsible per-table inspector showing column types, `NOT NULL`, `PK`, `FK→table`, indexes, and 1-click `Preview` (`LIMIT 10`).
- **Accessibility & Responsive Layout:** Verified `0` horizontal page overflow at `390x844` (`<main>` width `380px`), `aria-pressed` mode toggles, `role="alert"` errors, `<caption className="sr-only">`, and `<th scope="col">`.

### Usability & Performance Limitations (P3 / P2)
- **F-09 (P3):** `SqlSchemaBrowser` has no manual `Refresh Schema` button, and `SqlLab` has no `Revert to Starter SQL` button (learners must manually select-all and delete or `Reset DB` only resets database state).
- **Large Result Serialization:** Worker-to-main-thread `postMessage` serializes up to 500 rows; very wide text columns (`max-w-[280px] truncate`) stay readable in the grid, though full-cell inspection relies on hover `title`.
- **Memory Growth:** Long sessions with large temporary tables in `memory://` or `idb://` rely on `Reset DB` or the `60_000 ms` idle worker release when navigating away.
