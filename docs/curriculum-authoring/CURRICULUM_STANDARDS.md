# Engineering Lab — Curriculum Standards

These standards are **mandatory** for all books and chapters authored for Engineering Lab. Quality takes strict priority over breadth or word count.

---

## 1. Pedagogical Depth Over Surface Summaries

Do **not** write blog-style bullets, tutorial fluff, or superficial AI summaries that name commands without explaining *why* they behave the way they do.

Every chapter must teach from **first principles**:
- Introduce abstractions only after showing the underlying problem they solve.
- Explain terminology immediately when first used (and register core terms in `glossary.json` and `explanation.definitions`).
- Never use misleading shortcuts that contradict real internals (e.g., never describe Python variables as "boxes containing values" instead of name-to-object bindings).

---

## 2. Standard Chapter Structure

A well-crafted Engineering Lab chapter addresses these 11 instructional concerns thoughtfully. Choose depths, code blocks, CLI breakdowns, and interactive formats that fit the **subject** rather than padding sections mechanically:

1. **Problem Introduction & Motivation (`shortDescription`, `objectives`, `learningObjectives`)**
   - State concrete engineering outcomes tied to measurable exercises/assessments (`assessedBy`).
2. **First-Principles Conceptual Explanation (`explanation.overview`, `whyItExists`, `problemItSolves`)**
   - Unpack *what* the concept is, *why* it exists, and *what breaks* without it.
3. **Internal Mechanisms & Terminology (`explanation.definitions`, `internals.mechanismSteps`, `internals.deepDiveNote`)**
   - Trace execution order, memory allocation, system calls, packets, or kernel/runtime state transitions step by step (`memoryOrStateNote`).
4. **Cause-and-Effect Explanations (`explanation.misconceptions`, `experiment.whyItHappens`)**
   - Contrast tempting myths against reality (`myth` → `reality`) and explain *why* observable outputs happen.
5. **Visual & Structural Understanding (`visualization`, `assets[]`)**
   - Provide either an explicitly registered interactive visualization ID or a clear declarative mental-model specification + safe local SVG diagram (`assets/`).
6. **Demonstrations & Worked Examples (`explanation.codeExamples`, `explanation.commandExamples`)**
   - Supply runnable, idiomatic Python 3.14 snippets or real terminal commands broken down token by token (`command`, `summary`, `parts`, `sampleOutput`).
7. **Interactive Experiments (`experiment`)**
   - Provide self-contained `starterCode`, exploratory `suggestedTweaks`, clear `runtime` labeling (`pyodide` vs `wsl-local` / `git-sim` / `network-sim` / `declarative`), and authentic local terminal steps (`localGuide`).
   - **Never pretend browser simulations modify the learner's real OS, filesystem, or remote Git repository.**
8. **Practical Engineering Exercises (`practice[]`)**
   - Include varied active formats (`mcq`, `predict-output`, `fill-code`, `debug`, `coding`) tailored to the concept.
   - Reveal answers *only* through submission feedback + staged hints (`hints[]`, 1–3 steps) + post-attempt `explanation`.
9. **Debugging & Troubleshooting (`troubleshooting[]`)**
   - Document authentic real-world failure modes (`symptom`, `cause`, `fix`) engineers encounter in practice.
10. **Conceptual & Practical Assessments (`assessment.questions`, `assessment.masteryChallenge`)**
    - Combine reasoning checks with an independent implementation or diagnostic mastery challenge verified by deterministic checks (`pythonTestHarness` or structured `correctAnswer`).
11. **Real-World Engineering Applications (`practicalApplication`)**
    - Ground the concept in specific engineering roles (`Backend Engineer`, `SRE`, `Systems Engineer`, `Data Engineer`) and concrete production scenarios.

---

## 3. Subject Adaptation Guidelines

Choose the execution runtime and exercise style appropriate to the domain:

| Domain | `experiment.runtime` | Appropriate Labs & Mastery Challenges |
|---|---|---|
| Python / Algorithms / Data Structures | `pyodide` | Real Python 3.14 code in browser Pyodide + deterministic `assert` test harness (`pythonTestHarness`) + local `python file.py` guide. |
| Linux / OS / CLI | `wsl-local` | Browser-safe Python/state simulation explicitly labeled as a simulation **plus** exact Ubuntu WSL2 terminal commands to verify on the learner's machine. |
| Git & GitHub | `git-sim` | Interactive state simulation of DAG / branch pointers **plus** authentic local `git` CLI commands. |
| Networking | `network-sim` | Packet/socket/protocol trace demonstrations in browser **plus** `dig`, `curl`, `ss`, or TLS verification commands locally. |
| Conceptual / System Architecture | `declarative` | Worked memory/CPU/storage traces, mathematical walkthroughs, or Python simulation models. |

---

## 4. Formatting & Rich Content Block Rules

- **Prefer `contentBlocks[]` (`contentSchemaVersion: "1.0.0"`) for new chapters**: Use structured `heading`, `paragraph` (with typed `text`, `bold`, `italic`, `code`, `math`, and safe `link` runs), ordered/unordered `list`, syntax-highlighted `code` (with `expectedOutput` & `highlightLines`), responsive `table`, `callout` (`note`, `warning`, `important-concept`, `tip`), offline `diagram`, `visualization`, and offline `math` blocks rather than cramming code or tables inside flat strings.
- **No raw HTML or executable scripts**: Imported packages must remain declarative JSON + local static SVG/image assets without CDN URLs.
- **Plain legacy fallback strings**: When populating legacy `overview`, `whyItExists`, `detail`, `prompt`, or `explanation` strings, write clean plain-text paragraphs (no Markdown `#` headings or Markdown tables inside strings).
- **Line-oriented conciseness**: Aim for 2–4 focused sentences per paragraph, pairing abstract claims with concrete values, memory effects, or examples.
- **No fabricated claims**: Only cite Python 3.14 features, POSIX flags, RFC behaviors, and CLI outputs you have verified directly.
- **Truthful lifecycle metadata**: Newly authored books MUST remain `"lifecycleStatus": "draft"` and `"pedagogicalVerification": "pending_human_review"` until independently reviewed and approved by a human maintainer.
