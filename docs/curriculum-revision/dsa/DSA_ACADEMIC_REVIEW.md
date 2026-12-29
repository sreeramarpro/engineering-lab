# Data Structures & Algorithms (`dsa`) — Independent Academic Review

**Reviewer Role:** Independent Pedagogical & Curriculum Audit (`pedagogical-reviewer`)  
**Scope:** `DSA_ACADEMIC_BLUEPRINT.md`, `DSA_CHAPTER_CATALOG.md`, `DSA_TOPIC_COVERAGE_MATRIX.md`, `DSA_ASSESSMENT_STRATEGY.md`

---

## 1. Overall Assessment

The proposed 28-chapter + 1-capstone (**96-hour**) standalone **Data Structures & Algorithms** curriculum is academically rigorous, avoids pattern-memorization shortcuts, enforces first-principles Python implementations before built-ins, and maintains clean scope boundaries with `python` and `cs`.

---

## 2. Prioritized Findings & Resolutions

### P1 (High) — Prerequisite Inversion: Fenwick/Segment Trees Before Prefix Sums & Difference Arrays
- **Location:** `DSA_CHAPTER_CATALOG.md` (`dsa-17` vs. `dsa-21`)
- **Issue:** `dsa-17` introduced Fenwick Trees (dynamic prefix sums) and Segment Trees (dynamic range queries) before `dsa-21` taught static Prefix Sums and Difference Arrays.
- **Why it harms learning:** Fenwick and Segment Trees exist specifically to overcome the $O(n)$ update limitation of static Prefix Sums and Difference Arrays. Teaching the dynamic tree generalization before the static array baseline reverses the motivation.
- **Resolution (Applied):** Moved **Two Pointers, Sliding Window, Prefix Sums & Difference Arrays** to **`dsa-12`** (Module 4, immediately after Arrays, Hashing, Binary Search, and Sorting), and shifted Recursion/Backtracking (`dsa-13`–`dsa-14`), Trees (`dsa-15`–`dsa-18`, with Tries/Fenwick/Segment Trees at `dsa-18`), and Graphs (`dsa-19`–`dsa-21`). `dsa-18` now explicitly lists `dsa-12` as a prerequisite.

### P1 (High) — Late Placement of Fundamental Linear Problem-Solving Patterns
- **Location:** `DSA_CHAPTER_CATALOG.md` (former Module 8 `dsa-21`)
- **Issue:** Two pointers and sliding window were placed after Trees, Heaps, Tries, Segment Trees, Shortest Paths, and MSTs.
- **Why it harms learning:** Two pointers and sliding window are core linear-array/string reasoning tools that strengthen loop-invariant practice early and prepare learners for partitioning, merging, and monotonic-deque problems.
- **Resolution (Applied):** Moving this chapter to `dsa-12` places linear problem-solving patterns immediately after Arrays/Hashing/Binary Search/Sorting.

### P2 (Medium) — Empirical Benchmarking Noise in Pyodide (`time.perf_counter`)
- **Location:** `DSA_ASSESSMENT_STRATEGY.md` & `DSA_CHAPTER_CATALOG.md` (`dsa-02`, `dsa-capstone`)
- **Issue:** Wall-clock `time.perf_counter` measurements in browser-hosted WebAssembly (Pyodide) can exhibit GC/JIT jitter on small inputs.
- **Why it harms learning:** Learners may misinterpret WebAssembly timing noise as asymptotic behaviour if wall-clock timing is used alone.
- **Resolution (Documented):** Empirical experiments in `dsa-02` and `dsa-capstone` must pair wall-clock timings with deterministic operation counters (comparisons, swaps, probes, or node visits) and sufficiently separated input sizes ($N = 10^2, 10^3, 10^4$).

### P3 (Polish) — Redundancy Check with `python` and `cs`
- **Verification:** `python` teaches syntax, OOP, and basic recursion; `cs` teaches hardware caches, OS concurrency, and introductory Big-O; `dsa` focuses on invariants, from-scratch structure implementation, algorithm design, and complexity trade-offs. No material duplication remains.

---

## 3. Unresolved Academic Decisions for Future Chapter-Spec Phase

1. **Optional Competitive/Extension Topics:** Network Flow (Ford-Fulkerson / Dinic) and Suffix Automata are excluded from the 28-chapter core; decide later whether to offer an optional post-capstone extension module.
2. **Exact Stress-Test Thresholds:** Calibrate Pyodide timeout/input-size thresholds ($N$) per challenge during chapter-spec authoring so $O(n \log n)$ solutions pass with comfortable margin while $O(n^2)$ solutions fail deterministically.
