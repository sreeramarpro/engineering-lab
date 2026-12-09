import { Lesson, WeeklyCSProblem } from '@/types/curriculum';

export const CS_LESSONS: Lesson[] = [
  {
    id: 'cs-01-arrays-lists',
    slug: 'arrays-and-lists',
    courseId: 'cs',
    moduleId: 'cs-core',
    moduleTitle: 'Data Structures, Algorithms & Systems',
    order: 1,
    week: 2,
    title: 'Arrays and Dynamic Lists',
    shortDescription:
      'Learn why contiguous memory enables O(1) random indexing (`base + i * stride`), how dynamic lists resize geometrically, and why `insert(0, x)` is O(n).',
    estimatedMinutes: 35,
    prerequisites: ['py-01-variables-types', 'cs-06-memory-cpu-storage'],
    relatedLessons: ['py-03-collections', 'cs-05-big-o-complexity'],
    keywords: ['array', 'dynamic array', 'contiguous', 'O(1)', 'O(n)', 'amortized', 'linked list'],
    objectives: [
      'Calculate element memory offset `base + index * element_size` for contiguous arrays.',
      'Explain how Python’s `list` (dynamic pointer array) achieves amortized O(1) `.append()`.',
      'Contrast O(1) indexing & end-append against O(n) front-insertion/deletion.',
    ],
    explanation: {
      overview: [
        'An **array** stores items side by side in a single contiguous block of RAM. Because every slot has the exact same width (e.g., 8 bytes for a 64-bit pointer in a Python `list`), finding item `i` requires zero searching: `address = base_address + i * 8`. That arithmetic takes 1 CPU step regardless of whether the array holds 10 items or 10 million!',
        'Fixed-size arrays cannot grow once allocated. A **dynamic array** (like Python `list` or C++ `std::vector`) solves this by allocating extra spare capacity and doubling/growing geometrically whenever full.',
        'Inserting or popping at the *front* (`lst.insert(0, x)`) forces every subsequent element to shift one slot right/left—costing O(n) time.',
      ],
      whyItExists:
        'Contiguous memory makes indexing instant and maximizes CPU cache locality (L1/L2 prefetching).',
      problemItSolves:
        'Combines instant random index lookup (`arr[i]`) with flexible growth (`append`).',
      definitions: [
        { term: 'Amortized O(1)', definition: 'Most `.append()` calls take 1 step; occasional resizes take O(n) steps, averaging out to O(1) per append across `n` operations.' },
      ],
      realWorldExamples: [
        'Processing a 1M-item queue using `list.pop(0)` takes minutes (O(n²)), whereas `collections.deque.popleft()` finishes in milliseconds.',
      ],
      codeExamples: [
        {
          title: 'Observing Python list over-allocation with sys.getsizeof',
          language: 'python',
          code: `import sys
arr = []
for i in range(12):
    arr.append(i)
    print(f"len={len(arr):2} bytes={sys.getsizeof(arr)}")`,
        },
      ],
      misconceptions: [
        {
          myth: 'Python `list` is a linked list.',
          reality:
            'Python `list` is a **contiguous dynamic array of object pointers** (`PyObject**`). That is why `lst[999999]` is instant O(1) while `lst.pop(0)` is slow O(n)!',
        },
      ],
    },
    internals: {
      summary:
        'CPython `PyListObject` stores `ob_item` (pointer to heap pointer array), `ob_size` (current length), and `allocated` (capacity).',
      mechanismSteps: [
        { step: 1, title: 'O(1) Address Arithmetic', detail: '`ob_item[i]` reads `*(ob_item + i)` directly.' },
        { step: 2, title: 'Geometric Growth', detail: 'When `ob_size == allocated`, CPython allocates ~1.125x larger capacity and `memcpy`s pointers.' },
      ],
      deepDiveNote:
        'Notice `sys.getsizeof(lst)` only counts the pointer array itself (8 bytes per slot on 64-bit), NOT the size of the objects pointed to.',
    },
    visualization: {
      id: 'cs-arrays-lists',
      title: 'Contiguous Array & Dynamic Resize Simulator',
      description:
        'Append and insert-at-front elements to watch contiguous slots fill, pointers shift on `insert(0)`, and capacity resize events trigger.',
      whatYouAreSeeing:
        'Contiguous memory cells (`base + i * 8`), spare capacity slots, and shift operations count.',
    },
    experiment: {
      title: 'Measure `append()` vs `insert(0)` & Inspect Allocation Jumps',
      instructions:
        'Run the experiment to watch `sys.getsizeof` jump in discrete capacity steps and compare `append` vs `insert(0)` timing.',
      runtime: 'pyodide',
      starterCode: `import sys, time

arr = []
prev_size = sys.getsizeof(arr)
for i in range(30):
    arr.append(i)
    sz = sys.getsizeof(arr)
    if sz != prev_size:
        print(f"Resized at len={len(arr):2} -> {sz} bytes")
        prev_size = sz

# Benchmark append vs insert(0)
N = 15_000
t0 = time.perf_counter()
a = []
for i in range(N): a.append(i)
t1 = time.perf_counter()
b = []
for i in range(N): b.insert(0, i)
t2 = time.perf_counter()
print(f"append x{N}: {(t1-t0)*1000:.2f}ms | insert(0) x{N}: {(t2-t1)*1000:.2f}ms")
`,
      suggestedTweaks: ['Replace `b.insert(0, i)` with `collections.deque().appendleft(i)` and compare speed!'],
      whyItHappens:
        'Every `insert(0, i)` shifts all existing pointers one slot right, summing `1 + 2 + ... + N = N*(N-1)/2` shifts!',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'cs_01_arrays.py',
        terminalCommands: ['python cs_01_arrays.py'],
        comparisonNote: 'Pointer sizes in 64-bit Windows Python are 8 bytes/slot; WASM/Pyodide uses 4 bytes/slot.',
      },
    },
    practice: [
      {
        id: 'cs01-p1',
        kind: 'mcq',
        title: 'Array Random Access Cost',
        prompt: 'Why does `my_list[500_000]` run in O(1) constant time?',
        options: [
          'Python caches the last index looked up.',
          'Elements are contiguous pointers, so `base + 500000 * stride` computes the exact memory address directly.',
          'Python scans from both ends simultaneously.',
          'Lists use binary search for indices.',
        ],
        correctAnswer: 1,
        hints: ['Contiguous slots enable direct pointer arithmetic.'],
        explanation: 'Direct `base + i * stride` math takes constant time regardless of list length.',
      },
      {
        id: 'cs01-p2',
        kind: 'coding',
        title: 'In-Place Array Rotation / Compacting',
        prompt:
          'Write `remove_zeros_in_place(nums: list[int]) -> list[int]` that compacts all non-zero elements to the front preserving order and fills trailing slots with `0` (two-pointer write index), mutating and returning `nums` in O(n) time and O(1) extra space.',
        starterCode: `def remove_zeros_in_place(nums: list[int]) -> list[int]:
    # TODO: Use write pointer w to compact non-zeros in O(n) time, O(1) extra space
    pass
`,
        pythonTestHarness: `a = [0, 1, 0, 3, 12]
res = remove_zeros_in_place(a)
assert res is a and a == [1, 3, 12, 0, 0], a
print("ALL_TESTS_PASSED")`,
        hints: ['Maintain `write = 0`; for each `x` in `nums`, if `x != 0`, set `nums[write] = x; write += 1`; then zero out `write..len-1`.'],
        explanation: 'Two-pointer compaction avoids O(n²) repeated `list.pop()` shifts.',
        solutionCode: `def remove_zeros_in_place(nums: list[int]) -> list[int]:
    write = 0
    for val in nums:
        if val != 0:
            nums[write] = val
            write += 1
    for i in range(write, len(nums)):
        nums[i] = 0
    return nums`,
      },
    ],
    practicalApplication: {
      summary: 'Choosing append/two-pointer scans over `insert(0)`/`pop(0)` prevents hidden O(n²) bottlenecks.',
      useCases: [
        { role: 'Data / Systems Engineer', scenario: 'Uses two-pointer array slices and `deque` for streaming buffers.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify dynamic array resizing and solve the in-place sorted merge challenge.',
      questions: [
        {
          id: 'cs01-a1',
          kind: 'mcq',
          title: 'Costly List Operation',
          prompt: 'Which operation on a 1,000,000-element Python `list` takes O(n) linear time?',
          options: ['lst[500_000]', 'lst.append(99)', 'lst.pop(0)', 'len(lst)'],
          correctAnswer: 2,
          hints: ['Removing the first element forces all 999,999 remaining pointers to shift left.'],
          explanation: '`lst.pop(0)` shifts every remaining element left, costing O(n).',
        },
      ],
      masteryChallenge: {
        id: 'cs01-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Merge Two Sorted Lists in O(n + m)',
        prompt:
          'Write `merge_sorted(a: list[int], b: list[int]) -> list[int]` merging two ascending sorted lists into one ascending sorted list in O(n + m) time using two index pointers (do NOT call `sorted()`).',
        starterCode: `def merge_sorted(a: list[int], b: list[int]) -> list[int]:
    # TODO: Use i and j pointers to merge in a single linear pass
    pass
`,
        pythonTestHarness: `assert merge_sorted([1, 4, 7], [2, 3, 7, 9]) == [1, 2, 3, 4, 7, 7, 9]
assert merge_sorted([], [1, 2]) == [1, 2]
print("MASTERY_PASSED")`,
        hints: ['Compare `a[i]` and `b[j]` while both are in bounds, then append remaining slices `a[i:]` and `b[j:]`.'],
        explanation: 'This two-pointer merge is the core subroutine of Merge Sort and external database sort-merge joins.',
        solutionCode: `def merge_sorted(a: list[int], b: list[int]) -> list[int]:
    out: list[int] = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    out.extend(a[i:])
    out.extend(b[j:])
    return out`,
      },
    },
  },

  {
    id: 'cs-02-hash-maps-sets',
    slug: 'hash-maps-and-sets',
    courseId: 'cs',
    moduleId: 'cs-core',
    moduleTitle: 'Data Structures, Algorithms & Systems',
    order: 2,
    week: 2,
    title: 'Hash Maps and Sets',
    shortDescription:
      'See how hash functions map arbitrary keys to array indices for O(1) average lookup, handle hash collisions, and resize when load factor rises.',
    estimatedMinutes: 35,
    prerequisites: ['cs-01-arrays-lists', 'py-03-collections'],
    relatedLessons: ['py-03-collections', 'cs-05-big-o-complexity'],
    keywords: ['hash map', 'hash table', 'set', 'hash function', 'collision', 'load factor', 'O(1)'],
    objectives: [
      'Explain how a hash function turns a key (`"alice"`) into a deterministic integer bucket index.',
      'Contrast collision handling via separate chaining vs open addressing.',
      'Explain why load factor triggers table resizing to keep lookups O(1).',
    ],
    explanation: {
      overview: [
        'Arrays give O(1) lookup by *integer index*, not by string name (`users["alice"]`). A **hash map** (Python `dict`) bridges that gap by passing `"alice"` through a deterministic **hash function** `h(key)` and taking `h(key) % num_buckets` to pick an array slot.',
        'Because infinitely many possible strings map into a finite number of buckets, **collisions** inevitably occur (`h("k1") % M == h("k2") % M`). Hash tables resolve collisions via **chaining** (a bucket holds a small list of `(key, value)` pairs) or **open addressing** (probing another empty slot).',
        'A **hash set** (`set`) is simply a hash map storing keys only with no values.',
      ],
      whyItExists:
        'Turns slow O(n) linear scans ("find user X in 1M rows") into O(1) instant lookups.',
      problemItSolves:
        'Powers Python `dict`/`set`, database hash joins, caches, and symbol tables.',
      definitions: [
        { term: 'Load Factor (`n / capacity`)', definition: 'Ratio of stored keys to total buckets; once above ~0.66–0.75, the table doubles in size and rehashes entries to prevent long collision chains.' },
      ],
      realWorldExamples: [
        'Solving "Two Sum" or "First Duplicate" in O(n) using a hash map/set instead of nested O(n²) loops.',
      ],
      codeExamples: [
        {
          title: 'Minimal hash table with separate chaining',
          language: 'python',
          code: `class MiniHashMap:
    def __init__(self, buckets: int = 8) -> None:
        self.buckets: list[list[tuple[str, object]]] = [[] for _ in range(buckets)]

    def put(self, key: str, val: object) -> None:
        idx = hash(key) % len(self.buckets)
        bucket = self.buckets[idx]
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket[i] = (key, val)
                return
        bucket.append((key, val))`,
        },
      ],
      misconceptions: [
        {
          myth: 'If two keys have the same hash bucket, the second key overwrites the first.',
          reality:
            'Hash tables compare exact key equality (`==`) after reaching the bucket, storing both colliding keys cleanly.',
        },
      ],
    },
    internals: {
      summary:
        'Hash invariants require: if `a == b`, then `hash(a) == hash(b)` (though equal hashes do not guarantee equal keys!).',
      mechanismSteps: [
        { step: 1, title: 'Compute Hash & Mask', detail: '`slot = hash(key) & (size - 1)`.' },
        { step: 2, title: 'Resolve Collisions & Resize', detail: 'Probe/scan matching bucket until `==` hits or empty slot reached; resize when > 2/3 full.' },
      ],
      deepDiveNote:
        'Python randomizes string hashes (`PYTHONHASHSEED`) on every process start to prevent HashDoS attacks where malicious users craft colliding keys to degrade O(1) to O(n).',
    },
    visualization: {
      id: 'cs-hash-maps',
      title: 'Interactive Hash Table & Collision Bucket Explorer',
      description:
        'Insert keys into an 8-bucket hash table, observe hash codes, watch collisions chain/probe, and trigger an automatic resize when load factor crosses 0.75.',
      whatYouAreSeeing:
        'Hash calculation (`sum/hash % buckets`), bucket occupancy, collision indicators, and load factor meter.',
    },
    experiment: {
      title: 'Test Hash Collisions & Load Factor Distribution',
      instructions:
        'Run our mini hash map to inspect bucket distribution and collision rates across keys.',
      runtime: 'pyodide',
      starterCode: `def simple_hash(key: str) -> int:
    return sum(ord(ch) * (i + 1) for i, ch in enumerate(key))

buckets = [[] for _ in range(8)]
for k in ["port", "host", "user", "pass", "env", "mode", "timeout"]:
    idx = simple_hash(k) % len(buckets)
    buckets[idx].append(k)

for i, b in enumerate(buckets):
    print(f"Bucket {i}: {b}")
`,
      suggestedTweaks: ['Increase buckets from `8` to `16` and observe collisions drop.'],
      whyItHappens: 'Keeping load factor low (< 0.7) spreads keys evenly so each bucket averages ~1 entry.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'cs_02_hashmap.py',
        terminalCommands: ['python cs_02_hashmap.py'],
        comparisonNote: 'Notice `PYTHONHASHSEED` randomizes built-in `hash("abc")` across runs locally and in Pyodide.',
      },
    },
    practice: [
      {
        id: 'cs02-p1',
        kind: 'mcq',
        title: 'Hash Invariant Rule',
        prompt: 'Which fundamental contract MUST hold for any hashable key type?',
        options: [
          'If `hash(a) == hash(b)`, then `a == b`.',
          'If `a == b`, then `hash(a) == hash(b)`.',
          'Hashes must always be positive < 100.',
          'Keys must be mutable.',
        ],
        correctAnswer: 1,
        hints: ['Equal objects MUST land in the same bucket; different objects MAY collide in the same bucket.'],
        explanation: 'Equal keys must produce identical hashes (`a == b => hash(a) == hash(b)`).',
      },
      {
        id: 'cs02-p2',
        kind: 'coding',
        title: 'O(n) Two-Sum Using a Hash Map',
        prompt:
          'Write `two_sum(nums: list[int], target: int) -> tuple[int, int] | None` returning the pair of indices `(i, j)` (`i < j`) whose values sum to `target`, in O(n) time using a `dict`.',
        starterCode: `def two_sum(nums: list[int], target: int) -> tuple[int, int] | None:
    # TODO: Map value -> index in one pass
    pass
`,
        pythonTestHarness: `assert two_sum([2, 7, 11, 15], 9) == (0, 1)
assert two_sum([3, 2, 4], 6) == (1, 2)
assert two_sum([1, 2, 3], 99) is None
print("ALL_TESTS_PASSED")`,
        hints: ['Store `seen[val] = idx` as you scan; check `need = target - val` in `seen` BEFORE inserting `val`!'],
        explanation: 'Checking `seen` in O(1) avoids checking every pair in O(n²).',
        solutionCode: `def two_sum(nums: list[int], target: int) -> tuple[int, int] | None:
    seen: dict[int, int] = {}
    for i, val in enumerate(nums):
        need = target - val
        if need in seen:
            return (seen[need], i)
        seen[val] = i
    return None`,
      },
    ],
    practicalApplication: {
      summary: 'Hash maps are the workhorse behind caching, indexing, deduplication, and fast joins.',
      useCases: [
        { role: 'Backend / Data Engineer', scenario: 'Builds in-memory lookup indexes (`by_id = {r["id"]: r for r in rows}`) for O(1) enrichment.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify collision/load-factor concepts and implement `MiniHashMap`.',
      questions: [
        {
          id: 'cs02-a1',
          kind: 'mcq',
          title: 'Worst-Case vs Average Lookup',
          prompt: 'When can a hash table degrade from O(1) toward O(n) lookup time?',
          options: [
            'When keys are strings.',
            'When a poor hash function or attack sends all keys into the same bucket.',
            'When the table holds integers.',
            'When values are `None`.',
          ],
          correctAnswer: 1,
          hints: ['If every key lands in bucket 0, scanning bucket 0 is linear!'],
          explanation: 'Mass collisions force linear scans along the collided entries.',
        },
      ],
      masteryChallenge: {
        id: 'cs02-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Group Anagrams via Hash Map',
        prompt:
          'Write `group_anagrams(words: list[str]) -> list[list[str]]` grouping anagrams together (sorted internally, groups sorted by first element). Example: `["eat", "tea", "tan", "ate", "nat", "bat"]` -> `[["ate", "eat", "tea"], ["bat"], ["nat", "tan"]]`.',
        starterCode: `def group_anagrams(words: list[str]) -> list[list[str]]:
    # TODO: Use canonical sorted tuple/string key in a dict
    pass
`,
        pythonTestHarness: `res = group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"])
assert res == [["ate", "eat", "tea"], ["bat"], ["nat", "tan"]], res
print("MASTERY_PASSED")`,
        hints: ['Use `"".join(sorted(w))` as the hash map key!'],
        explanation: 'Canonicalizing keys into a hash map groups equivalence classes cleanly in O(n * k log k).',
        solutionCode: `def group_anagrams(words: list[str]) -> list[list[str]]:
    groups: dict[str, list[str]] = {}
    for w in words:
        key = "".join(sorted(w))
        groups.setdefault(key, []).append(w)
    return sorted(sorted(g) for g in groups.values())`,
      },
    },
  },

  {
    id: 'cs-03-stacks-queues',
    slug: 'stacks-and-queues',
    courseId: 'cs',
    moduleId: 'cs-core',
    moduleTitle: 'Data Structures, Algorithms & Systems',
    order: 3,
    week: 3,
    title: 'Stacks and Queues',
    shortDescription:
      'Master LIFO stacks (function call stacks, undo, bracket parsing) and FIFO queues (`collections.deque`, BFS, task buffers).',
    estimatedMinutes: 30,
    prerequisites: ['cs-01-arrays-lists', 'py-02-control-flow-functions'],
    relatedLessons: ['cs-04-algorithms-search-sort-recursion', 'git-01-repos-commits-branches'],
    keywords: ['stack', 'queue', 'LIFO', 'FIFO', 'deque', 'call stack', 'push', 'pop'],
    objectives: [
      'Implement LIFO stacks (`append`/`pop`) and FIFO queues (`collections.deque` `append`/`popleft`) in O(1).',
      'Recognize stack-powered systems: Python function call stack, undo history, balanced parentheses.',
      'Recognize queue-powered systems: breadth-first search, rate-limit buffers, background job queues.',
    ],
    explanation: {
      overview: [
        '**Stacks** and **Queues** are restricted-access linear structures that enforce disciplined ordering rules.',
        'A **Stack** is **LIFO** (Last-In, First-Out): push and pop happen at the same end (`top`). Every time a Python function calls another function, a new stack frame is pushed; when it returns, it pops.',
        'A **Queue** is **FIFO** (First-In, First-Out): items enqueue at the back and dequeue from the front. In Python, use `collections.deque` (`append` + `popleft`) so both ends run in O(1)—never `list.pop(0)`!',
      ],
      whyItExists:
        'Constraining insertion/removal order models call frames, parsing, and fair job scheduling cleanly without accidental middle edits.',
      problemItSolves:
        'Powers recursion/expression evaluation (stacks) and fair task scheduling / BFS traversal (queues).',
      definitions: [
        { term: 'LIFO vs FIFO', definition: 'Last-In First-Out (stack of plates) vs First-In First-Out (checkout line).' },
      ],
      realWorldExamples: [
        'Validating matching brackets `({[]})` in a compiler or JSON parser using a stack.',
      ],
      codeExamples: [
        {
          title: 'Using list as Stack and deque as Queue',
          language: 'python',
          code: `from collections import deque

stack: list[str] = []
stack.append("frame_main")
stack.append("frame_parse")
print("Popped from stack:", stack.pop())

queue: deque[str] = deque()
queue.append("job_1")
queue.append("job_2")
print("Dequeued from front:", queue.popleft())`,
        },
      ],
      misconceptions: [
        {
          myth: 'Using a Python `list` with `.append()` and `.pop(0)` is an efficient queue.',
          reality:
            '`list.pop(0)` shifts every remaining element left in O(n)! Always use `collections.deque` for O(1) `popleft()`.',
        },
      ],
    },
    internals: {
      summary:
        '`collections.deque` uses a doubly-linked list of fixed-size memory blocks, achieving O(1) push/pop at both ends with strong cache locality.',
      mechanismSteps: [
        { step: 1, title: 'Stack Push/Pop', detail: 'Increments/decrements top pointer in O(1).' },
        { step: 2, title: 'Deque Head/Tail Blocks', detail: 'Advances head/tail block cursor on `popleft()` / `append()` in O(1).' },
      ],
      deepDiveNote:
        'Python’s recursion limit (`sys.getrecursionlimit()`, usually 1000) prevents stack overflow crashes when recursive calls push too many stack frames.',
    },
    visualization: {
      id: 'cs-stacks-queues',
      title: 'Interactive LIFO Stack vs FIFO Queue Playground',
      description:
        'Push/enqueue and pop/dequeue values on a side-by-side Stack and Queue, or step through bracket-matching `({[]})` with a live stack.',
      whatYouAreSeeing:
        'Live Stack (`top` pointer) and Queue (`head`/`tail` cursors) state transitions.',
    },
    experiment: {
      title: 'Trace Bracket Balancing & Compare `deque` vs `list.pop(0)`',
      instructions:
        'Run the bracket validator and benchmark `deque.popleft()` vs `list.pop(0)`.',
      runtime: 'pyodide',
      starterCode: `from collections import deque
import time

N = 15_000
lst = list(range(N))
t0 = time.perf_counter()
while lst:
    lst.pop(0)
t1 = time.perf_counter()

dq = deque(range(N))
while dq:
    dq.popleft()
t2 = time.perf_counter()

print(f"list.pop(0)    x{N}: {(t1-t0)*1000:.2f}ms")
print(f"deque.popleft() x{N}: {(t2-t1)*1000:.3f}ms")
`,
      suggestedTweaks: ['Double `N` to `30_000` and notice `list.pop(0)` takes ~4x longer (O(n²)), while `deque` only doubles (O(n)).'],
      whyItHappens: '`deque.popleft()` never shifts remaining elements.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'cs_03_stacks_queues.py',
        terminalCommands: ['python cs_03_stacks_queues.py'],
        comparisonNote: 'Same asymptotic ratio in Pyodide and local Python 3.14.7.',
      },
    },
    practice: [
      {
        id: 'cs03-p1',
        kind: 'mcq',
        title: 'Choosing the Python Queue Type',
        prompt: 'Which Python standard-library type gives O(1) FIFO `append` and `popleft`?',
        options: ['list', 'tuple', 'collections.deque', 'set'],
        correctAnswer: 2,
        hints: ['Double-ended queue in `collections`.'],
        explanation: '`collections.deque` provides O(1) operations on both ends.',
      },
      {
        id: 'cs03-p2',
        kind: 'coding',
        title: 'Balanced Brackets Validator',
        prompt:
          'Write `is_balanced(s: str) -> bool` checking whether brackets `()[]{}` in `s` are properly nested and balanced (ignore non-bracket characters).',
        starterCode: `def is_balanced(s: str) -> bool:
    # TODO: Use a stack + closing->opening dict
    pass
`,
        pythonTestHarness: `assert is_balanced("({[a+b]})") is True
assert is_balanced("([)]") is False
assert is_balanced("(((") is False
assert is_balanced("]") is False
print("ALL_TESTS_PASSED")`,
        hints: ['Push opening brackets onto a stack; on a closing bracket, check stack is non-empty and top matches.'],
        explanation: 'Stack LIFO order mirrors nested structure depth.',
        solutionCode: `def is_balanced(s: str) -> bool:
    pairs = {")": "(", "]": "[", "}": "{"}
    opens = set(pairs.values())
    stack: list[str] = []
    for ch in s:
        if ch in opens:
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return len(stack) == 0`,
      },
    ],
    practicalApplication: {
      summary: 'Stacks drive parsing and call frames; queues drive task scheduling and BFS.',
      useCases: [
        { role: 'Systems / Backend Engineer', scenario: 'Uses `deque(maxlen=100)` for sliding-window rate-limit tracking.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify LIFO/FIFO properties and build a FIFO task scheduler.',
      questions: [
        {
          id: 'cs03-a1',
          kind: 'predict-output',
          title: 'Stack vs Queue Output Order',
          prompt: 'You push `1, 2, 3` onto a stack and enqueue `1, 2, 3` into a queue. If you pop one item from each, what do you get?',
          options: ['Stack: 1, Queue: 3', 'Stack: 3, Queue: 1', 'Stack: 3, Queue: 3', 'Stack: 1, Queue: 1'],
          correctAnswer: 1,
          hints: ['Stack = LIFO (3), Queue = FIFO (1).'],
          explanation: 'Stack returns the newest item (`3`); queue returns the oldest item (`1`).',
        },
      ],
      masteryChallenge: {
        id: 'cs03-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Sliding-Window Rate Limiter',
        prompt:
          'Implement `RateWindow(limit: int, window_s: int)` using `collections.deque`. `.allow(timestamp_s: int) -> bool` evicts timestamps `<= timestamp_s - window_s` from the front, then if fewer than `limit` timestamps remain, appends `timestamp_s` and returns `True` (else `False`).',
        starterCode: `from collections import deque

class RateWindow:
    def __init__(self, limit: int, window_s: int) -> None:
        self.limit = limit
        self.window_s = window_s
        self._hits: deque[int] = deque()

    def allow(self, timestamp_s: int) -> bool:
        # TODO: Pop expired timestamps from left, enforce limit
        pass
`,
        pythonTestHarness: `rw = RateWindow(2, 10)
assert rw.allow(1) is True
assert rw.allow(5) is True
assert rw.allow(8) is False
assert rw.allow(11) is True  # timestamp 1 expired (11 - 10 == 1)
print("MASTERY_PASSED")`,
        hints: ['Use `while self._hits and self._hits[0] <= timestamp_s - self.window_s: self._hits.popleft()`.'],
        explanation: 'API gateways implement sliding-window rate limits with this exact O(1)-amortized `deque` pattern.',
        solutionCode: `from collections import deque

class RateWindow:
    def __init__(self, limit: int, window_s: int) -> None:
        self.limit = limit
        self.window_s = window_s
        self._hits: deque[int] = deque()

    def allow(self, timestamp_s: int) -> bool:
        cutoff = timestamp_s - self.window_s
        while self._hits and self._hits[0] <= cutoff:
            self._hits.popleft()
        if len(self._hits) >= self.limit:
            return False
        self._hits.append(timestamp_s)
        return True`,
      },
    },
  },

  {
    id: 'cs-04-algorithms-search-sort-recursion',
    slug: 'algorithms-searching-sorting-recursion',
    courseId: 'cs',
    moduleId: 'cs-core',
    moduleTitle: 'Data Structures, Algorithms & Systems',
    order: 4,
    week: 4,
    title: 'Algorithms: Searching, Sorting and Recursion',
    shortDescription:
      'Compare linear vs binary search (O(n) vs O(log n)), trace sorting algorithms (Insertion, Merge, Timsort), and understand recursion base cases & call stacks.',
    estimatedMinutes: 45,
    prerequisites: ['cs-01-arrays-lists', 'cs-03-stacks-queues'],
    relatedLessons: ['cs-05-big-o-complexity', 'py-02-control-flow-functions'],
    keywords: ['binary search', 'linear search', 'sorting', 'merge sort', 'recursion', 'base case', 'Timsort'],
    objectives: [
      'Implement bug-free binary search on sorted arrays and explain why it takes at most ~20 steps for 1,000,000 items.',
      'Compare O(n²) insertion/selection sorts against O(n log n) divide-and-conquer Merge Sort.',
      'Write recursive functions with clear base cases and trace the resulting call stack.',
    ],
    explanation: {
      overview: [
        '**Linear search** checks items one by one (O(n)). If data is sorted, **Binary Search** cuts the search space in half every step: checking 1 billion items takes at most ~30 comparisons (O(log n))!',
        '**Sorting** orders data so binary search, grouping, and deduplication become fast. Simple quadratic sorts (Insertion Sort) run in O(n²); **Merge Sort** recursively splits the array in half and merges sorted halves in O(n log n). Python’s built-in `sorted()` uses **Timsort**, an adaptive hybrid of Merge Sort + Insertion Sort.',
        '**Recursion** solves a problem by reducing it to smaller instances of itself until reaching a **base case** that stops recursion.',
      ],
      whyItExists:
        'Choosing O(n log n) / O(log n) algorithms over O(n²) / O(n) turns 10-minute batch jobs into 10-millisecond operations.',
      problemItSolves:
        'Enables fast lookup in sorted indexes, hierarchical tree/directory traversal, and divide-and-conquer problem decomposition.',
      definitions: [
        { term: 'Base Case', definition: 'The smallest input in a recursive function that returns immediately without recursing further—preventing infinite recursion (`RecursionError`).' },
      ],
      realWorldExamples: [
        'Git uses binary search (`git bisect`) across commit history to pinpoint the exact commit that broke a test in ~10 steps across 1,000 commits!',
      ],
      codeExamples: [
        {
          title: 'Binary search (O(log n))',
          language: 'python',
          code: `def binary_search(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
        },
      ],
      misconceptions: [
        {
          myth: 'Binary search works on any list.',
          reality:
            'Binary search ONLY works on **sorted** sequences! Running binary search on unsorted data produces wrong answers silently.',
        },
      ],
    },
    internals: {
      summary:
        'Each recursive call pushes a frame onto the call stack with its own local parameters until hitting the base case, then unwinds upward combining return values.',
      mechanismSteps: [
        { step: 1, title: 'Divide', detail: 'Split problem size (e.g., `[lo..hi]` -> half, or tree node -> children).' },
        { step: 2, title: 'Base Case & Unwind', detail: 'Leaf call returns directly; parent frames combine results as stack pops.' },
      ],
      deepDiveNote:
        'Python’s `bisect` module in the standard library implements C-accelerated binary search (`bisect_left`, `bisect_right`).',
    },
    visualization: {
      id: 'cs-algorithms',
      title: 'Interactive Sorting & Binary Search + Recursion Visualizer',
      description:
        'Watch Insertion Sort vs Merge Sort step through comparisons/swaps, or run Binary Search on a sorted array to watch `lo`, `mid`, `hi` converge.',
      whatYouAreSeeing:
        'Array bars comparing elements, `lo/mid/hi` pointers, and operation counters.',
    },
    experiment: {
      title: 'Compare Binary Search vs Linear Search Step Counts & Trace Recursion',
      instructions:
        'Run the search step counter and recursive directory-size calculator in Pyodide.',
      runtime: 'pyodide',
      starterCode: `def count_binary_steps(n: int, target: int) -> int:
    lo, hi = 0, n - 1
    steps = 0
    while lo <= hi:
        steps += 1
        mid = (lo + hi) // 2
        if mid == target:
            return steps
        if mid < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return steps

print("Steps in 1,000,000 items (worst case):", count_binary_steps(1_000_000, 999_998))

# Recursive nested folder byte sum
tree = {"src": {"main.py": 1200, "utils": {"clean.py": 800}}, "README.md": 400}

def total_bytes(node: dict | int, depth: int = 0) -> int:
    if isinstance(node, int):
        return node
    return sum(total_bytes(child, depth + 1) for child in node.values())

print("Total tree bytes:", total_bytes(tree))
`,
      suggestedTweaks: ['Try `n = 1_000_000_000` (1 billion!) and notice binary search still needs <= 30 steps!'],
      whyItHappens:
        'Halving a billion 30 times reaches 1 (`2^30 = 1,073,741,824`).',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'cs_04_algorithms.py',
        terminalCommands: ['python cs_04_algorithms.py'],
        comparisonNote: 'Identical in Pyodide and Python 3.14.7.',
      },
    },
    practice: [
      {
        id: 'cs04-p1',
        kind: 'mcq',
        title: 'Binary Search Precondition',
        prompt: 'What precondition MUST hold for Binary Search to work correctly?',
        options: [
          'The list must have even length.',
          'The input sequence must be sorted.',
          'All elements must be unique.',
          'The target must be positive.',
        ],
        correctAnswer: 1,
        hints: ['Binary search discards half the array assuming monotonic order.'],
        explanation: 'Sorted order is mandatory so comparing `nums[mid]` tells you which half can safely be discarded.',
      },
      {
        id: 'cs04-p2',
        kind: 'coding',
        title: 'Binary Search First Occurrence (`lower_bound`)',
        prompt:
          'Write `first_index(nums: list[int], target: int) -> int` on a sorted list that may contain duplicates, returning the SMALLEST index where `nums[i] == target`, or `-1` if absent.',
        starterCode: `def first_index(nums: list[int], target: int) -> int:
    # TODO: Binary search finding leftmost match in O(log n)
    pass
`,
        pythonTestHarness: `assert first_index([1, 2, 2, 2, 5], 2) == 1
assert first_index([1, 2, 3], 4) == -1
assert first_index([], 1) == -1
print("ALL_TESTS_PASSED")`,
        hints: ['When `nums[mid] == target`, record `ans = mid` and keep searching left (`hi = mid - 1`)!'],
        explanation: 'Standard binary search stops on any duplicate; continuing left finds the exact lower bound in O(log n).',
        solutionCode: `def first_index(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    ans = -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            ans = mid
            hi = mid - 1
        elif nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return ans`,
      },
    ],
    practicalApplication: {
      summary: 'Binary search and recursion power database B-tree lookups, file tree walkers, and `git bisect`.',
      useCases: [
        { role: 'Software Engineer', scenario: 'Recursively walks nested JSON payloads or directory trees and sorts records cleanly.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify recursion base-case mechanics and implement Merge Sort.',
      questions: [
        {
          id: 'cs04-a1',
          kind: 'mcq',
          title: 'Missing Base Case Consequence',
          prompt: 'What happens when a recursive Python function forgets or skips its base case?',
          options: [
            'It returns `None` immediately.',
            'It keeps pushing stack frames until raising `RecursionError`.',
            'Python converts it into a `while` loop.',
            'It finishes in O(1).',
          ],
          correctAnswer: 1,
          hints: ['Each call consumes a stack frame until `sys.getrecursionlimit()` is exceeded.'],
          explanation: 'Unbounded recursion exhausts the call stack and raises `RecursionError`.',
        },
      ],
      masteryChallenge: {
        id: 'cs04-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Implement Recursive Merge Sort',
        prompt:
          'Write `merge_sort(nums: list[int]) -> list[int]` using recursive divide-and-conquer (do NOT call `.sort()` or `sorted()`). Return a new sorted list in O(n log n) time.',
        starterCode: `def merge_sort(nums: list[int]) -> list[int]:
    # TODO: Base case len <= 1; split in half, recurse, merge sorted halves
    pass
`,
        pythonTestHarness: `assert merge_sort([5, 1, 4, 2, 8, 5]) == [1, 2, 4, 5, 5, 8]
assert merge_sort([]) == []
assert merge_sort([42]) == [42]
print("MASTERY_PASSED")`,
        hints: ['Base case: `if len(nums) <= 1: return list(nums)`. Split at `mid = len(nums) // 2`.'],
        explanation: 'Merge Sort splits `log2(n)` levels deep and merges `n` elements per level, guaranteeing O(n log n) worst-case time.',
        solutionCode: `def merge_sort(nums: list[int]) -> list[int]:
    if len(nums) <= 1:
        return list(nums)
    mid = len(nums) // 2
    left = merge_sort(nums[:mid])
    right = merge_sort(nums[mid:])
    merged: list[int] = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i]); i += 1
        else:
            merged.append(right[j]); j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged`,
      },
    },
  },

  {
    id: 'cs-05-big-o-complexity',
    slug: 'big-o-time-space-complexity',
    courseId: 'cs',
    moduleId: 'cs-core',
    moduleTitle: 'Data Structures, Algorithms & Systems',
    order: 5,
    week: 4,
    title: 'Big-O Notation, Time and Space Complexity',
    shortDescription:
      'Analyze how time and memory scale as `n` grows across O(1), O(log n), O(n), O(n log n), O(n²), and O(2^n), dropping constants and tracking space trade-offs.',
    estimatedMinutes: 35,
    prerequisites: ['cs-01-arrays-lists', 'cs-02-hash-maps-sets'],
    relatedLessons: ['cs-04-algorithms-search-sort-recursion', 'py-03-collections'],
    keywords: ['Big-O', 'time complexity', 'space complexity', 'O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)'],
    objectives: [
      'Derive Big-O time and space complexity from loops, nested loops, recursion depth, and Python container operations.',
      'Explain why Big-O ignores constant factors (`2n + 5` -> `O(n)`) and keeps the dominant term (`n^2 + n` -> `O(n^2)`).',
      'Identify hidden quadratic traps in Python (`x in list` inside a `for` loop, repeated `str +=`, `list.pop(0)`).',
    ],
    explanation: {
      overview: [
        'Wall-clock milliseconds depend on your CPU model, language, and background load. **Big-O notation** measures how the number of operations (or memory bytes) grows as input size `n` becomes huge.',
        'At `n = 100,000`: **O(1)** takes 1 step, **O(log n)** takes ~17 steps, **O(n)** takes 100,000 steps (~5ms), **O(n log n)** takes ~1.7M steps (~40ms), while **O(n²)** takes **10,000,000,000** steps (minutes or timeout!).',
        'Space complexity tracks extra memory allocated beyond the input (e.g., building a `seen` `set` trades O(n) extra space to drop time from O(n²) down to O(n)).',
      ],
      whyItExists:
        'Code that passes tests on 20 sample items often crashes production servers when given 200,000 real records.',
      problemItSolves:
        'Lets engineers predict scaling limits on paper before writing slow pipelines.',
      definitions: [
        { term: 'Time-Space Trade-off', definition: 'Investing O(n) RAM (like a `dict`/`set` index) to eliminate nested O(n²) loops.' },
      ],
      realWorldExamples: [
        'Fixing a slow ETL script that checked `if user_id not in processed_list:` (O(n²)) by switching `processed_list` to a `set` (O(n)).',
      ],
      codeExamples: [
        {
          title: 'Spotting hidden O(n^2) vs O(n) in Python',
          language: 'python',
          code: `# O(n^2) TRAP: 'in list' is O(n) inside an O(n) loop!
def common_slow(a: list[int], b: list[int]) -> list[int]:
    return [x for x in a if x in b]

# O(n + m) FAST: convert b to a set first!
def common_fast(a: list[int], b: list[int]) -> list[int]:
    b_set = set(b)
    return [x for x in a if x in b_set]`,
        },
      ],
      misconceptions: [
        {
          myth: 'O(1) means "takes 1 microsecond" and is always faster than O(n) for small inputs.',
          reality:
            'Big-O describes growth **slope** as `n -> infinity`, not absolute time for `n = 5`. A simple linear scan over 8 items in L1 cache beats computing a complex hash!',
        },
      ],
    },
    internals: {
      summary:
        'Count loop nesting and built-in method costs (`sorted()` is O(n log n); `x in list` is O(n); `x in set` is O(1); `list[i:j]` copies `j-i` pointers taking O(k) time & space).',
      mechanismSteps: [
        { step: 1, title: 'Count Per-Iteration Work', detail: 'Never treat `if x in container:` as O(1) until you know whether `container` is a `list` (O(n)) or `set`/`dict` (O(1))!' },
        { step: 2, title: 'Multiply Nested Loops', detail: 'Independent sequential loops add (`O(n + m)`); nested loops over `n` multiply (`O(n^2)`).' },
      ],
      deepDiveNote:
        'Remember: two inputs of different sizes `n` and `m` (e.g., 10 users and 1,000,000 events) stay `O(n + m)` or `O(n * m)`—don’t conflate them into `O(n)`.',
    },
    visualization: {
      id: 'cs-big-o',
      title: 'Interactive Big-O Growth Curve & Step Counter',
      description:
        'Drag the input size slider `n` (`10` to `10,000`) to compare operation counts for O(1), O(log n), O(n), O(n log n), and O(n²) visually.',
      whatYouAreSeeing:
        'Live growth curves and exact operation counts at the selected `n`.',
    },
    experiment: {
      title: 'Benchmark Hidden O(n²) vs O(n) Intersection',
      instructions:
        'Run the timing comparison between `common_slow` (`in list`) and `common_fast` (`in set`) at `N = 8,000`.',
      runtime: 'pyodide',
      starterCode: `import time

N = 8_000
a = list(range(N))
b = list(range(N // 2, N + N // 2))

t0 = time.perf_counter()
slow = [x for x in a if x in b]
t1 = time.perf_counter()

b_set = set(b)
fast = [x for x in a if x in b_set]
t2 = time.perf_counter()

print(f"O(n^2) list scan: {(t1-t0)*1000:.2f} ms | matches={len(slow)}")
print(f"O(n)   set index: {(t2-t1)*1000:.2f} ms | matches={len(fast)}")
`,
      suggestedTweaks: ['Double `N` to `16_000`: observe slow time jump ~4x while fast time only ~2x!'],
      whyItHappens:
        '2² = 4: doubling input size quadruples O(n²) work.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'cs_05_bigo.py',
        terminalCommands: ['python cs_05_bigo.py'],
        comparisonNote: 'Same quadratic vs linear scaling behavior locally and in Pyodide.',
      },
    },
    practice: [
      {
        id: 'cs05-p1',
        kind: 'mcq',
        title: 'Complexity of Sorting + Binary Search Loop',
        prompt: 'An algorithm sorts a list of `n` items (`sorted(items)`) and then runs binary search `k` times. What is its time complexity?',
        options: ['O(n + k)', 'O(n log n + k log n)', 'O(n^2)', 'O(1)'],
        correctAnswer: 1,
        hints: ['Sorting is `O(n log n)` once; each of the `k` binary searches is `O(log n)`.'],
        explanation: 'Sequential phases add: `O(n log n + k log n)`.',
      },
      {
        id: 'cs05-p2',
        kind: 'coding',
        title: 'Refactor O(n²) Duplicate Detector to O(n)',
        prompt:
          'Write `first_duplicate(nums: list[int]) -> int | None` returning the first value whose second occurrence appears earliest, in O(n) time and O(n) space.',
        starterCode: `def first_duplicate(nums: list[int]) -> int | None:
    # TODO: Return first repeated value in O(n) using a set
    pass
`,
        pythonTestHarness: `assert first_duplicate([2, 5, 1, 2, 3, 5]) == 2
assert first_duplicate([1, 2, 3]) is None
assert first_duplicate([4, 3, 3, 4]) == 3
print("ALL_TESTS_PASSED")`,
        hints: ['Track `seen = set()`; the first `x` already in `seen` is the answer!'],
        explanation: 'Using a `set` turns a nested-loop check into a single linear pass.',
        solutionCode: `def first_duplicate(nums: list[int]) -> int | None:
    seen: set[int] = set()
    for x in nums:
        if x in seen:
            return x
        seen.add(x)
    return None`,
      },
    ],
    practicalApplication: {
      summary: 'Big-O fluency catches scaling disasters during code review before hitting production traffic.',
      useCases: [
        { role: 'Software / Data Engineer', scenario: 'Replaces O(n²) list membership and nested loops with hash maps/sets.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify space-time analysis and solve the O(n) streak finder.',
      questions: [
        {
          id: 'cs05-a1',
          kind: 'mcq',
          title: 'Dominant Term Simplification',
          prompt: 'Which Big-O class simplifies `3n^2 + 50n + 1000`?',
          options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(1000)'],
          correctAnswer: 2,
          hints: ['Drop lower-order terms and constant multipliers.'],
          explanation: 'As `n` grows large, `n^2` dominates `50n` and `1000`.',
        },
      ],
      masteryChallenge: {
        id: 'cs05-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Longest Consecutive Sequence in O(n)',
        prompt:
          'Write `longest_consecutive(nums: list[int]) -> int` finding the length of the longest consecutive integer run (e.g. `[100, 4, 200, 1, 3, 2]` -> `4` because `1, 2, 3, 4`) in **O(n)** time (do NOT sort!).',
        starterCode: `def longest_consecutive(nums: list[int]) -> int:
    # TODO: Use a set and only start counting upward when (x - 1) is NOT in the set
    pass
`,
        pythonTestHarness: `assert longest_consecutive([100, 4, 200, 1, 3, 2]) == 4
assert longest_consecutive([]) == 0
assert longest_consecutive([9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6]) == 7
print("MASTERY_PASSED")`,
        hints: ['Convert `nums` to `num_set = set(nums)`. Only start a `while cur + 1 in num_set:` loop if `x - 1 not in num_set`, so each number is visited at most twice -> O(n)!'],
        explanation: 'Starting sequences strictly at sequence heads (`x - 1 not in set`) achieves O(n) without sorting.',
        solutionCode: `def longest_consecutive(nums: list[int]) -> int:
    num_set = set(nums)
    best = 0
    for x in num_set:
        if x - 1 not in num_set:
            cur = x
            while cur + 1 in num_set:
                cur += 1
            best = max(best, cur - x + 1)
    return best`,
      },
    },
  },

  {
    id: 'cs-06-memory-cpu-storage',
    slug: 'memory-cpu-and-storage',
    courseId: 'cs',
    moduleId: 'cs-core',
    moduleTitle: 'Data Structures, Algorithms & Systems',
    order: 6,
    week: 1,
    title: 'Memory, CPU and Storage',
    shortDescription:
      'Build a real hardware mental model: CPU registers & L1/L2/L3 cache vs RAM vs NVMe SSD, stack vs heap memory, and why sequential I/O crushes random disk seeks.',
    estimatedMinutes: 35,
    prerequisites: [],
    relatedLessons: ['py-01-variables-types', 'linux-01-wsl2-ubuntu', 'cs-01-arrays-lists'],
    keywords: ['CPU', 'cache', 'RAM', 'SSD', 'stack', 'heap', 'latency', 'virtual memory'],
    objectives: [
      'Compare order-of-magnitude latencies across L1 cache (~1ns), RAM (~100ns), NVMe SSD (~50µs), and network (~50ms).',
      'Distinguish Stack memory (automatic frame push/pop) from Heap memory (dynamic objects like Python `dict`/`list`).',
      'Explain why cache-friendly contiguous data (`list`/arrays) outperforms pointer-chasing and why buffered file I/O beats 1-byte reads.',
    ],
    explanation: {
      overview: [
        'Software performance is governed by physical hardware hierarchy. Closest to the CPU are tiny **registers** and **L1/L2/L3 SRAM caches** (nanoseconds). Next sits **RAM** (~100 nanoseconds, volatile—wiped on power loss). Beyond RAM sits persistent **NVMe SSDs** (microseconds, ~500x slower than RAM) and **network** (milliseconds, millions of times slower than L1 cache!).',
        'Every running process uses two main RAM regions: the **Call Stack** (fast, fixed LIFO frames holding local pointers/return addresses) and the **Heap** (large pool for dynamically sized objects whose lifetimes outlive one function call).',
      ],
      whyItExists:
        'A single fast SRAM memory big enough for 64GB would cost a fortune and run slowly due to wire length; tiered caches give the illusion of huge, fast memory.',
      problemItSolves:
        'Guides engineers to buffer disk writes, batch network requests, and store hot data contiguously.',
      definitions: [
        { term: 'Cache Locality', definition: 'Reading `arr[0]` pulls an entire 64-byte cache line into L1, making `arr[1..7]` essentially free.' },
        { term: 'Volatile vs Persistent Storage', definition: 'RAM loses contents on power-off/crash; SSD/disk persists bytes via filesystem inodes.' },
      ],
      realWorldExamples: [
        'Why Python’s `open()` buffers writes in 8KB RAM chunks before calling the OS disk syscall: writing 1 byte at a time to disk would be 1000x slower.',
      ],
      codeExamples: [
        {
          title: 'Relative latency scale in Python',
          language: 'python',
          code: `LATENCY_NS = {
    "L1_cache": 1,
    "RAM": 100,
    "NVMe_SSD": 50_000,
    "Network_RTT": 50_000_000,
}
print("Network vs RAM ratio:", LATENCY_NS["Network_RTT"] // LATENCY_NS["RAM"], "x slower")`,
        },
      ],
      misconceptions: [
        {
          myth: 'RAM and SSD are basically the same thing, just RAM is "smaller".',
          reality:
            'RAM is byte-addressable volatile electronics ~500x–1,000x faster than SSD block storage—and SSDs wear out differently and survive reboots.',
        },
      ],
    },
    internals: {
      summary:
        'Virtual memory gives every process its own isolated address space mapped by the OS kernel + CPU MMU page tables onto physical RAM frames.',
      mechanismSteps: [
        { step: 1, title: 'Fetch-Decode-Execute', detail: 'CPU pulls instruction + data from L1 cache (fetching from RAM on cache miss).' },
        { step: 2, title: 'Page Tables & Syscalls', detail: 'Disk/network reads switch to kernel mode via syscalls and DMA data into RAM pages.' },
      ],
      deepDiveNote:
        'If 1ns (L1 cache) scaled to 1 second, RAM (~100ns) would be ~1.6 minutes, an SSD read (~50µs) would be ~14 hours, and a cross-country internet packet (~50ms) would be **1.6 years**!',
    },
    visualization: {
      id: 'cs-memory-cpu',
      title: 'Hardware Latency Scale & Stack vs Heap Explorer',
      description:
        'Compare CPU L1 Cache, RAM, NVMe SSD, and Network RTT on an interactive scale, and trace Stack frame allocation vs Heap objects.',
      whatYouAreSeeing:
        'Memory hierarchy tiers, latency multipliers, and process Stack/Heap layout.',
    },
    experiment: {
      title: 'Measure Buffered vs Unbuffered Writing & Latency Ratios',
      instructions:
        'Run the latency ratio calculator and observe how batching writes reduces syscall overhead.',
      runtime: 'pyodide',
      starterCode: `import io

# Compare 1-char writes vs single joined write into StringIO buffer
parts = ["row_data_12345\\n"] * 5000

buf1 = io.StringIO()
for p in parts:
    buf1.write(p)

buf2 = io.StringIO()
buf2.write("".join(parts))

print("Lengths match:", len(buf1.getvalue()) == len(buf2.getvalue()))
print("Batched 5000 lines into 1 write syscall vs 5000 separate writes!")
`,
      suggestedTweaks: ['Compute how many L1 cache reads fit inside one 40ms HTTP call (`40_000_000 / 1`).'],
      whyItHappens:
        'Crossing OS/IO boundaries once with a batch buffer amortizes syscall overhead across thousands of records.',
      localGuide: {
        environmentLabel: 'Windows / Ubuntu WSL2',
        filename: 'hw_info.sh',
        terminalCommands: ['free -h   # inspect Linux RAM usage and buffers/cache', 'lscpu | head -n 15'],
        comparisonNote: '`free -h` and `lscpu` inspect your real CPU caches and RAM inside WSL2.',
      },
    },
    practice: [
      {
        id: 'cs06-p1',
        kind: 'mcq',
        title: 'Storage Hierarchy Speed',
        prompt: 'Order these from FASTEST to SLOWEST access latency:',
        options: [
          'RAM -> L1 Cache -> NVMe SSD -> Network RTT',
          'L1 Cache -> RAM -> NVMe SSD -> Network RTT',
          'NVMe SSD -> RAM -> L1 Cache -> Network RTT',
          'L1 Cache -> NVMe SSD -> RAM -> Network RTT',
        ],
        correctAnswer: 1,
        hints: ['Closest to CPU registers is fastest; crossing internet cables is slowest.'],
        explanation: 'L1 Cache (~1ns) < RAM (~100ns) < NVMe SSD (~50µs) < Network (~ms).',
      },
      {
        id: 'cs06-p2',
        kind: 'coding',
        title: 'Calculate Buffered I/O Syscall Reduction',
        prompt:
          'Write `estimate_syscalls(total_bytes: int, buffer_size: int) -> int` returning `ceil(total_bytes / buffer_size)` (0 if `total_bytes <= 0`, raise `ValueError` if `buffer_size <= 0`).',
        starterCode: `def estimate_syscalls(total_bytes: int, buffer_size: int) -> int:
    # TODO: Return number of buffered flush syscalls needed
    pass
`,
        pythonTestHarness: `assert estimate_syscalls(0, 8192) == 0
assert estimate_syscalls(8192, 8192) == 1
assert estimate_syscalls(8193, 8192) == 2
print("ALL_TESTS_PASSED")`,
        hints: ['Integer ceiling division: `(total_bytes + buffer_size - 1) // buffer_size`.'],
        explanation: 'An 8KB buffer turns 100,000 byte writes into just 13 OS disk syscalls.',
        solutionCode: `def estimate_syscalls(total_bytes: int, buffer_size: int) -> int:
    if buffer_size <= 0:
        raise ValueError("buffer_size must be positive")
    if total_bytes <= 0:
        return 0
    return (total_bytes + buffer_size - 1) // buffer_size`,
      },
    ],
    practicalApplication: {
      summary: 'Hardware-aware engineering caches hot lookups in RAM, batches disk I/O, and pools network connections.',
      useCases: [
        { role: 'Systems / Backend Engineer', scenario: 'Tunes batch sizes and in-memory caches to keep hot working sets off slow disk/network paths.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify Stack vs Heap lifetime and implement a simple LRU/size-bounded memory cache.',
      questions: [
        {
          id: 'cs06-a1',
          kind: 'mcq',
          title: 'Stack vs Heap',
          prompt: 'Which statement accurately describes Stack vs Heap memory?',
          options: [
            'Heap memory is wiped automatically when a single function returns.',
            'Stack frames hold call-scoped locals/return addresses automatically popped on return; Heap holds dynamically allocated objects shared across scopes.',
            'Stack is stored on SSD; Heap is stored in CPU.',
            'Python stores integers on the Stack and never on the Heap.',
          ],
          correctAnswer: 1,
          hints: ['Python objects live on the Heap while frame references live on the call stack.'],
          explanation: 'The call stack manages function call frames; the heap holds dynamic objects.',
        },
      ],
      masteryChallenge: {
        id: 'cs06-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Memory-Bounded FIFO Cache',
        prompt:
          'Implement `BoundedCache(max_bytes: int)` storing `key -> bytes_val` (where each entry’s cost is `len(bytes_val)`). `.put(key, val: str)` encodes `val` as UTF-8 bytes; if `size > max_bytes`, raise `ValueError`. Otherwise evict oldest keys FIFO until `used_bytes + size <= max_bytes`, then store `(key, val)`. Provide `.get(key) -> str | None` and `.used_bytes() -> int`.',
        starterCode: `from collections import deque

class BoundedCache:
    def __init__(self, max_bytes: int) -> None:
        # TODO: Track max_bytes, order deque, and stored entries
        pass

    def put(self, key: str, val: str) -> None:
        pass

    def get(self, key: str) -> str | None:
        pass

    def used_bytes(self) -> int:
        pass
`,
        pythonTestHarness: `cache = BoundedCache(10)
cache.put("a", "12345")  # 5B
cache.put("b", "67890")  # 5B -> total 10B
assert cache.used_bytes() == 10
cache.put("c", "hi")     # 2B -> must evict "a" (now 7B)
assert cache.get("a") is None and cache.get("b") == "67890" and cache.get("c") == "hi"
assert cache.used_bytes() == 7
print("MASTERY_PASSED")`,
        hints: ['Keep `self._data: dict[str, tuple[str, int]] = {}` and `self._order: deque[str] = deque()`. Remember to handle updating an existing key too!'],
        explanation: 'Memory-bounded caches prevent services from running out of RAM (`OOMKilled`) under heavy load.',
        solutionCode: `from collections import deque

class BoundedCache:
    def __init__(self, max_bytes: int) -> None:
        self.max_bytes = max_bytes
        self._data: dict[str, tuple[str, int]] = {}
        self._order: deque[str] = deque()
        self._used = 0

    def put(self, key: str, val: str) -> None:
        size = len(val.encode("utf-8"))
        if size > self.max_bytes:
            raise ValueError("Item exceeds max_bytes")
        if key in self._data:
            self._used -= self._data[key][1]
            self._order.remove(key)
            del self._data[key]
        while self._used + size > self.max_bytes and self._order:
            old = self._order.popleft()
            if old in self._data:
                self._used -= self._data[old][1]
                del self._data[old]
        self._data[key] = (val, size)
        self._order.append(key)
        self._used += size

    def get(self, key: str) -> str | None:
        entry = self._data.get(key)
        return entry[0] if entry else None

    def used_bytes(self) -> int:
        return self._used`,
      },
    },
  },

  {
    id: 'cs-07-processes-threads-concurrency',
    slug: 'processes-threads-concurrency-parallelism',
    courseId: 'cs',
    moduleId: 'cs-core',
    moduleTitle: 'Data Structures, Algorithms & Systems',
    order: 7,
    week: 6,
    title: 'Processes, Threads, Concurrency and Parallelism',
    shortDescription:
      'Contrast OS processes (isolated memory) vs threads (shared memory), concurrency vs parallelism, race conditions, and I/O-bound vs CPU-bound execution in Python 3.14.',
    estimatedMinutes: 40,
    prerequisites: ['cs-06-memory-cpu-storage', 'linux-04-processes-systemd'],
    relatedLessons: ['linux-04-processes-systemd', 'py-08-http-rest-apis'],
    keywords: ['process', 'thread', 'concurrency', 'parallelism', 'GIL', 'async', 'race condition', 'mutex', 'lock'],
    objectives: [
      'Explain the memory difference between two OS processes (isolated address spaces) vs two threads in one process (shared heap).',
      'Distinguish **Concurrency** (interleaving tasks on 1+ cores) from **Parallelism** (running simultaneously on multiple CPU cores).',
      'Choose the right Python strategy: `asyncio` / threads for I/O-bound network waiting vs `multiprocessing` for CPU-bound crunching.',
      'Spot race conditions on shared state and understand why locks/atomics exist.',
    ],
    explanation: {
      overview: [
        'An OS **Process** is an independent program instance with its own virtual memory space, file descriptors, and at least one thread. Crashing one process does not corrupt another process’s memory.',
        'A **Thread** is an execution path *inside* a process. Threads share the process’s heap memory (making communication fast, yet dangerous without locks if two threads mutate the same counter simultaneously — a **race condition**!).',
        '**Concurrency** is dealing with multiple things at once (e.g., an async event loop or thread pool overlapping 50 slow HTTP network waits on 1 core). **Parallelism** is doing multiple things at the exact same instant across multiple CPU cores.',
      ],
      whyItExists:
        'Fetching 100 APIs sequentially takes `100 * 200ms = 20s`; fetching concurrently overlaps the network wait so all 100 finish in ~0.3s!',
      problemItSolves:
        'Keeps applications responsive and utilizes multi-core CPUs and network bandwidth efficiently.',
      definitions: [
        { term: 'I/O-Bound vs CPU-Bound', definition: 'I/O-bound tasks spend most time waiting on network/disk (helped by `asyncio` or threads); CPU-bound tasks saturate CPU math (need multi-core parallelism).' },
        { term: 'Race Condition', definition: 'Bug where outcome depends on unpredictable thread scheduling order when mutating shared state without a lock.' },
      ],
      realWorldExamples: [
        'Even in this app, Python runs inside a **Web Worker** (separate OS thread from the browser UI thread) so executing a `while` loop doesn’t freeze button clicks!',
      ],
      codeExamples: [
        {
          title: 'I/O concurrency speedup calculation',
          language: 'python',
          code: `requests = 20
per_req_ms = 250
sequential_ms = requests * per_req_ms
concurrent_ms = per_req_ms  # overlapped I/O wait
print(f"Sequential: {sequential_ms}ms vs Concurrent: ~{concurrent_ms}ms")`,
        },
      ],
      misconceptions: [
        {
          myth: 'Adding 16 threads always makes Python math loops 16x faster.',
          reality:
            'In standard CPython, the Global Interpreter Lock (GIL) historically serializes bytecode execution across threads in one process (though Python 3.13/3.14 adds experimental free-threaded builds!). For CPU-bound math, use `ProcessPoolExecutor` / `multiprocessing`, while threads & `asyncio` excel at I/O-bound work because the GIL is released during network/disk waits.',
        },
      ],
    },
    internals: {
      summary:
        'The OS scheduler context-switches CPU cores between runnable threads/processes; switching threads within the same process reuses virtual memory page tables, whereas switching processes swaps address spaces.',
      mechanismSteps: [
        { step: 1, title: 'Read-Modify-Write Hazard', detail: '`counter += 1` is 3 steps (LOAD, ADD, STORE); two threads interleaving can lose an increment!' },
        { step: 2, title: 'Mutual Exclusion (`Lock`)', detail: '`with lock:` ensures only one thread enters the critical section at a time.' },
      ],
      deepDiveNote:
        'Browser Web Workers use message passing (`postMessage`) between isolated threads specifically to eliminate shared-memory race conditions.',
    },
    visualization: {
      id: 'cs-concurrency',
      title: 'Concurrency vs Parallelism & Race Condition Simulator',
      description:
        'Compare Sequential, Concurrent (1-core interleaved), and Parallel (2-core simultaneous) timelines for I/O-bound vs CPU-bound tasks, and trigger an unlocked vs locked counter race.',
      whatYouAreSeeing:
        'CPU core lanes, I/O wait bars, and interleaved load/add/store steps.',
    },
    experiment: {
      title: 'Simulate Unlocked Race Condition vs Locked Atomic Update',
      instructions:
        'Run the deterministic step-interleaving simulator to see how two threads executing `counter += 1` concurrently lose an update without a lock.',
      runtime: 'pyodide',
      starterCode: `# SIMULATION: Why counter += 1 without a Lock loses updates!
counter = 0

# Interleaving two threads doing counter += 1 simultaneously:
t1_reg = counter       # Thread 1 loads 0
t2_reg = counter       # Thread 2 loads 0 BEFORE Thread 1 stores!
t1_reg += 1
counter = t1_reg       # Thread 1 stores 1
t2_reg += 1
counter = t2_reg       # Thread 2 overwrites with 1!

print("Expected 2 after two increments, got:", counter)
`,
      suggestedTweaks: ['Add a simulated `lock_held` guard so Thread 2 waits until Thread 1 completes STORE.'],
      whyItHappens:
        '`counter += 1` is NOT atomic at the bytecode/CPU level—it separates LOAD, ADD, and STORE.',
      localGuide: {
        environmentLabel: 'Windows PowerShell / VS Code (Python 3.14.7)',
        filename: 'cs_07_concurrency.py',
        terminalCommands: ['python cs_07_concurrency.py'],
        comparisonNote: 'In local Python 3.14.7, `concurrent.futures.ThreadPoolExecutor` and `ProcessPoolExecutor` spawn real OS threads/processes.',
      },
    },
    practice: [
      {
        id: 'cs07-p1',
        kind: 'mcq',
        title: 'Choosing Concurrency Strategy',
        prompt: 'You need to download 200 JSON files from 200 URLs (mostly waiting on network responses). Which approach gives the biggest speedup cleanly?',
        options: [
          'Single-threaded sequential loop',
          'Concurrency (`asyncio` or `ThreadPoolExecutor`) overlapping network I/O waits',
          'Using a `tuple` instead of a `list`',
          'Disabling TLS',
        ],
        correctAnswer: 1,
        hints: ['Network downloads are I/O-bound, not CPU-bound.'],
        explanation: 'I/O-bound tasks overlap network wait times cleanly via `asyncio` or threads.',
      },
      {
        id: 'cs07-p2',
        kind: 'coding',
        title: 'Compute I/O Concurrency vs Sequential Wall Time',
        prompt:
          'Write `estimate_batch_time(durations_ms: list[int], max_workers: int) -> int` simulating a greedy worker pool of size `max_workers`: assign each next task in `durations_ms` to whichever worker becomes free earliest, and return total completion time (when the last worker finishes).',
        starterCode: `import heapq

def estimate_batch_time(durations_ms: list[int], max_workers: int) -> int:
    # TODO: Use a min-heap of worker finish times initialized to [0] * max_workers
    pass
`,
        pythonTestHarness: `assert estimate_batch_time([100, 100, 100], 1) == 300
assert estimate_batch_time([100, 100, 100], 3) == 100
assert estimate_batch_time([300, 100, 150, 200], 2) == 450
assert estimate_batch_time([], 4) == 0
print("ALL_TESTS_PASSED")`,
        hints: ['Pop earliest worker `t = heapq.heappop(workers)`, push `t + dur`, and at the end return `max(workers)`.'],
        explanation: 'A worker pool bounds concurrency (`max_workers`) so you don’t overwhelm target APIs while still cutting total wait time dramatically.',
        solutionCode: `import heapq

def estimate_batch_time(durations_ms: list[int], max_workers: int) -> int:
    if not durations_ms:
        return 0
    workers = [0] * max(1, max_workers)
    heapq.heapify(workers)
    for dur in durations_ms:
        earliest = heapq.heappop(workers)
        heapq.heappush(workers, earliest + dur)
    return max(workers)`,
      },
    ],
    practicalApplication: {
      summary: 'Matching I/O concurrency vs CPU parallelism and protecting shared state prevents deadlocks and slow services.',
      useCases: [
        { role: 'Backend Engineer', scenario: 'Uses bounded `ThreadPoolExecutor` / `asyncio.Semaphore` when fetching multiple external REST APIs.' },
      ],
    },
    assessment: {
      passingDescription: 'Verify process vs thread isolation and implement a race-condition detector.',
      questions: [
        {
          id: 'cs07-a1',
          kind: 'mcq',
          title: 'Memory Isolation',
          prompt: 'Which statement accurately contrasts OS processes and threads?',
          options: [
            'Threads have completely isolated memory; processes share one heap.',
            'Processes have isolated virtual memory spaces; threads inside one process share the same heap memory.',
            'Processes cannot run in parallel on multi-core CPUs.',
            'Threads never need locks.',
          ],
          correctAnswer: 1,
          hints: ['Remember why a browser tab crash in one process doesn’t crash your whole OS.'],
          explanation: 'Processes isolate memory; threads share memory inside one process.',
        },
      ],
      masteryChallenge: {
        id: 'cs07-mastery',
        kind: 'coding',
        title: 'Mastery Challenge: Detect Unlocked Shared-Variable Races',
        prompt:
          'Write `detect_data_races(events: list[tuple[str, str, str, bool]]) -> list[str]` where each event is `(thread_id, op, var_name, lock_held)` with `op` in `{"READ", "WRITE"}`. Flag a variable name in sorted output if at least two DIFFERENT threads touch `var_name`, at least one access is `"WRITE"`, AND at least one access to `var_name` has `lock_held == False`.',
        starterCode: `def detect_data_races(events: list[tuple[str, str, str, bool]]) -> list[str]:
    # TODO: Return sorted variable names exhibiting potential data races
    pass
`,
        pythonTestHarness: `ev = [
    ("t1", "WRITE", "count", False),
    ("t2", "READ", "count", True),
    ("t1", "WRITE", "safe", True),
    ("t2", "WRITE", "safe", True),
    ("t1", "READ", "const", False),
    ("t2", "READ", "const", False),
]
assert detect_data_races(ev) == ["count"], detect_data_races(ev)
print("MASTERY_PASSED")`,
        hints: ['Group per `var_name`: track `threads: set`, `has_write: bool`, and `has_unlocked: bool`.'],
        explanation: 'A classic data race occurs whenever 2+ threads access the same memory, at least one writes, and synchronization (lock) is missing.',
        solutionCode: `def detect_data_races(events: list[tuple[str, str, str, bool]]) -> list[str]:
    info: dict[str, dict] = {}
    for tid, op, var, locked in events:
        entry = info.setdefault(var, {"threads": set(), "write": False, "unlocked": False})
        entry["threads"].add(tid)
        if op == "WRITE":
            entry["write"] = True
        if not locked:
            entry["unlocked"] = True
    return sorted(
        var for var, d in info.items()
        if len(d["threads"]) >= 2 and d["write"] and d["unlocked"]
    )`,
      },
    },
  },
];

export const WEEKLY_CS_PROBLEMS: WeeklyCSProblem[] = [
  {
    id: 'w1-p1',
    week: 1,
    difficulty: 'Beginner',
    title: 'Temperature Converter & Classifier',
    conceptTag: 'Variables, Arithmetic & Conditionals',
    prompt: 'Write `classify_celsius(c: float) -> tuple[float, str]` returning `(fahrenheit, label)` where `fahrenheit = round(c * 9/5 + 32, 1)` and `label` is `"freezing"` (`c <= 0`), `"mild"` (`0 < c < 25`), or `"hot"` (`c >= 25`).',
    starterCode: `def classify_celsius(c: float) -> tuple[float, str]:
    pass
`,
    pythonTestHarness: `assert classify_celsius(0) == (32.0, "freezing")
assert classify_celsius(20) == (68.0, "mild")
assert classify_celsius(30) == (86.0, "hot")
print("ALL_TESTS_PASSED")`,
    hints: ['Check `c <= 0` first, then `c < 25`, else `"hot"`.'],
    solutionCode: `def classify_celsius(c: float) -> tuple[float, str]:
    f = round(c * 9 / 5 + 32, 1)
    if c <= 0:
        return f, "freezing"
    if c < 25:
        return f, "mild"
    return f, "hot"`,
    explanation: 'Combines floating-point arithmetic, rounding, and ordered branch conditions.',
  },
  {
    id: 'w1-p2',
    week: 1,
    difficulty: 'Beginner',
    title: 'Sum of Multiples',
    conceptTag: 'Loops & Modulo Operator',
    prompt: 'Write `sum_multiples(limit: int) -> int` returning the sum of all integers `1 <= x < limit` divisible by `3` or `5`.',
    starterCode: `def sum_multiples(limit: int) -> int:
    pass
`,
    pythonTestHarness: `assert sum_multiples(10) == 23
assert sum_multiples(1) == 0
print("ALL_TESTS_PASSED")`,
    hints: ['Use `range(1, limit)` and `x % 3 == 0 or x % 5 == 0`.'],
    solutionCode: `def sum_multiples(limit: int) -> int:
    return sum(x for x in range(1, limit) if x % 3 == 0 or x % 5 == 0)`,
    explanation: 'Using `or` avoids double-counting numbers like `15` divisible by both 3 and 5.',
  },
  {
    id: 'w2-p1',
    week: 2,
    difficulty: 'Beginner',
    title: 'Character Frequency Map',
    conceptTag: 'Hash Maps & Strings',
    prompt: 'Write `char_counts(text: str) -> dict[str, int]` counting lowercase letter frequencies (ignore spaces and non-alphabetic characters).',
    starterCode: `def char_counts(text: str) -> dict[str, int]:
    pass
`,
    pythonTestHarness: `assert char_counts("Lab A1!") == {"l": 1, "a": 2, "b": 1}
assert char_counts("") == {}
print("ALL_TESTS_PASSED")`,
    hints: ['Check `ch.isalpha()` and increment `counts[ch.lower()]`.'],
    solutionCode: `def char_counts(text: str) -> dict[str, int]:
    counts: dict[str, int] = {}
    for ch in text.lower():
        if ch.isalpha():
            counts[ch] = counts.get(ch, 0) + 1
    return counts`,
    explanation: 'Dictionary `.get(k, 0) + 1` builds histograms in O(n) time.',
  },
  {
    id: 'w2-p2',
    week: 2,
    difficulty: 'Beginner',
    title: 'Missing Number in 0..n',
    conceptTag: 'Sets / Arithmetic Invariant',
    prompt: 'Write `find_missing(nums: list[int]) -> int` where `nums` contains `n` distinct integers chosen from `0..n`. Return the missing number in O(n) time.',
    starterCode: `def find_missing(nums: list[int]) -> int:
    pass
`,
    pythonTestHarness: `assert find_missing([3, 0, 1]) == 2
assert find_missing([0, 1]) == 2
print("ALL_TESTS_PASSED")`,
    hints: ['Expected sum of `0..n` is `n * (n + 1) // 2` (or use set difference).'],
    solutionCode: `def find_missing(nums: list[int]) -> int:
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)`,
    explanation: 'Using the Gauss sum formula runs in O(n) time and O(1) extra space.',
  },
  {
    id: 'w3-p1',
    week: 3,
    difficulty: 'Beginner',
    title: 'Reverse Polish Notation (RPN) Calculator',
    conceptTag: 'Stacks',
    prompt: 'Write `eval_rpn(tokens: list[str]) -> int` evaluating postfix arithmetic (`+`, `-`, `*`) with a stack, e.g. `["2", "3", "+", "4", "*"]` -> `20`.',
    starterCode: `def eval_rpn(tokens: list[str]) -> int:
    pass
`,
    pythonTestHarness: `assert eval_rpn(["2", "3", "+", "4", "*"]) == 20
assert eval_rpn(["5", "2", "-"]) == 3
print("ALL_TESTS_PASSED")`,
    hints: ['Pop `b = stack.pop()`, then `a = stack.pop()`, so subtraction computes `a - b`!'],
    solutionCode: `def eval_rpn(tokens: list[str]) -> int:
    stack: list[int] = []
    for tok in tokens:
        if tok in {"+", "-", "*"}:
            b, a = stack.pop(), stack.pop()
            if tok == "+": stack.append(a + b)
            elif tok == "-": stack.append(a - b)
            else: stack.append(a * b)
        else:
            stack.append(int(tok))
    return stack[0]`,
    explanation: 'Postfix evaluation needs zero parentheses because stack ordering resolves precedence.',
  },
  {
    id: 'w3-p2',
    week: 3,
    difficulty: 'Developing',
    title: 'Min-Stack in O(1)',
    conceptTag: 'Stack Invariants',
    prompt: 'Implement `MinStack` supporting `.push(val: int)`, `.pop() -> int`, and `.get_min() -> int` all in O(1) time.',
    starterCode: `class MinStack:
    def __init__(self) -> None:
        pass
    def push(self, val: int) -> None:
        pass
    def pop(self) -> int:
        pass
    def get_min(self) -> int:
        pass
`,
    pythonTestHarness: `ms = MinStack()
ms.push(5); ms.push(2); ms.push(7)
assert ms.get_min() == 2
assert ms.pop() == 7 and ms.get_min() == 2
assert ms.pop() == 2 and ms.get_min() == 5
print("ALL_TESTS_PASSED")`,
    hints: ['Store `(val, running_min)` tuples on the stack.'],
    solutionCode: `class MinStack:
    def __init__(self) -> None:
        self._s: list[tuple[int, int]] = []
    def push(self, val: int) -> None:
        cur_min = val if not self._s else min(val, self._s[-1][1])
        self._s.append((val, cur_min))
    def pop(self) -> int:
        return self._s.pop()[0]
    def get_min(self) -> int:
        return self._s[-1][1]`,
    explanation: 'Tracking the running minimum per stack frame keeps `get_min()` O(1) even after pops.',
  },
  {
    id: 'w4-p1',
    week: 4,
    difficulty: 'Developing',
    title: 'Recursive Nested List Flattener',
    conceptTag: 'Recursion',
    prompt: 'Write `flatten(nested: list) -> list[int]` flattening arbitrarily nested integer lists, e.g., `[1, [2, [3, 4]], 5]` -> `[1, 2, 3, 4, 5]`.',
    starterCode: `def flatten(nested: list) -> list[int]:
    pass
`,
    pythonTestHarness: `assert flatten([1, [2, [3, 4]], 5]) == [1, 2, 3, 4, 5]
assert flatten([]) == []
print("ALL_TESTS_PASSED")`,
    hints: ['Check `isinstance(item, list)`: recurse and `.extend()`, else `.append(item)`.'],
    solutionCode: `def flatten(nested: list) -> list[int]:
    out: list[int] = []
    for item in nested:
        if isinstance(item, list):
            out.extend(flatten(item))
        else:
            out.append(item)
    return out`,
    explanation: 'Structural recursion handles arbitrary nesting depth cleanly.',
  },
  {
    id: 'w4-p2',
    week: 4,
    difficulty: 'Developing',
    title: 'Rotated Array Binary Search Pivot',
    conceptTag: 'Binary Search / Big-O',
    prompt: 'Write `find_min_rotated(nums: list[int]) -> int` finding the minimum element in a sorted-then-rotated array of distinct ints (e.g. `[4, 5, 6, 1, 2, 3]` -> `1`) in O(log n) time.',
    starterCode: `def find_min_rotated(nums: list[int]) -> int:
    pass
`,
    pythonTestHarness: `assert find_min_rotated([4, 5, 6, 1, 2, 3]) == 1
assert find_min_rotated([1, 2, 3]) == 1
assert find_min_rotated([2, 1]) == 1
print("ALL_TESTS_PASSED")`,
    hints: ['Compare `nums[mid]` with `nums[hi]`: if `nums[mid] > nums[hi]`, minimum must be strictly right (`lo = mid + 1`), else `hi = mid`.'],
    solutionCode: `def find_min_rotated(nums: list[int]) -> int:
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1
        else:
            hi = mid
    return nums[lo]`,
    explanation: 'Binary search halves the range even on rotated sorted data.',
  },
  {
    id: 'w5-p1',
    week: 5,
    difficulty: 'Developing',
    title: 'Merge Overlapping Intervals',
    conceptTag: 'Sorting + Linear Scan',
    prompt: 'Write `merge_intervals(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]` merging overlapping `[start, end]` ranges and returning them sorted.',
    starterCode: `def merge_intervals(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    pass
`,
    pythonTestHarness: `assert merge_intervals([(1, 3), (8, 10), (2, 6)]) == [(1, 6), (8, 10)]
assert merge_intervals([]) == []
print("ALL_TESTS_PASSED")`,
    hints: ['Sort intervals by start time first, then merge if `cur_start <= last_end`.'],
    solutionCode: `def merge_intervals(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    if not intervals:
        return []
    ordered = sorted(intervals)
    merged = [ordered[0]]
    for s, e in ordered[1:]:
        ps, pe = merged[-1]
        if s <= pe:
            merged[-1] = (ps, max(pe, e))
        else:
            merged.append((s, e))
    return merged`,
    explanation: 'Sorting first turns an O(n²) interval overlap problem into an O(n log n) single pass.',
  },
  {
    id: 'w5-p2',
    week: 5,
    difficulty: 'Developing',
    title: 'Top-K Frequent Status Codes',
    conceptTag: 'Hash Map + Sorting',
    prompt: 'Write `top_k_codes(codes: list[int], k: int) -> list[int]` returning the `k` most frequent HTTP codes sorted by frequency descending (tie-break smaller code first).',
    starterCode: `def top_k_codes(codes: list[int], k: int) -> list[int]:
    pass
`,
    pythonTestHarness: `assert top_k_codes([200, 404, 200, 500, 404, 200], 2) == [200, 404]
assert top_k_codes([503, 500], 2) == [500, 503]
print("ALL_TESTS_PASSED")`,
    hints: ['Sort `counts.items()` with key `lambda kv: (-kv[1], kv[0])`.'],
    solutionCode: `def top_k_codes(codes: list[int], k: int) -> list[int]:
    counts: dict[int, int] = {}
    for c in codes:
        counts[c] = counts.get(c, 0) + 1
    ranked = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))
    return [code for code, _ in ranked[:k]]`,
    explanation: 'Negative count tuple keys let `sorted()` rank frequency descending and code ascending cleanly.',
  },
  {
    id: 'w6-p1',
    week: 6,
    difficulty: 'Intermediate',
    title: 'Breadth-First Shortest Hop Count',
    conceptTag: 'Queues (BFS) & Graphs',
    prompt: 'Write `shortest_hops(graph: dict[str, list[str]], start: str, goal: str) -> int` returning minimum hops from `start` to `goal` using a `deque` BFS, or `-1` if unreachable.',
    starterCode: `from collections import deque

def shortest_hops(graph: dict[str, list[str]], start: str, goal: str) -> int:
    pass
`,
    pythonTestHarness: `g = {"A": ["B", "C"], "B": ["D"], "C": ["D", "E"], "D": ["F"], "E": [], "F": []}
assert shortest_hops(g, "A", "F") == 3
assert shortest_hops(g, "E", "A") == -1
print("ALL_TESTS_PASSED")`,
    hints: ['Enqueue `(start, 0)` and mark `visited` upon enqueuing, not upon popping!'],
    solutionCode: `from collections import deque

def shortest_hops(graph: dict[str, list[str]], start: str, goal: str) -> int:
    if start == goal:
        return 0
    q = deque([(start, 0)])
    visited = {start}
    while q:
        node, dist = q.popleft()
        for nxt in graph.get(node, []):
            if nxt == goal:
                return dist + 1
            if nxt not in visited:
                visited.add(nxt)
                q.append((nxt, dist + 1))
    return -1`,
    explanation: 'BFS guarantees shortest unweighted hop count (like network router hop paths).',
  },
  {
    id: 'w6-p2',
    week: 6,
    difficulty: 'Intermediate',
    title: 'LRU Cache (Hash Map + OrderedDict)',
    conceptTag: 'Hash Maps & Doubly-Linked Order',
    prompt: 'Implement `LRUCache(capacity: int)` with O(1) `.get(key: str) -> int | None` and `.put(key: str, val: int)` evicting the least-recently-used key when full.',
    starterCode: `from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity: int) -> None:
        pass
    def get(self, key: str) -> int | None:
        pass
    def put(self, key: str, val: int) -> None:
        pass
`,
    pythonTestHarness: `c = LRUCache(2)
c.put("a", 1); c.put("b", 2)
assert c.get("a") == 1
c.put("c", 3)  # evicts 'b', NOT 'a'!
assert c.get("b") is None and c.get("a") == 1 and c.get("c") == 3
print("ALL_TESTS_PASSED")`,
    hints: ['`OrderedDict` provides `.move_to_end(key)` and `.popitem(last=False)` in O(1)!'],
    solutionCode: `from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity: int) -> None:
        self.capacity = capacity
        self._od: OrderedDict[str, int] = OrderedDict()

    def get(self, key: str) -> int | None:
        if key not in self._od:
            return None
        self._od.move_to_end(key)
        return self._od[key]

    def put(self, key: str, val: int) -> None:
        if key in self._od:
            self._od.move_to_end(key)
        self._od[key] = val
        if len(self._od) > self.capacity:
            self._od.popitem(last=False)`,
    explanation: 'LRU caches pair hash lookup with O(1) recency tracking.',
  },
  {
    id: 'w7-p1',
    week: 7,
    difficulty: 'Intermediate',
    title: 'Topological Build Order (Dependency Scheduler)',
    conceptTag: 'Graphs, Queues & DAGs',
    prompt: 'Write `build_order(deps: dict[str, list[str]]) -> list[str] | None` where `deps[task]` lists prerequisite tasks that must run BEFORE `task`. Return any valid execution order (use lexicographical tie-break for determinism), or `None` if a cycle exists.',
    starterCode: `import heapq

def build_order(deps: dict[str, list[str]]) -> list[str] | None:
    pass
`,
    pythonTestHarness: `assert build_order({"test": ["build"], "build": ["lint"], "lint": []}) == ["lint", "build", "test"]
assert build_order({"a": ["b"], "b": ["a"]}) is None
print("ALL_TESTS_PASSED")`,
    hints: ['Kahn’s algorithm: track `in_degree[task] = len(prereqs)` and reverse edges `prereq -> dependents`, popping 0-indegree tasks from a min-heap!'],
    solutionCode: `import heapq

def build_order(deps: dict[str, list[str]]) -> list[str] | None:
    in_deg = {t: len(prereqs) for t, prereqs in deps.items()}
    rev: dict[str, list[str]] = {t: [] for t in deps}
    for task, prereqs in deps.items():
        for p in prereqs:
            rev.setdefault(p, []).append(task)
    heap = [t for t, deg in in_deg.items() if deg == 0]
    heapq.heapify(heap)
    order: list[str] = []
    while heap:
        cur = heapq.heappop(heap)
        order.append(cur)
        for nxt in rev.get(cur, []):
            in_deg[nxt] -= 1
            if in_deg[nxt] == 0:
                heapq.heappush(heap, nxt)
    return order if len(order) == len(deps) else None`,
    explanation: 'CI pipelines, package managers (`pip`/`uv`), and build tools schedule DAG steps via topological sort.',
  },
  {
    id: 'w7-p2',
    week: 7,
    difficulty: 'Intermediate',
    title: 'Log Deduplication Within Sliding Window',
    conceptTag: 'Hash Maps & Streaming',
    prompt: 'Write `filter_noisy_logs(events: list[tuple[int, str]], cooldown_s: int) -> list[tuple[int, str]]` keeping an event `(ts, msg)` only if `msg` has NOT been emitted within the last `cooldown_s` seconds (`ts - last_ts >= cooldown_s`).',
    starterCode: `def filter_noisy_logs(events: list[tuple[int, str]], cooldown_s: int) -> list[tuple[int, str]]:
    pass
`,
    pythonTestHarness: `res = filter_noisy_logs([(1, "err"), (3, "err"), (11, "err"), (12, "warn")], 10)
assert res == [(1, "err"), (11, "err"), (12, "warn")], res
print("ALL_TESTS_PASSED")`,
    hints: ['Keep `last_seen: dict[str, int] = {}` and update only when emitted!'],
    solutionCode: `def filter_noisy_logs(events: list[tuple[int, str]], cooldown_s: int) -> list[tuple[int, str]]:
    last_seen: dict[str, int] = {}
    out: list[tuple[int, str]] = []
    for ts, msg in events:
        if msg not in last_seen or ts - last_seen[msg] >= cooldown_s:
            last_seen[msg] = ts
            out.append((ts, msg))
    return out`,
    explanation: 'Alerting systems use cooldown hash maps to prevent pager floods during outages.',
  },
  {
    id: 'w8-p1',
    week: 8,
    difficulty: 'Intermediate',
    title: 'Schema Validator & Quarantiner',
    conceptTag: 'Capstone Data Pipeline Integration',
    prompt: 'Write `partition_records(rows: list[dict]) -> tuple[list[dict], list[str]]` accepting rows with non-empty string `"id"` and numeric `"value" >= 0`. Return `(cleaned_rows, error_reasons)`.',
    starterCode: `def partition_records(rows: list[dict]) -> tuple[list[dict], list[str]]:
    pass
`,
    pythonTestHarness: `v, errs = partition_records([{"id": " a ", "value": "12.5"}, {"id": "", "value": 1}, {"id": "b", "value": -2}])
assert v == [{"id": "a", "value": 12.5}] and len(errs) == 2
print("ALL_TESTS_PASSED")`,
    hints: ['Validate `"id"` first, then coerce `"value"` to float checking `not isinstance(val, bool)` and `>= 0`.'],
    solutionCode: `def partition_records(rows: list[dict]) -> tuple[list[dict], list[str]]:
    valid: list[dict] = []
    errors: list[str] = []
    for i, r in enumerate(rows):
        rid = r.get("id")
        if not isinstance(rid, str) or not rid.strip():
            errors.append(f"row {i}: missing id")
            continue
        raw_v = r.get("value")
        if isinstance(raw_v, bool) or raw_v is None:
            errors.append(f"row {i}: bad value")
            continue
        try:
            v = float(raw_v)
        except (TypeError, ValueError):
            errors.append(f"row {i}: non-numeric")
            continue
        if v < 0:
            errors.append(f"row {i}: negative value")
            continue
        valid.append({"id": rid.strip(), "value": v})
    return valid, errors`,
    explanation: 'Directly mirrors Milestone 4 of your Personal Data Collector capstone.',
  },
  {
    id: 'w8-p2',
    week: 8,
    difficulty: 'Intermediate',
    title: 'Deterministic Retry Backoff Schedule',
    conceptTag: 'Capstone Error Resilience',
    prompt: 'Write `backoff_delays(attempts: int, base_s: float = 0.5, cap_s: float = 8.0) -> list[float]` returning exponential delays `min(cap_s, base_s * (2 ** i))` for `i in range(attempts)`.',
    starterCode: `def backoff_delays(attempts: int, base_s: float = 0.5, cap_s: float = 8.0) -> list[float]:
    pass
`,
    pythonTestHarness: `assert backoff_delays(6, 0.5, 8.0) == [0.5, 1.0, 2.0, 4.0, 8.0, 8.0]
assert backoff_delays(0) == []
print("ALL_TESTS_PASSED")`,
    hints: ['Use `[min(cap_s, base_s * (2 ** i)) for i in range(attempts)]`.'],
    solutionCode: `def backoff_delays(attempts: int, base_s: float = 0.5, cap_s: float = 8.0) -> list[float]:
    return [min(cap_s, base_s * (2 ** i)) for i in range(attempts)]`,
    explanation: 'Capped exponential backoff protects overloaded upstream APIs while bounding max wait time.',
  },
];
