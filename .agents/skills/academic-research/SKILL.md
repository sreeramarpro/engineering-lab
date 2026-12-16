---
name: academic-research
description: >-
  Use this skill when researching technical or academic subjects for Engineering Lab curricula
  from authoritative primary sources, verifying technical claims, resolving version-specific
  behavior, or building a structured research evidence register before curriculum design or authoring.
---

# Academic Research

Conduct rigorous, primary-source technical research for Engineering Lab books (Linux, Git, Networking, Computer Science, Python, and future subjects) without fabricating citations, experiments, or verification results.

## Scope & Boundaries

- **Read-only research:** Gather, verify, and document evidence. Do **not** modify curriculum JSON files, package schemas, or application code.
- **No fabricated evidence:** Never invent URLs, RFC numbers, man-page flags, benchmark numbers, or execution outputs. If a source cannot be accessed or verified, mark it `Unverified` and state why.
- **Separation of roles:** Hand off verified evidence registers to `curriculum-architect` for curriculum design, and provide source baselines for `pedagogical-reviewer` audits.

## Source Hierarchy (Prefer Top-Down)

1. **Primary standards & specifications:** RFCs (IETF), POSIX / IEEE Std 1003.1, ISO standards, language/runtime specifications.
2. **Official documentation & man pages:** Upstream project docs (e.g., Linux `man-pages`, `systemd` docs, Git official docs, Python docs, MDN).
3. **Peer-reviewed papers & canonical textbooks:** Standard academic or systems texts when explaining underlying theory or algorithms.
4. **Secondary articles/blogs:** Use only for supplementary examples or mental models; never treat as sole authority for semantics or edge-case behavior.

## Evidence Classification

Classify every non-trivial technical claim into one of three categories:

1. **Verified Fact:** Directly confirmed in an authoritative primary source or observed via actual execution in the target environment.
2. **Implementation-Specific Behavior:** True for a specific kernel, shell, runtime, distro, or tool version (e.g., GNU coreutils vs. BSD/macOS, Ubuntu WSL2 vs. bare-metal systemd, Pyodide Python 3.12.7 vs. local Python 3.14.7). Always state the exact version/platform scope.
3. **Interpretation / Pedagogical Framing:** Explanatory analogy, engineering trade-off, or design heuristic. Label clearly so learners do not mistake heuristics for invariants.

## Workflow

1. **Define target environment & version scope:** Record the OS, runtime, and tool versions relevant to the subject before collecting sources.
2. **Gather primary sources:** Search and read official documentation, specifications, or local runtime behavior.
3. **Cross-check conflicts & deprecations:** When two sources disagree or behavior changed across versions, document both versions, note the deprecation/changeover, and identify which applies to Engineering Lab's target environment.
4. **Build the Research Evidence Register:** Record findings in a structured table or `sources.md` artifact containing:
   - Claim / Topic ID
   - Statement (concise, testable)
   - Classification (`Verified Fact` | `Implementation-Specific` | `Interpretation`)
   - Source Title & Section/Anchor
   - Canonical URL
   - Version / Platform Scope
   - Verification Status (`Verified` | `Version-Dependent` | `Conflicting` | `Unverified`)
5. **Summarize open gaps:** List any claims that require local environment testing (e.g., WSL2/Ubuntu or local CLI execution) before chapters are authored.

## Verification Checklist

- Every URL and section reference was directly observed in tool output or official docs.
- Every version-sensitive behavior explicitly states its version/platform.
- Conflicting or outdated sources are flagged rather than silently averaged.
- Zero curriculum content files were altered during research.
