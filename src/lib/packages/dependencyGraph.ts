import type {
  BookManifest,
  CompetencyDefinition,
  PackManifest,
  ProjectManifest,
} from '@/types/package';
import { parseSemver } from '@/lib/packages/schemas';

export type DependencyIssueCode =
  | 'MISSING_DEPENDENCY_REF'
  | 'INVALID_DEPENDENCY_ID'
  | 'CIRCULAR_DEPENDENCY'
  | 'VERSION_INCOMPATIBLE'
  | 'IMPOSSIBLE_PREREQUISITE_CHAIN';

export interface DependencyIssue {
  level: 'error' | 'warning';
  code: DependencyIssueCode;
  scope: string;
  message: string;
}

export interface DependencyValidationResult {
  ok: boolean;
  issues: DependencyIssue[];
}

export function satisfiesVersionConstraint(version: string, constraint: string): boolean {
  const actual = parseSemver(version);
  if (!actual) return false;
  const trimmed = constraint.trim();
  if (!trimmed || trimmed === '*') return true;

  if (trimmed.startsWith('^')) {
    const req = parseSemver(trimmed.slice(1));
    if (!req) return false;
    if (actual.major !== req.major) return false;
    if (actual.minor !== req.minor) return actual.minor > req.minor;
    return actual.patch >= req.patch;
  }

  if (trimmed.startsWith('~')) {
    const req = parseSemver(trimmed.slice(1));
    if (!req) return false;
    return actual.major === req.major && actual.minor === req.minor && actual.patch >= req.patch;
  }

  if (trimmed.startsWith('>=')) {
    const req = parseSemver(trimmed.slice(2));
    if (!req) return false;
    if (actual.major !== req.major) return actual.major > req.major;
    if (actual.minor !== req.minor) return actual.minor > req.minor;
    return actual.patch >= req.patch;
  }

  const exact = parseSemver(trimmed);
  if (!exact) return false;
  return (
    actual.major === exact.major &&
    actual.minor === exact.minor &&
    actual.patch === exact.patch
  );
}

function detectCycles(
  nodes: string[],
  edges: Map<string, string[]>,
  scopePrefix: string
): DependencyIssue[] {
  const issues: DependencyIssue[] = [];
  const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=visited
  const stack: string[] = [];

  const dfs = (node: string) => {
    state.set(node, 1);
    stack.push(node);
    const deps = edges.get(node) ?? [];
    for (const dep of deps) {
      const s = state.get(dep) ?? 0;
      if (s === 1) {
        const cycleStart = stack.indexOf(dep);
        const cyclePath = [...stack.slice(cycleStart), dep].join(' -> ');
        issues.push({
          level: 'error',
          code: 'CIRCULAR_DEPENDENCY',
          scope: `${scopePrefix}:${node}`,
          message: `Circular dependency detected: ${cyclePath}`,
        });
      } else if (s === 0 && edges.has(dep)) {
        dfs(dep);
      }
    }
    stack.pop();
    state.set(node, 2);
  };

  for (const node of nodes) {
    if ((state.get(node) ?? 0) === 0) {
      dfs(node);
    }
  }
  return issues;
}

export interface DependencyGraphInput {
  packs: PackManifest[];
  books: BookManifest[];
  competencies: CompetencyDefinition[];
  projects: ProjectManifest[];
}

export function validateDependencyGraph(input: DependencyGraphInput): DependencyValidationResult {
  const issues: DependencyIssue[] = [];
  const booksById = new Map(input.books.map((b) => [b.id, b]));
  const packsById = new Map(input.packs.map((p) => [p.id, p]));
  const compById = new Map(input.competencies.map((c) => [c.id, c]));
  const projectsById = new Map(input.projects.map((p) => [p.id, p]));

  // 1. Validate Book -> Book & Book -> Competency & Book -> Project references
  const bookEdges = new Map<string, string[]>();
  for (const book of input.books) {
    const deps: string[] = [];
    for (const prereq of book.bookPrerequisites ?? []) {
      if (!prereq.bookId.trim()) {
        issues.push({
          level: 'error',
          code: 'INVALID_DEPENDENCY_ID',
          scope: `book:${book.id}`,
          message: 'Book prerequisite has an empty bookId.',
        });
        continue;
      }
      if (prereq.bookId === book.id) {
        issues.push({
          level: 'error',
          code: 'CIRCULAR_DEPENDENCY',
          scope: `book:${book.id}`,
          message: `Book "${book.id}" cannot list itself as a prerequisite.`,
        });
        continue;
      }
      if (!booksById.has(prereq.bookId)) {
        issues.push({
          level: prereq.kind === 'hard' ? 'error' : 'warning',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `book:${book.id}`,
          message: `Book "${book.id}" references missing prerequisite book "${prereq.bookId}".`,
        });
      } else {
        deps.push(prereq.bookId);
      }
    }
    bookEdges.set(book.id, deps);

    for (const cid of book.competencyIds ?? []) {
      if (!compById.has(cid)) {
        issues.push({
          level: 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `book:${book.id}`,
          message: `Book "${book.id}" references unknown competency "${cid}".`,
        });
      }
    }
    for (const pid of book.projectRefs ?? []) {
      if (!projectsById.has(pid)) {
        issues.push({
          level: 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `book:${book.id}`,
          message: `Book "${book.id}" references unknown project "${pid}".`,
        });
      }
    }
  }
  issues.push(...detectCycles(Array.from(booksById.keys()), bookEdges, 'book'));

  // 2. Validate Competency -> Competency graph
  const compEdges = new Map<string, string[]>();
  for (const comp of input.competencies) {
    const deps: string[] = [];
    for (const pre of comp.prerequisites) {
      if (pre === comp.id) {
        issues.push({
          level: 'error',
          code: 'CIRCULAR_DEPENDENCY',
          scope: `competency:${comp.id}`,
          message: `Competency "${comp.id}" cannot require itself.`,
        });
      } else if (!compById.has(pre)) {
        issues.push({
          level: 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `competency:${comp.id}`,
          message: `Competency "${comp.id}" references missing prerequisite competency "${pre}".`,
        });
      } else {
        deps.push(pre);
      }
    }
    compEdges.set(comp.id, deps);
  }
  issues.push(...detectCycles(Array.from(compById.keys()), compEdges, 'competency'));

  // 3. Validate Project -> Book / Competency / Project graph
  const projectEdges = new Map<string, string[]>();
  for (const proj of input.projects) {
    const pDeps: string[] = [];
    for (const bid of proj.prerequisites.bookIds ?? []) {
      if (!booksById.has(bid)) {
        issues.push({
          level: 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `project:${proj.id}`,
          message: `Project "${proj.id}" references missing prerequisite book "${bid}".`,
        });
      }
    }
    for (const cid of [...proj.competencyIds, ...(proj.prerequisites.competencyIds ?? [])]) {
      if (!compById.has(cid)) {
        issues.push({
          level: 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `project:${proj.id}`,
          message: `Project "${proj.id}" references missing competency "${cid}".`,
        });
      }
    }
    for (const pid of proj.prerequisites.projectIds ?? []) {
      if (pid === proj.id) {
        issues.push({
          level: 'error',
          code: 'CIRCULAR_DEPENDENCY',
          scope: `project:${proj.id}`,
          message: `Project "${proj.id}" cannot require itself.`,
        });
      } else if (!projectsById.has(pid)) {
        issues.push({
          level: 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `project:${proj.id}`,
          message: `Project "${proj.id}" references missing prerequisite project "${pid}".`,
        });
      } else {
        pDeps.push(pid);
      }
    }
    projectEdges.set(proj.id, pDeps);
  }
  issues.push(...detectCycles(Array.from(projectsById.keys()), projectEdges, 'project'));

  // 4. Validate Pack -> Pack, Pack -> Book (versions & hard prereqs), Pack -> Competency / Project
  const packEdges = new Map<string, string[]>();
  for (const pack of input.packs) {
    const packDeps: string[] = [];
    for (const prePackId of pack.prerequisites?.packIds ?? []) {
      if (!packsById.has(prePackId)) {
        issues.push({
          level: 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `pack:${pack.id}`,
          message: `Pack "${pack.id}" references missing prerequisite pack "${prePackId}".`,
        });
      } else {
        packDeps.push(prePackId);
      }
    }
    packEdges.set(pack.id, packDeps);

    const packBookIds = new Set(pack.books.map((b) => b.bookId));
    for (const ref of pack.books) {
      const book = booksById.get(ref.bookId);
      if (!book) {
        issues.push({
          level: ref.lifecycleHint === 'proposed' ? 'warning' : 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `pack:${pack.id}:book:${ref.bookId}`,
          message: `Pack "${pack.id}" references book "${ref.bookId}" which is not present in canonical books.`,
        });
        continue;
      }

      if (
        book.lifecycleStatus !== 'proposed' &&
        !satisfiesVersionConstraint(book.contentVersion, ref.versionConstraint)
      ) {
        issues.push({
          level: 'error',
          code: 'VERSION_INCOMPATIBLE',
          scope: `pack:${pack.id}:book:${ref.bookId}`,
          message: `Book "${ref.bookId}" version "${book.contentVersion}" does not satisfy pack constraint "${ref.versionConstraint}".`,
        });
      }

      for (const prereq of book.bookPrerequisites ?? []) {
        if (prereq.kind === 'hard' && ref.required && !packBookIds.has(prereq.bookId)) {
          issues.push({
            level: 'error',
            code: 'IMPOSSIBLE_PREREQUISITE_CHAIN',
            scope: `pack:${pack.id}:book:${ref.bookId}`,
            message: `Required book "${ref.bookId}" has hard prerequisite "${prereq.bookId}" which is not included in pack "${pack.id}".`,
          });
        }
      }
    }

    for (const cid of pack.competencyIds ?? []) {
      if (!compById.has(cid)) {
        issues.push({
          level: 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `pack:${pack.id}`,
          message: `Pack "${pack.id}" references missing competency "${cid}".`,
        });
      }
    }

    for (const pref of pack.projectRefs ?? []) {
      if (!projectsById.has(pref.projectId)) {
        issues.push({
          level: 'error',
          code: 'MISSING_DEPENDENCY_REF',
          scope: `pack:${pack.id}`,
          message: `Pack "${pack.id}" references missing project "${pref.projectId}".`,
        });
      }
    }
  }
  issues.push(...detectCycles(Array.from(packsById.keys()), packEdges, 'pack'));

  return {
    ok: !issues.some((i) => i.level === 'error'),
    issues,
  };
}
