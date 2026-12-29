# Data Structures & Algorithms (`dsa`) — Assessment Strategy

## 1. Assessment Philosophy

An algorithm course cannot rely on multiple-choice recall or "pass 3 visible test cases" coding prompts. Every chapter in `dsa` evaluates three distinct competencies:

1. **Implementation Correctness:** Can the learner build the data structure or algorithm cleanly from first principles and handle boundary/edge cases?
2. **Complexity & Trade-Off Reasoning:** Can the learner derive time/space bounds, spot hidden $O(n^2)$ regressions, and justify why one structure beats another?
3. **Invariant & Failure-Mode Mastery:** Can the learner trace execution state, explain *why* an algorithm works, and diagnose subtle off-by-one, mutation, or negative-weight bugs?

All assessments run locally using Engineering Lab's existing assessment engine and Pyodide 3.12.7 sandbox—no cloud grading service or external APIs required.

---

## 2. Assessment Types Used Across Chapters

| Assessment Type | Role in `dsa` | Platform Support |
|---|---|---|
| **Algorithm Tracing (`predict-output`)** | Trace pointer updates, recursion call stacks, heap `sift_down`, DP table cells, or Dijkstra relaxations step by step. | Supported natively (`predict-output`) |
| **Complexity & Invariant Checks (`mcq`, `multi-select`)** | Evaluate $O/\Omega/\Theta$ bounds, loop invariants, greedy counterexamples, and Python built-in operation costs with non-trivial distractors. | Supported natively (`mcq`, `multi-select`) |
| **Step Ordering (`ordering`)** | Order phases of algorithms (e.g., AVL rotation steps, Kahn's topological sort, DP recurrence evaluation order). | Supported natively (`ordering`) |
| **Debugging Challenges (`debugging` / `code-challenge`)** | Diagnose and fix realistic bugs (e.g., infinite binary search loop, shallow-copy DP row bug, Dijkstra on negative weights, hash-table tombstone bug). | Supported natively |
| **From-Scratch Code Challenges (`code-challenge`)** | Implement data structures (`DynamicArray`, `HashMap`, `MinHeap`, `Trie`, `DisjointSet`) and algorithms with hidden edge-case & stress tests. | Supported natively (`code-challenge` + Pyodide test harness) |
| **Written Reasoning (`short-answer` / rubric)** | Explain *why* an invariant holds, why greedy fails on a given input, or why a time/space trade-off was chosen. | Supported natively |
| **Mastery Challenge (`masteryChallenge`)** | End-of-chapter multi-constraint synthesis problem combining implementation, edge cases, and complexity constraints. | Supported natively |

---

## 3. Seven-Stage Problem Progression

Every module and chapter sequences practice along a consistent seven-stage ladder:

1. **Understand & Trace:** Dry-run the algorithm on small, adversarial inputs (empty, single-element, duplicates, already sorted, reverse sorted).
2. **Basic From-Scratch Implementation:** Implement the core data structure or algorithm cleanly without library shortcuts.
3. **Standard Application:** Apply the structure/algorithm to a canonical problem.
4. **Pattern Recognition:** Identify which pattern (e.g., monotonic stack vs. sliding window vs. binary search on answer) fits an unlabelled problem.
5. **Multi-Concept Synthesis:** Combine 2+ structures (e.g., HashMap + Doubly Linked List for LRU Cache; Graph + Heap for Dijkstra; Trie + DFS for word search).
6. **Optimization & Complexity Improvement:** Refactor a working $O(n^2)$ or $O(n^2)$ space solution down to $O(n \log n)$ / $O(n)$ or $O(1)$ space, verified by size-scaled tests.
7. **Independent Challenge:** Solve an unfamiliar, multi-constraint problem with explicit edge-case and complexity reasoning.

---

## 4. Preventing Library-Shortcut Bypass & Enforcing Complexity

- **From-Scratch Chapters:** Test harnesses for `DynamicArray`, `LinkedList`, `HashMap`, `MinHeap`, `Trie`, `FenwickTree`, `SegmentTree`, and `DisjointSet` inspect behavioral invariants (e.g., capacity growth, collision probing, heap array layout) rather than allowing trivial wrappers around `list`, `dict`, or `heapq` when the learning objective is internal mechanics.
- **Complexity Enforcement:** Where $O(n \log n)$ or $O(n)$ is required, test suites include scaled inputs ($N = 10^4$–$10^5$) within Pyodide execution budgets so quadratic solutions fail deterministically.
- **Edge-Case Suites:** Every coding challenge tests empty inputs, size-1 inputs, duplicate keys, disconnected graphs, negative values (where applicable), and cyclic inputs.

---

## 5. Cumulative Assessments & Integrated Capstone

### Module-Boundary Cumulative Checks
At the end of Modules 3, 5, 7, and 9, cumulative problem-solving assessments require choosing between competing approaches *without* telling the learner which chapter's technique applies:
- **Checkpoint A (Modules 1–3):** Linear structures vs. Hashing vs. Python built-in trade-offs.
- **Checkpoint B (Modules 4–5):** Binary search on answer space vs. Sorting vs. Backtracking with pruning.
- **Checkpoint C (Modules 6–7):** Trees, Heaps, Tries, DSU, BFS/DFS, Shortest Paths, MSTs.
- **Checkpoint D (Modules 8–10):** Greedy vs. DP vs. Bitmask/Graph modeling + String algorithms.

### Final Capstone (`dsa-capstone` — 5.0h)
Learners build an **Algorithmic Route, Index & Dependency Engine** in Python with five verified subsystems:
1. **Prefix Index:** `Trie` + `MinHeap` for frequency-ranked top-$k$ autocomplete.
2. **Query Cache:** `LRUCache` (Doubly Linked List + Hash Map) with $O(1)$ `get`/`put`.
3. **Dependency Planner:** Directed graph cycle detector + Kahn's topological build order.
4. **Weighted Router & Clusterer:** Dijkstra shortest-path solver + `DisjointSet` connectivity tracker.
5. **Empirical Benchmark Report:** Timing comparison of naive vs. indexed/cached paths across increasing input sizes.
