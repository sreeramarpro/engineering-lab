# SQL Workspace UX Review

**Component:** `src/components/lab/SqlLab.tsx`, `SqlResultsGrid.tsx`, `SqlSchemaBrowser.tsx`, `SqlSandboxPageClient.tsx`

---

## 1. Learner Workflow & Ergonomics

- **Editor Space:** Uses `@codemirror/lang-sql` with `PostgreSQL` dialect, line numbers, active-line highlighting, bracket matching, and `Ctrl+Enter` / `Cmd+Enter` execution shortcut.
- **Toolbar Clarity:** Single top toolbar shows storage mode badge (`memory:// exercise` vs `idb:// sandbox`), live runtime status (`SQL idle`, `Starting PostgreSQL WASM…`, `PostgreSQL ready`, `Running SQL…`), primary `Run SQL (Ctrl+Enter)` action (swaps to `Stop` when busy), and `Reset DB`.
- **Schema Exploration:** Collapsible `SqlSchemaBrowser` lists tables, column types, `NOT NULL`, `PK`, `FK→table`, and indexes, with a 1-click `Preview` (`SELECT * FROM <table> LIMIT 10;`) button.
- **Results & Errors:** `SqlResultsGrid` uses a sticky header, horizontal scroll container (`max-w-full overflow-auto`), `NULL` pill badges, duration readout, and a `role="status"` truncation warning when rows exceed `500`. PostgreSQL syntax and constraint errors render in a `role="alert"` banner without clearing the learner's SQL.

---

## 2. Responsive & Accessibility Findings

- Tested in Chromium at desktop (`1280x900`) and narrow mobile (`390x844`):
  - Zero horizontal page overflow (`<main>` fits within viewport).
  - Editor (`315.3px` wide at `390px` viewport) and `Run SQL` button remain reachable and legible.
  - Controls use semantic `<button type="button">`, `aria-pressed`, `role="alert"`, `role="status"`, `<caption className="sr-only">`, and `<th scope="col">`.

---

## 3. P3 Polish Items Deferred

- **P3-1:** Add an explicit `Refresh Schema` button inside `SqlSchemaBrowser` header for learners who run DDL outside `SqlLab` or want manual refresh after dismissing a multi-tab warning.
- **P3-2:** Expose a subtle "Clear Draft" action alongside `Reset DB` when a learner wants to revert editor text to `starterSql` independently of database state.
