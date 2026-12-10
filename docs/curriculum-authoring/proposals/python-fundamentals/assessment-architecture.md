# Python Fundamentals — Assessment Architecture

> **Status: DRAFT planning artifact.** Uses only the 11 assessment kinds and 3 grading modes in `CONTENT_FORMAT_SPEC.md` / `ASSESSMENT_TEMPLATE.md`. No item is written here; this defines what items must be able to detect.

---

## 1. Platform constraints that shape the design

| Constraint (source) | Design consequence |
|---|---|
| 11 kinds: `multiple-choice`, `multiple-select`, `predict-output`, `fill-code`, `code-challenge`, `debugging`, `ordering`, `matching`, `numerical`, `short-answer`, `practical-challenge` | No other kinds are used. Everything below maps onto these. |
| `auto` / `rubric-self` / `human-review` | `human-review` items **never** reach `mastered` (stay `practiced`). They are therefore **banned inside chapters**; only the capstone may use human review. |
| Per chapter: 2–3 practice, 1–3 questions, 1 mastery challenge; each learning objective `assessedBy` ≥ 1 item | Fixed budget of 3 + 2 + 1 per chapter (126 items). |
| `pythonTestHarness` is `assert`-based, runs in Pyodide, `timeoutMs` 500–30000 | Deterministic only; counting-based complexity checks instead of wall-clock; non-termination guarded by `timeoutMs`. |
| Harness and `solutionCode` ship inside the package (declarative JSON) | A determined learner can read the tests. See §6 for what this does and doesn't allow. |
| `questionVersion` bump flags prior solves stale | Any change to prompt or grading target after publication bumps the version. |
| Pyodide limits (no subprocesses/threads; limited sockets; blocking `sleep`) | Chapters 19–21 use injected streams/transports; `pdb` and venv work are `rubric-self` local checklists. |

**Unconfirmed harness contract (blocks authoring; see review §2):** (a) whether learner code is exec'd in a namespace the harness can assert on (needed for Ch. 1–4); (b) whether stdout/stderr and `logging` output can be captured; (c) whether a harness can import and call learner-defined functions repeatedly with generated inputs; (d) whether `input()`/stdin exists. Items below assume (a)–(c) = yes and (d) = no.

---

## 2. Competency dimensions and the item kinds that measure them

| Dimension | What it means | Primary kinds | Secondary kinds | Grading |
|---|---|---|---|---|
| **C1 Conceptual understanding** | Explain *why*, distinguish look-alike concepts | `multiple-select`, `matching`, `multiple-choice` with misconception distractors | `short-answer` (rubric-self, ≤ 1 per module) | auto / rubric-self |
| **C2 Predicting behaviour** | State exact output/state without running | `predict-output`, `numerical` | `multiple-choice` | auto |
| **C3 Reading & tracing** | Follow execution order, call/return, resolution order | `ordering`, `predict-output` | `matching` | auto |
| **C4 Writing code** | Implement to a specification | `code-challenge`, `fill-code` | — | auto (harness) |
| **C5 Debugging** | Find and fix a defect; add observability | `debugging` | `practical-challenge` (local `pdb`) | auto / rubric-self |
| **C6 Transfer** | Apply a concept in an unfamiliar setting | mastery `code-challenge`/`debugging` on new data shapes | `numerical` on unseen cases | auto |
| **C7 Practical engineering** | Tests, logs, I/O, CLI, environments, HTTP | `code-challenge` with injected streams/transport; `practical-challenge` (local) | `debugging` | auto / rubric-self |

**Coverage by module (approximate share of items):**

| Module | C1 | C2 | C3 | C4 | C5 | C6 | C7 |
|---|---|---|---|---|---|---|---|
| M1 Object model (1–4) | 25 % | 30 % | 15 % | 15 % | 10 % | 5 % | — |
| M2 Functions & data structures (5–8) | 15 % | 20 % | 10 % | 30 % | 10 % | 15 % | — |
| M3 Errors, iteration, objects (9–12) | 15 % | 15 % | 10 % | 30 % | 10 % | 20 % | — |
| M4 Modules & data exchange (13–16) | 10 % | 10 % | 5 % | 30 % | 15 % | 15 % | 15 % |
| M5 Practice & integration (17–21) | 10 % | 5 % | 5 % | 20 % | 15 % | 15 % | 30 % |

---

## 3. Per-chapter pattern

| Slot | Count | Role | Typical kinds |
|---|---|---|---|
| **Practice 1 — concept/prediction** | 1 | Surface the model; cheap, immediate | `predict-output`, `multiple-choice`, `matching` |
| **Practice 2 — trace or diagnose** | 1 | Make the mechanism visible | `ordering`, `debugging`, `numerical` |
| **Practice 3 — implement** | 1 | First applied write | `code-challenge`, `fill-code` |
| **Question 1 — misconception probe** | 1 | Distractors = real learner errors | `multiple-select`, `multiple-choice` |
| **Question 2 — transfer/reasoning** | 1 | Not a copy of any worked example | `ordering`, `numerical`, `debugging`, `code-challenge` (small) |
| **Mastery challenge** | 1 | Independent synthesis with edge cases | `code-challenge` or `debugging` |

Mastery signatures by chapter are listed in `curriculum-map.md` §C. **Harness style by phase:**
- **Ch. 1–4** — *namespace* style: learner code runs at top level; harness asserts on named bindings (`total_cents == 1234`). Confirmation required.
- **Ch. 5–16** — *function* style: harness imports learner functions and calls them with fixed and generated inputs.
- **Ch. 17–21** — *integration* style: harness injects streams, fake transports, fake `sleep`, log handlers, or learner-written tests.

---

## 4. Signature assessment patterns (reusable across chapters)

| Pattern | Used in | How it detects shallow understanding |
|---|---|---|
| **Misconception-mapped distractors** | all MCQ/MS | Each wrong option is documented with the misconception it models (§7 worksheet). Choosing it reveals which model the learner holds. |
| **Same code, different object** | 3, 6, 7, 11 | Predict-output pairs whose only difference is aliasing/copying/hashing; guessing "it works" fails half. |
| **Non-mutation and isolation asserts** | 3, 5, 6, 8, 11 | Harness snapshots inputs and instances; fails solutions that "work" by mutating arguments or sharing state. |
| **Counting harness** | 6, 7, 10, 15 | Wrap inputs in objects that count `__eq__`/`__hash__`/`__next__` calls (harness-side). A correct but O(n²) solution fails *deterministically* — no timing flakiness. |
| **Laziness probe** | 10, 15 | Feed `itertools.count()`; the solution must work after consuming a bounded number of items. Eager solutions hang → caught by `timeoutMs`. |
| **Boundary-matrix** | 2, 4, 6, 14, 16 | Fixed cases at 0, 1, N−1, N, empty, max, invalid, Unicode boundary, CRLF. |
| **Derived-value `numerical`** | 3, 7, 14 | Answer must be *computed* from a model (probe count, UTF-8 length, names-per-object), not recalled. |
| **Event-log assertions** | 9, 18 | Harness inspects a recorded event list / `LogRecord`s, so *order* and *chaining* are tested, not just final state. |
| **Mutant-killing tests** | 17 (extend to 18, 21 weekly problems) | Learner writes tests; harness runs them against the correct implementation and 6–8 seeded buggy variants. Tests that merely mirror the implementation pass nothing. |
| **Scripted-environment injection** | 19, 20, 21 | Fake transport/streams/`sleep`/filesystem dictionaries make network, process and environment behaviour deterministic. |
| **Interleaved revisit** | weekly problems, mastery 10+ | Later mastery tasks deliberately reuse earlier concepts (e.g. Ch. 16 validation uses Ch. 9 exceptions, Ch. 7 dicts, Ch. 14 encodings). `assessedBy` cannot cross chapters, so this is a design practice, not a schema link. |

---

## 5. Grading-mode allocation

| Mode | Share | Where | Rules |
|---|---|---|---|
| `auto` | ≥ 85 % | everything except below | Must have unambiguous correct answers or a harness. |
| `rubric-self` | ≤ 15 % | one `short-answer` per module (max); `practical-challenge` for local `pdb` (Ch. 18) and local venv work (Ch. 20) | Every `rubricCriteria`/`checklistCriteria` item observable and concrete ("`pip list` inside the venv shows only pip"), never "understands X". `sampleResponse` shown only after confirmation. |
| `human-review` | 0 % in chapters | capstone only (project schema permitting) | Never in chapter `practice`, `questions` or `masteryChallenge`. |

`short-answer` with `expectedKeywords[]` (auto) is **discouraged**: keyword matching rewards vocabulary recall, which is exactly the shallow understanding this design tries to detect.

---

## 6. Honest limitations

1. **Visible harnesses.** Tests ship with the package, so a learner can read them and hard-code outputs. Mitigations: generated inputs rather than literal tables; non-mutation/isolation/counting asserts; several independent properties per task; solution explanations only after attempts. This reduces, not eliminates, gaming. Engineering Lab is self-directed, so the aim is *diagnostic honesty*, not proctoring.
2. **Self-attested rubrics** can be ticked without doing the work. Keep them rare and make criteria observable.
3. **No wall-clock performance tests** in the sandbox (variable hardware). Complexity is detected by counting.
4. **Sandbox ≠ local.** Chapters 13, 15, 19–21 teach behaviour the browser cannot exhibit (real processes, real files, real networking). Auto-graded items test *models and helpers*; local competence is covered by `rubric-self` checklists and the capstone.
5. **Recall of the 3.14 vs 3.15 differences** is deliberately not assessed with pass/fail items, to avoid teaching version trivia; it appears in explanations and troubleshooting.

---

## 7. Quality gates for every item (maps to `ASSESSMENT_TEMPLATE.md` §3 worksheet)

1. **Worksheet complete:** ID, placement, kind, `assessedBy`, prompt, distractor rationale or edge-case matrix, hints, explanation, verified `solutionCode`.
2. **Hints:** exactly 2–3 staged hints; Hint 1 names the mechanism without syntax; the last hint never contains the answer.
3. **Verification protocol:** `solutionCode` passes its harness (a) on Python 3.14 locally, (b) on Python 3.15 locally, (c) in Pyodide, all with zero warnings. The harness is also run against ≥ 3 deliberately wrong solutions (wrong boundary, mutates input, hard-coded) and **must fail each**.
4. **Explanations** state why the right answer works *and* why each tempting wrong answer fails.
5. **Distractors** are plausible learner errors (documented), never jokes; `correctAnswer` is a 0-based index re-checked after any option reordering.
6. **No answer leakage:** the prompt does not contain the key mechanism being tested; examples differ from Section B worked examples.
7. **Version discipline:** `questionVersion` `"1.0.0"` on creation; bump on prompt or grading-target change.

**ID convention.** Source documents disagree (`<chPrefix>-m1` in `ASSESSMENT_TEMPLATE.md`, `<prefix>01-p1` in the project instructions). Proposal: `py{NN}-p1..p3` (practice), `py{NN}-q1..q2` (questions), `py{NN}-mastery` (mastery) — e.g. `py07-p2`, `py07-mastery`. IDs are unique across the book and never renamed once published.

---

## 8. Completion semantics and pacing

- `minimumPracticeSolvedRatio` 1.0, all questions, mastery and experiment run required (blueprint §8). Because hints and post-attempt explanations exist, a stuck learner is not permanently blocked on auto items; rubric-self items are always completable. Revisit the ratio after a pilot (review §6).
- **Estimated item authoring load:** 126 items, of which ~63 need verified harnesses and ~21 mastery tasks need mutation-checked harnesses. This is the dominant production cost of the book (review §7).

---

## 9. Does the architecture detect shallow understanding? (self-test)

| Shallow strategy | Caught by |
|---|---|
| Memorising rules ("lists are mutable") without the model | same-code-different-object pairs; isolation asserts |
| Pattern-matching code from examples | transfer slots (Q2) and mastery on new data shapes |
| Brute force that "works" | counting harness, laziness probe |
| Hard-coding visible expected outputs | generated inputs; multiple properties; mutant checks |
| Writing tests that mirror the implementation | mutant-killing tests (Ch. 17) |
| Guessing MCQs | misconception-mapped distractors; multi-select; derived-value `numerical` |
| Copy-pasting local commands without understanding | observable rubric criteria; simulations that must be *explained* in short-answer once per module |

Residual weakness: local competence and written explanation are only lightly graded. That is the main reason the capstone and (optionally) externally reviewed work exist.
