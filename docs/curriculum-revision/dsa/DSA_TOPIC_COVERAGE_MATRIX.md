# Data Structures & Algorithms (`dsa`) — Topic Coverage Matrix

This matrix maps every requested curriculum topic (Parts I–X) to where it is **Introduced**, **Practised**, and **Assessed**, and documents any intentionally excluded or deferred topics.

---

## 1. Requested Topic Coverage Mapping

| Part | Topic | Introduced In | Practised In | Assessed In | Notes |
|---|---|---|---|---|---|
| **I** | What algorithms are & reasoning about them | `dsa-01` | `dsa-01` | `dsa-01` | Formal pre/postconditions & termination |
| **I** | Problem decomposition & computational thinking | `dsa-01` | `dsa-01`, `dsa-13`, `dsa-28` | `dsa-01`, `dsa-capstone` | Reinforced across all modules |
| **I** | Correctness, invariants & proof intuition | `dsa-01` | `dsa-01`, `dsa-09`, `dsa-22` | `dsa-01`, `dsa-09`, `dsa-22` | Loop invariants + greedy exchange arguments |
| **I** | Time & space complexity; $O$, $\Omega$, $\Theta$ | `dsa-02` | `dsa-02`, `dsa-03` | `dsa-02`, `dsa-03` | Formal definitions + exact step counting |
| **I** | Best, average & worst-case analysis | `dsa-02` | `dsa-02`, `dsa-07`, `dsa-10` | `dsa-02`, `dsa-10` | Quicksort & hash table worst-case traps |
| **I** | Recurrence relations & amortized analysis | `dsa-03` | `dsa-03`, `dsa-04`, `dsa-10`, `dsa-20` | `dsa-03`, `dsa-04` | Dynamic array resizing & DSU |
| **I** | Empirical performance & Python implementation costs | `dsa-02`, `dsa-03` | `dsa-02`, `dsa-03`, `dsa-capstone` | `dsa-02`, `dsa-03` | `time.perf_counter`, `list`/`dict`/`str` costs |
| **II** | Arrays, dynamic arrays, strings & 2D matrices | `dsa-04` | `dsa-04`, `dsa-12` | `dsa-04`, `dsa-12` | Manual `DynamicArray` + in-place matrix ops |
| **II** | Linked lists: singly, doubly & circular | `dsa-05` | `dsa-05`, `dsa-08` | `dsa-05`, `dsa-08` | Sentinel nodes, Floyd's cycle, LRU Cache |
| **II** | Stacks, queues, deques & monotonic structures | `dsa-06` | `dsa-06`, `dsa-13`, `dsa-15` | `dsa-06` | Ring buffer, `deque`, monotonic stack/deque |
| **III** | Hash functions, collisions, chaining & open addressing | `dsa-07` | `dsa-07` | `dsa-07` | Built from scratch in Python |
| **III** | Sets, dictionaries, frequency & lookup patterns | `dsa-07`, `dsa-08` | `dsa-08`, `dsa-12` | `dsa-08` | Python `dict`/`set` internals + LRU Cache |
| **IV** | Linear search, binary search & answer spaces | `dsa-09` | `dsa-09`, `dsa-25` | `dsa-09` | `lo <= hi` vs `lo < hi` invariants + parametric search |
| **IV** | Bubble, selection, insertion, merge, quicksort | `dsa-10` | `dsa-10` | `dsa-10` | Stability, Lomuto/Hoare, Quickselect |
| **IV** | Heap sort, counting sort, radix sort & trade-offs | `dsa-11` | `dsa-11`, `dsa-17` | `dsa-11` | $\Omega(n \log n)$ lower bound + Timsort overview |
| **V** | Recursive thinking, call stacks & divide and conquer | `dsa-13` | `dsa-13`, `dsa-15` | `dsa-13` | Explicit-stack conversion + inversions |
| **V** | Backtracking, permutations, combinations, subsets, pruning | `dsa-14` | `dsa-14` | `dsa-14` | Choose-explore-unchoose + constraint solving |
| **VI** | Binary trees, traversals, construction & LCA | `dsa-15` | `dsa-15`, `dsa-26` | `dsa-15` | Recursive/iterative traversals + reconstruction |
| **VI** | BSTs & balanced tree concepts (AVL, Red-Black) | `dsa-16` | `dsa-16` | `dsa-16` | BST delete, AVL rotations, RB invariants |
| **VI** | Heaps & priority queues | `dsa-17` | `dsa-17`, `dsa-21`, `dsa-22` | `dsa-17`, `dsa-21` | `MinHeap`, `heapify`, `heapq`, Top-K |
| **VI** | Tries, Fenwick Trees & Segment Trees | `dsa-18` | `dsa-18`, `dsa-capstone` | `dsa-18` | Prefix search + dynamic range queries |
| **VII** | Graph representations, BFS, DFS & components | `dsa-19` | `dsa-19`, `dsa-20` | `dsa-19` | Adj list/matrix, multi-source BFS, bipartite |
| **VII** | Cycle detection, topological sort & Union-Find (DSU) | `dsa-20` | `dsa-20`, `dsa-21`, `dsa-capstone` | `dsa-20` | Kahn's, 3-color DFS, DSU path compression/rank |
| **VII** | Shortest paths (Dijkstra, Bellman-Ford) & MST (Prim, Kruskal) | `dsa-21` | `dsa-21`, `dsa-capstone` | `dsa-21` | Negative-edge traps + cut property |
| **VIII** | Two pointers, sliding window, prefix sums, difference arrays | `dsa-12` | `dsa-12`, `dsa-18` | `dsa-12` | Fixed/variable windows + 2D prefix sums |
| **VIII** | Greedy algorithms, intervals & sweep-line | `dsa-22` | `dsa-22` | `dsa-22` | Exchange arguments & counterexamples |
| **VIII** | Bit manipulation & math/combinatorial techniques | `dsa-23` | `dsa-23`, `dsa-26` | `dsa-23` | Masks, XOR, GCD, Sieve, fast mod-pow |
| **IX** | DP foundations: memoization, tabulation, 1D DP, space opt | `dsa-24` | `dsa-24`, `dsa-25` | `dsa-24` | State/transition design vs. greedy |
| **IX** | 2D DP: Knapsack, LCS, LIS, Grid DP | `dsa-25` | `dsa-25` | `dsa-25` | 0/1 vs. unbounded, patience sorting LIS |
| **IX** | Structural DP: Partition, Interval, Tree & Bitmask DP | `dsa-26` | `dsa-26` | `dsa-26` | Subtree DP, subset bitmasks, when not to use DP |
| **X** | String algorithms (KMP, Rabin-Karp) & advanced graphs/trees | `dsa-27` | `dsa-27` | `dsa-27` | Failure function, rolling hash, Floyd-Warshall, SCC, binary lifting |
| **X** | Randomized algorithms, algorithm selection & trade-off synthesis | `dsa-28` | `dsa-28`, `dsa-capstone` | `dsa-28`, `dsa-capstone` | Reservoir sampling, Bloom filter, trade-off matrix |

---

## 2. Intentionally Excluded or Scoped-Down Topics (and Rationale)

| Topic | Decision | Rationale |
|---|---|---|
| **Full Red-Black Tree deletion implementation** | Conceptual invariants + rotation mechanics in `dsa-15` (full deletion excluded) | Full 6-case RB deletion consumes 6–8 hours of mechanical pointer casework with low pedagogical return compared to understanding rotations, AVL balancing, and RB invariants. |
| **Network Flow (Ford-Fulkerson / Dinic), Bipartite Matching, Suffix Automata/Trees** | Excluded from core 28 chapters | Specialized competitive-programming topics that go beyond foundational-to-advanced engineering & internship depth; can be added later as an optional extension module without disrupting `dsa-01`–`dsa-28`. |
| **Persistent Segment Trees, Heavy-Light Decomposition (HLD), Treaps/Splay Trees** | Excluded | High implementation complexity with narrow practical return at this tier; Fenwick Trees, standard Segment Trees, and AVL/RB concepts provide stronger conceptual coverage. |
| **Parallel / Distributed Algorithms** | Excluded | Covered conceptually at the OS/concurrency layer in `cs` (*Computer Science Fundamentals*); `dsa` focuses on sequential & algorithmic complexity. |
