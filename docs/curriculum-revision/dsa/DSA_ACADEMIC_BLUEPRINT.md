# Data Structures & Algorithms (`dsa`) — Academic Blueprint

**Book ID:** `dsa`  
**Slug:** `data-structures-and-algorithms`  
**Subject / Category:** Data Structures & Algorithms (`dsa`)  
**Distribution Model:** Standalone, independently installable & independently versioned Book (not part of any Pack)  
**Primary Implementation Language:** Python 3.12+ (target runtime: Engineering Lab Pyodide 3.12.7 + local Python)  
**Lifecycle Status:** `proposed` (unpublished; planning stage)  
**Structure:** 10 Modules · 28 Chapters + 1 Integrated Capstone Project  
**Estimated Duration:** **96 hours** (91 hours across 28 chapters + 5 hours integrated capstone)  
**Difficulty:** Foundational → Intermediate → Advanced (progressive)

---

## 1. Academic Philosophy

**Data Structures & Algorithms** is designed to build genuine algorithmic engineering capability rather than pattern-memorization for interviews.

1. **First-Principles Implementation Before Built-ins:** Learners implement dynamic arrays, linked lists, stacks, queues, hash tables, binary trees, heaps, tries, union-find, and graph/DP algorithms from scratch in Python before using `list`, `dict`, `set`, `collections.deque`, or `heapq` in production-style problems.
2. **Complexity & Correctness Together:** Every algorithm is paired with explicit loop invariants or structural invariants, edge-case analysis, and time/space complexity reasoning—never hand-waved.
3. **Why Built-ins Behave the Way They Do:** Built-in Python containers are analyzed explicitly (e.g., `list` over-allocation, `str` immutability, `dict` compact hash table probing & load factor, `heapq` min-heap array layout) so learners never hide $O(n)$ work behind innocent-looking library calls.
4. **Empirical Verification Alongside Asymptotic Proof:** Learners benchmark implementations empirically (`time.perf_counter`) to observe how asymptotic growth, constant factors, and memory overhead interact in Python.
5. **Progressive Problem-Solving Capability:** Exercises advance systematically from tracing and invariant checks to from-scratch implementation, pattern recognition, multi-concept synthesis, and complexity optimization.

---

## 2. Target Learner & Prerequisites

### Target Learner
- Engineering students, self-taught developers, and internship/entry-level candidates who can already write clean Python (functions, OOP, recursion basics, testing, exceptions) and want deep, durable mastery of data structures, algorithm design, and complexity reasoning.

### Entry Prerequisites
- **Required:** `python` (*Python Fundamentals: Engineering Edition*) — comfort with Python control flow, functions, OOP (`class`, `__init__`, dunder methods, `dataclasses`), exceptions, basic recursion, and `pytest`-style testing.
- **Recommended (Optional):** `cs` (*Computer Science Fundamentals*) for deeper hardware cache/virtual-memory intuition. *Not* required: `dsa-02` and `dsa-04` teach the memory-locality and complexity intuition needed for algorithm analysis directly.
- **Not Required:** Linux, Git, or Networking.

---

## 3. Book-Level Learning Outcomes

Upon completing this Book, a learner will be able to:

1. **Analyze & Prove Algorithm Behavior (`analyze`):** Formulate loop/structural invariants, prove termination and correctness intuitively, and derive tight worst-, average-, and amortized-case time and space bounds ($O$, $\Omega$, $\Theta$).
2. **Implement Core Data Structures from First Principles (`apply`):** Build dynamic arrays, linked lists, stacks, queues, hash tables, binary/balanced trees, heaps, tries, Fenwick/Segment trees, and Disjoint Set Union structures in Python without relying on opaque library abstractions.
3. **Select & Trade Off Python Structures (`evaluate`):** Choose between custom implementations and Python built-ins (`list`, `dict`, `set`, `deque`, `heapq`) by evaluating operation costs, memory overhead, stability, and worst-case adversarial inputs.
4. **Design Recursive, Backtracking & Divide-and-Conquer Algorithms (`create`):** Model state spaces cleanly, apply pruning, solve recurrence relations, and convert between recursive and explicit-stack formulations.
5. **Model & Solve Graph and Hierarchical Problems (`create`):** Represent real systems as trees or graphs and apply BFS, DFS, topological sort, Union-Find, Dijkstra, Bellman-Ford, Prim, and Kruskal appropriately.
6. **Recognize & Compose Algorithmic Patterns (`apply`):** Apply two pointers, sliding window, prefix sums, monotonic structures, binary search on answer spaces, greedy exchange arguments, and bit manipulation to unfamiliar problems.
7. **Formulate Dynamic Programming Solutions (`create`):** Identify optimal substructure and overlapping subproblems across 1D, 2D, knapsack, subsequence, interval, tree, and bitmask DP—and recognize when DP is inferior to greedy or graph approaches.
8. **Synthesize Multi-Structure Engineering Solutions (`create`):** Design, test, benchmark, and justify a cohesive multi-component algorithmic engine integrating multiple data structures and complexity guarantees.

---

## 4. Relationship with Existing Books (Scope Boundaries)

| Book | Primary Focus | Boundary with `dsa` |
|---|---|---|
| **Python (`python`)** | Language syntax, data model, OOP, testing, exceptions, standard library | `dsa` assumes Python fluency and focuses on *algorithmic* structure, invariants, and complexity rather than teaching Python syntax or OOP basics. |
| **CS Fundamentals (`cs`)** | Computer architecture, CPU/caches, OS processes/threads/syscalls, virtual memory, complexity theory foundations | `cs` teaches *why* memory hierarchies and OS scheduling work and introduces asymptotic notation conceptually. `dsa` teaches *how to design, implement, prove, and optimize algorithms and data structures* in Python. |
| **Linux / Git / Networking** | OS tooling, version control, network protocols | Independent; none are prerequisites for `dsa`. |

---

## 5. Module & Progression Overview (28 Chapters + Capstone)

| Module | Title | Chapters | Hours | Difficulty |
|---|---|---|---:|---|
| **Module 1** | Algorithmic Foundations & Complexity Reasoning | `dsa-01` – `dsa-03` | 8.5h | Foundational |
| **Module 2** | Linear Data Structures | `dsa-04` – `dsa-06` | 9.5h | Foundational → Intermediate |
| **Module 3** | Hash-Based Structures | `dsa-07` – `dsa-08` | 6.0h | Intermediate |
| **Module 4** | Searching, Sorting & Linear Patterns | `dsa-09` – `dsa-12` | 12.5h | Intermediate |
| **Module 5** | Recursion, Divide & Conquer & Backtracking | `dsa-13` – `dsa-14` | 6.5h | Intermediate |
| **Module 6** | Trees & Hierarchical Structures | `dsa-15` – `dsa-18` | 13.5h | Intermediate → Advanced |
| **Module 7** | Graphs | `dsa-19` – `dsa-21` | 11.0h | Intermediate → Advanced |
| **Module 8** | Greedy, Intervals & Bit/Math Techniques | `dsa-22` – `dsa-23` | 5.5h | Intermediate → Advanced |
| **Module 9** | Dynamic Programming | `dsa-24` – `dsa-26` | 11.5h | Intermediate → Advanced |
| **Module 10** | Advanced Problem-Solving & Integration | `dsa-27` – `dsa-28` | 6.5h | Advanced |
| **Capstone** | Algorithmic Route, Index & Dependency Engine | `dsa-capstone` | 5.0h | Integrated Capstone |
| **Total** | | **28 Chapters + Capstone** | **96.0h** | **Foundational → Advanced** |

---

## 6. Standalone Catalogue & Future Pack Compatibility

- **No Pack Membership:** `dsa` is removed from `content/packs/programming-foundations/pack.json` and has `includedInPackIds: []`.
- **Independent Discovery & Versioning:** `dsa` appears in `/catalog` and `/catalog/books` under Upcoming Books and resolves at `/catalog/books/dsa` as a standalone Book.
- **Future Reuse:** Because Engineering Lab Packs reference Books by `bookId` without owning them, future Packs (e.g., an Algorithms / Interview Prep Pack or Backend Specialization) can reference `dsa` later without changing its ID or structure.
