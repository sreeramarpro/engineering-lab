# Data Structures & Algorithms (`dsa`) — Chapter Catalog

This catalog defines the 28 planned chapters and integrated capstone for the standalone **Data Structures & Algorithms** Book.

---

## Module 1: Algorithmic Foundations & Complexity Reasoning (8.5h)

### `dsa-01` — Algorithms, Invariants & Correctness Reasoning (2.5h · Foundational)
- **Prerequisites:** `python`
- **Topics:** Algorithm contracts (preconditions, postconditions, termination), problem decomposition, loop invariants (initialization, maintenance, termination), proof by contradiction and induction intuition, counterexample construction.
- **Practical & Assessment:** Trace invariants across iterative loops, identify broken invariants in buggy code, write formal pre/postconditions and edge-case tests.

### `dsa-02` — Asymptotic Analysis & Empirical Performance (3.0h · Foundational)
- **Prerequisites:** `dsa-01`
- **Topics:** Exact step counting, $O$, $\Omega$, $\Theta$ definitions, best/average/worst-case analysis, complexity hierarchy ($O(1)$ through $O(n!)$), empirical benchmarking with `time.perf_counter`, constant factors and Python object/dispatch overhead.
- **Practical & Assessment:** Derive tight bounds for nested/dependent loops, benchmark $O(n^2)$ vs. $O(n \log n)$ vs. $O(n)$ implementations empirically, diagnose why an asymptotically faster algorithm can lose at small $N$.

### `dsa-03` — Recurrence Relations, Amortized Analysis & Python Costs (3.0h · Foundational)
- **Prerequisites:** `dsa-02`
- **Topics:** Recurrence relations, recursion-tree method, substitution/Master Theorem intuition, amortized analysis (aggregate, accounting, potential methods), and Python built-in complexity (`list`, `dict`, `set`, `str` concatenation/slicing).
- **Practical & Assessment:** Solve recurrences ($T(n) = 2T(n/2) + n$, $T(n) = T(n-1) + n$, etc.), eliminate hidden $O(n^2)$ Python string/list anti-patterns.

---

## Module 2: Linear Data Structures (9.5h)

### `dsa-04` — Static/Dynamic Arrays, Strings & 2D Matrices (3.0h · Foundational)
- **Prerequisites:** `dsa-03`
- **Topics:** Contiguous memory layout, implementing a capacity-doubling `DynamicArray` in Python, amortized $O(1)$ append and $O(n)$ mid-insert/delete, string immutability and builder patterns, 2D matrix traversal (spiral, diagonal, in-place transpose/rotate).
- **Practical & Assessment:** Implement `DynamicArray` with resize & shrink thresholds; solve in-place array/matrix manipulation challenges with $O(1)$ auxiliary space.

### `dsa-05` — Linked Lists: Singly, Doubly & Circular (3.0h · Foundational)
- **Prerequisites:** `dsa-04`
- **Topics:** Node references, sentinel/dummy head & tail nodes, singly, doubly, and circular linked lists from scratch, in-place reversal, fast/slow pointers, Floyd's cycle detection & cycle entry proof, array vs. linked-list trade-offs.
- **Practical & Assessment:** Implement `SinglyLinkedList` and `DoublyLinkedList`, debug pointer-corruption bugs, solve merge/reorder/cycle problems.

### `dsa-06` — Stacks, Queues, Deques & Monotonic Structures (3.5h · Foundational → Intermediate)
- **Prerequisites:** `dsa-05`
- **Topics:** Stack & Queue ADTs, array-backed & linked-list-backed implementations, circular ring buffer, `collections.deque` block-linked internals, monotonic increasing/decreasing stacks (next greater element, histogram area), monotonic deques (sliding window max).
- **Practical & Assessment:** Implement a fixed-capacity ring buffer `Queue` and a `MinStack`; solve monotonic stack/deque problems in $O(n)$ time.

---

## Module 3: Hash-Based Structures (6.0h)

### `dsa-07` — Hash Functions, Collisions & Hash Tables (3.5h · Intermediate)
- **Prerequisites:** `dsa-04`, `dsa-06`
- **Topics:** Hash function properties, Python `__hash__` / `__eq__` contract, load factor & dynamic resizing, separate chaining vs. open addressing (linear/quadratic probing, tombstones), Python `dict`/`set` compact hash table internals, hash flooding / worst-case $O(n)$.
- **Practical & Assessment:** Implement `HashMap` from scratch using both chaining and open addressing; measure probe lengths under varying load factors.

### `dsa-08` — Hashing Patterns: Frequency Maps, Sets & Lookup Design (2.5h · Intermediate)
- **Prerequisites:** `dsa-07`
- **Topics:** Frequency counting, two-sum/complement lookups, anagram/signature grouping, prefix-sum + hash map, designing $O(1)$ composite structures (LRU Cache with doubly linked list + hash map, randomized $O(1)$ insert/delete/getRandom).
- **Practical & Assessment:** Implement an `LRUCache` from scratch without `OrderedDict`, then compare with `collections.OrderedDict`.

---

## Module 4: Searching, Sorting & Linear Patterns (12.5h)

### `dsa-09` — Linear Search, Binary Search & Search on Answer Spaces (3.0h · Intermediate)
- **Prerequisites:** `dsa-04`
- **Topics:** Linear vs. binary search, loop invariants (`lo <= hi` vs. `lo < hi`), overflow-safe midpoint habit, lower/upper bound, rotated sorted arrays, and **binary search on monotonic answer spaces** (parametric optimization).
- **Practical & Assessment:** Implement `lower_bound` / `upper_bound` without `bisect`; solve capacity/allocation answer-space problems.

### `dsa-10` — Elementary & Divide-and-Conquer Sorting (3.5h · Intermediate)
- **Prerequisites:** `dsa-03`, `dsa-09`
- **Topics:** Stability, in-place vs. auxiliary space, adaptive sorts; bubble, selection, insertion sort; merge sort (top-down & bottom-up), quicksort (Lomuto vs. Hoare, pivot choice, randomized pivot, 3-way Dutch national flag), Quickselect ($O(n)$ expected).
- **Practical & Assessment:** Implement Merge Sort, Randomized Quicksort, and Quickselect; analyze worst-case inputs and stability preservation.

### `dsa-11` — Heap Sort, Linear-Time Sorts & Sorting Trade-Offs (3.0h · Intermediate)
- **Prerequisites:** `dsa-10`
- **Topics:** Information-theoretic $\Omega(n \log n)$ comparison lower bound, heap sort (in-place $O(n \log n)$, unstable), counting sort, LSD radix sort, bucket sort, Python Timsort overview, and custom comparator/key sorting in problem-solving.
- **Practical & Assessment:** Implement Counting Sort and Radix Sort; choose and justify sorting algorithms for constrained memory/key-range scenarios.

---

### `dsa-12` — Two Pointers, Sliding Window, Prefix Sums & Difference Arrays (3.0h · Intermediate)
- **Prerequisites:** `dsa-08`, `dsa-09`
- **Topics:** Opposite-direction & same-direction two pointers, fixed & variable sliding windows with invariant tracking, 1D/2D prefix sums, difference arrays for $O(1)$ batch range updates.
- **Practical & Assessment:** Solve variable sliding window and 2D prefix-sum problems cleanly without off-by-one errors.

---

## Module 5: Recursion, Divide & Conquer & Backtracking (6.5h)

### `dsa-13` — Recursive Thinking, Call Stacks & Divide and Conquer (3.0h · Intermediate)
- **Prerequisites:** `dsa-06`, `dsa-10`
- **Topics:** Call stack mechanics, base cases and inductive leap, Python recursion limit, converting recursion to explicit stacks, divide-and-conquer patterns (fast exponentiation, inversion counting via merge sort, divide-and-conquer max subarray).
- **Practical & Assessment:** Trace stack frames manually, convert recursive DFS/traversal to iterative stack form, implement $O(n \log n)$ inversion counter.

### `dsa-14` — Backtracking, State-Space Exploration & Pruning (3.5h · Intermediate)
- **Prerequisites:** `dsa-13`
- **Topics:** State-space trees, choose–explore–unchoose template, subsets, permutations, combinations (with duplicate handling), constraint satisfaction (N-Queens, grid word search, Sudoku), pruning and early termination.
- **Practical & Assessment:** Implement backtracking solvers with explicit pruning; analyze branching factors and worst-case state counts.

---

## Module 6: Trees & Hierarchical Structures (13.5h)

### `dsa-15` — Binary Trees, Traversals & Tree Construction (3.5h · Intermediate)
- **Prerequisites:** `dsa-06`, `dsa-13`
- **Topics:** Tree terminology (root, height, depth, diameter, full/complete/perfect), recursive & iterative preorder/inorder/postorder, BFS level-order, tree serialization/reconstruction (preorder + inorder), Lowest Common Ancestor (LCA).
- **Practical & Assessment:** Implement iterative postorder & level-order variants; solve diameter, path-sum, and LCA problems.

### `dsa-16` — Binary Search Trees & Balanced Tree Concepts (3.5h · Intermediate → Advanced)
- **Prerequisites:** `dsa-15`
- **Topics:** BST invariant, search/insert/delete (0, 1, 2 children), skew degeneration ($O(n)$), left/right rotations, AVL trees (balance factor, LL/RR/LR/RL rotations), Red-Black tree invariants and why balanced trees guarantee $O(\log n)$ height.
- **Practical & Assessment:** Implement BST insert/delete/validate; implement AVL rotations and verify balance invariants on skewed insertion sequences.

### `dsa-17` — Heaps, Priority Queues & Top-K Patterns (3.0h · Intermediate)
- **Prerequisites:** `dsa-11`, `dsa-15`
- **Topics:** Complete binary tree array indexing, `sift_up` / `sift_down`, Floyd's $O(n)$ `heapify`, min-heap vs. max-heap, Python `heapq` conventions, Top-K problems, $k$-way sorted merge, two-heaps streaming median.
- **Practical & Assessment:** Implement `MinHeap` from scratch with `heapify`; solve streaming median and $k$-way merge challenges.

### `dsa-18` — Tries & Range-Query Structures (3.5h · Advanced)
- **Prerequisites:** `dsa-07`, `dsa-12`, `dsa-16`
- **Topics:** Prefix trees (Trie) for prefix search, autocomplete, wildcard matching, and memory trade-offs; Fenwick Tree (Binary Indexed Tree) for $O(\log n)$ prefix sums & point updates; Segment Tree for associative range queries & lazy propagation concept.
- **Practical & Assessment:** Implement `Trie`, `FenwickTree`, and `SegmentTree`; compare static prefix sums vs. Fenwick vs. Segment Tree under dynamic updates.

---

## Module 7: Graphs (11.0h)

### `dsa-19` — Graph Representations, BFS, DFS & Connectivity (3.5h · Intermediate)
- **Prerequisites:** `dsa-06`, `dsa-15`
- **Topics:** Directed/undirected, weighted/unweighted, dense vs. sparse graphs, adjacency list vs. matrix vs. edge list, BFS (unweighted shortest path, multi-source BFS, bipartite testing), DFS (connected components, grid flood-fill).
- **Practical & Assessment:** Implement graph representations and BFS/DFS; model grid and state-transition problems as graphs.

### `dsa-20` — Cycles, Topological Sort & Disjoint Set Union (3.5h · Intermediate → Advanced)
- **Prerequisites:** `dsa-19`
- **Topics:** Cycle detection in undirected (parent tracking) and directed graphs (3-color DFS), DAGs & topological sorting (Kahn's BFS & DFS postorder), Disjoint Set Union (Union-Find) with path compression and union by rank/size ($O(\alpha(n))$ amortized).
- **Practical & Assessment:** Implement `DisjointSet` with path compression + union by rank; detect dependency cycles and compute valid build orders.

### `dsa-21` — Shortest Paths & Minimum Spanning Trees (4.0h · Advanced)
- **Prerequisites:** `dsa-17`, `dsa-20`
- **Topics:** Edge relaxation, Dijkstra's algorithm (heap-based, non-negative weights, lazy deletion, why negative weights break Dijkstra), Bellman-Ford (negative weights & negative-cycle detection), Minimum Spanning Trees via Kruskal (DSU) and Prim (heap) + cut property.
- **Practical & Assessment:** Implement Dijkstra, Bellman-Ford, Kruskal, and Prim; diagnose negative-edge traps and justify MST vs. shortest-path tree differences.

---

## Module 8: Greedy, Intervals & Bit/Math Techniques (5.5h)

### `dsa-22` — Greedy Algorithms, Intervals & Sweep-Line Techniques (3.0h · Intermediate → Advanced)
- **Prerequisites:** `dsa-10`, `dsa-17`
- **Topics:** Greedy choice property, proving greedy correctness via exchange arguments, constructing counterexamples where greedy fails, interval scheduling/merging/partitioning, sweep-line event sorting.
- **Practical & Assessment:** Solve interval and sweep-line problems; write/select counterexamples disproving flawed greedy heuristics.

### `dsa-23` — Bit Manipulation & Mathematical Techniques (2.5h · Intermediate)
- **Prerequisites:** `dsa-03`
- **Topics:** Bitwise operators (`&`, `|`, `^`, `~`, `<<`, `>>`), bitmasks, single-number XOR properties, Kernighan's bit count, GCD/Euclidean algorithm, Sieve of Eratosthenes, fast modular exponentiation, modular combinatorics.
- **Practical & Assessment:** Implement bitmask subset iteration and fast modular power; solve parity, sieve, and prime-factorization problems.

---

## Module 9: Dynamic Programming (11.5h)

### `dsa-24` — DP Foundations: Overlapping Subproblems, Memoization & Tabulation (3.5h · Intermediate → Advanced)
- **Prerequisites:** `dsa-13`, `dsa-22`
- **Topics:** Optimal substructure + overlapping subproblems, top-down memoization (`@lru_cache` / explicit dict) vs. bottom-up tabulation, state design, transition derivation, base cases, 1D DP, rolling-variable $O(1)$ space optimization.
- **Practical & Assessment:** Convert exponential recursion to memoized and bottom-up DP; contrast greedy failure vs. DP success on coin-change variants.

### `dsa-25` — Classic 2D DP: Knapsack, Subsequences & Grid Problems (4.0h · Advanced)
- **Prerequisites:** `dsa-24`
- **Topics:** 0/1 Knapsack vs. Unbounded Knapsack (and why 1D loop direction differs!), Longest Common Subsequence (LCS), Edit Distance, Longest Increasing Subsequence ($O(n^2)$ DP and $O(n \log n)$ patience-sorting binary search), 2D Grid DP & path reconstruction.
- **Practical & Assessment:** Implement Knapsack, LCS, Edit Distance, and $O(n \log n)$ LIS; reconstruct optimal solutions from DP tables.

### `dsa-26` — Structural DP: Partition, Interval, Tree & Bitmask DP (4.0h · Advanced)
- **Prerequisites:** `dsa-15`, `dsa-23`, `dsa-25`
- **Topics:** Partition & interval DP (palindrome partitioning, burst balloons / matrix chain intuition), Tree DP (subtree aggregation, House Robber III, rerooting intuition), Bitmask DP for small-$N$ subset states (TSP / task assignment), knowing when *not* to use DP.
- **Practical & Assessment:** Solve interval, tree, and bitmask DP problems; explain state-space bounds ($O(2^n \cdot n)$ vs. $O(n^2)$).

---

## Module 10: Advanced Problem-Solving & Integration (6.5h)

### `dsa-27` — String Algorithms & Advanced Graph/Tree Techniques (3.5h · Advanced)
- **Prerequisites:** `dsa-07`, `dsa-18`, `dsa-21`
- **Topics:** Exact string matching via KMP (LPS / failure function) and Rabin-Karp (rolling hash + collision verification), Floyd-Warshall all-pairs shortest paths, Strongly Connected Components (Kosaraju/Tarjan intuition), and binary lifting for $O(\log n)$ tree ancestor / LCA queries.
- **Practical & Assessment:** Implement KMP LPS array + matcher and Floyd-Warshall; verify rolling-hash collision handling.

### `dsa-28` — Randomized Algorithms, Algorithm Selection & Trade-Off Synthesis (3.0h · Advanced)
- **Prerequisites:** `dsa-21`, `dsa-26`, `dsa-27`
- **Topics:** Las Vegas vs. Monte Carlo algorithms (Randomized Quickselect, Reservoir Sampling, Bloom filter intuition), multi-constraint algorithm selection, time/memory/engineering-complexity trade-offs, systematic debugging of multi-structure solutions.
- **Practical & Assessment:** Implement Reservoir Sampling and a toy Bloom filter; complete a cumulative trade-off analysis across competing designs.

---

## Integrated Capstone Project (5.0h)

### `dsa-capstone` — Algorithmic Route, Index & Dependency Engine (5.0h)
- **Prerequisites:** All modules (`dsa-01` – `dsa-28`)
- **Scope:** Build and benchmark a local Python engine combining:
  1. Prefix autocomplete index (`Trie` + frequency-ranked `MinHeap` top-$k$),
  2. $O(1)$ query cache (`LRUCache` via doubly linked list + hash map),
  3. Build/task dependency planner (`Topological Sort` + cycle reporting),
  4. Weighted network router & clustering (`Dijkstra` + `DisjointSet`),
  5. Empirical complexity benchmark suite comparing naive vs. optimized components.
