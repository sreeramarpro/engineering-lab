---
name: curriculum-architect
description: >-
  Use this skill when designing a new Engineering Lab book or redesigning an archived subject
  (Linux, Git, Networking, Computer Science, or future domains): defining learner profiles,
  measurable learning outcomes, chapter sequences, prerequisite graphs, realistic time estimates,
  practical labs, and capstone alignment with Engineering Lab's package architecture.
---

# Curriculum Architect

Design complete, coherent engineering curricula aligned with Engineering Lab's Pack → Book → Chapter package architecture and first-principles teaching philosophy.

## Scope & Boundaries

- **Design-only:** Produce book blueprints, curriculum maps, prerequisite graphs, lab progressions, and chapter specifications. Do **not** bulk-author full chapter JSONs, modify shared Zod/TypeScript schemas, or alter application code.
- **Quality benchmark, not a rigid template:** Use `content/books/python-fundamentals/` (`Python Fundamentals: Engineering Edition`) as the quality bar for depth, internal mechanisms, troubleshooting, and practical rigor—not as a chapter count or structure to copy mechanically.
- **Preserve archived context:** When redesigning an archived subject in `content/archive/` (`linux-fundamentals`, `git-and-github`, `networking-fundamentals`, `computer-science-fundamentals`), inspect its preserved cross-book `pyf-*` prerequisites and outcomes before changing boundaries, and never modify the archived source files.

## Reference Repository Conventions

Before finalizing any design, inspect:
- `docs/curriculum-authoring/ENGINEERING_LAB_OVERVIEW.md`
- `docs/curriculum-authoring/CURRICULUM_STANDARDS.md`
- `docs/curriculum-authoring/BOOK_BLUEPRINT_TEMPLATE.md`
- `docs/curriculum-authoring/CHAPTER_SPEC_TEMPLATE.md`
- `docs/curriculum-authoring/PRACTICAL_LAB_TEMPLATE.md`
- `docs/curriculum-authoring/CONTENT_FORMAT_SPEC.md`
- `src/types/package.ts` & `src/lib/packages/schemas.ts` (read-only contract check)

## Workflow

1. **Anchor in verified research:** Consume the `academic-research` evidence register for the subject. Flag any unverified technical assumptions before locking chapter scope.
2. **Define learner profile & prerequisites:**
   - Specify assumed prior knowledge, OS/tooling environment (e.g., Windows, VS Code, WSL2 Ubuntu, local CLI vs. browser sandbox), and required vs. recommended entry prerequisites.
3. **Establish measurable learning outcomes:**
   - Write action-oriented outcomes (`BloomLevel`: `understand`, `apply`, `analyze`, `evaluate`, `create`) that can be demonstrated through exercises, labs, or capstone milestones.
4. **Architect modules & chapter sequence:**
   - Group chapters into logical modules (`moduleId`, `moduleTitle`).
   - Order chapters so every `prerequisites` and `prerequisiteConcepts` edge is satisfied strictly before use (no forward dependencies or circular loops).
   - Check for fragmentation (chapters too thin to stand alone), bloat (chapters mixing unrelated mental models), and redundant overlap with other books.
5. **Estimate realistic learning time:**
   - Assign `estimatedMinutes` per chapter and `estimatedHours` for the book based on actual reading, diagram study, experiments, guided practice, debugging, and mastery challenges.
6. **Design practical lab progression & capstone:**
   - Sequence practical tasks from scaffolded tracing/debugging to independent multi-step engineering labs and a cohesive book capstone (`projects/*.json`) that integrates core outcomes.
7. **Verify package-architecture alignment:**
   - Ensure planned IDs (`bookId`, `slug`, chapter IDs, objective IDs, exercise IDs), asset paths, and lifecycle metadata (`draft` / `pending_human_review`) conform to `BookManifest`, `CurriculumMap`, and `Chapter` contracts.

## Output & Handoff

Deliver structured design documents (Blueprint, Curriculum Map, Dependency Table, Chapter Specs) ready for independent review by `pedagogical-reviewer` prior to chapter authoring.
