import {
  CAREER_ROLES,
  CURRICULUM_BOOKS,
  CURRICULUM_PROJECTS,
  CURRICULUM_VERSION,
  CURRENT_ASSESSMENT_GATE_VERSION,
  CURRENT_DIAGNOSTIC_VERSION,
  getCareerRoleById,
  getCurriculumBookById,
  MILESTONES,
  PLACEMENT_ASSESSMENTS,
} from '@/lib/pathways/curriculumData';
import {
  AcademicLifecycleStatus,
  AssessmentAttemptRecord,
  CareerRoleSpec,
  CurriculumBookSpec,
  DiagnosticDomainId,
  DiagnosticWaiverScope,
  LearnerRoleSelection,
  RoleBookRelevanceEntry,
  RoleId,
} from '@/lib/pathways/types';

export const ROLE_SELECTION_STORAGE_KEY = 'engineering-lab.role-selection.v2';
export const ROLE_SELECTION_UPDATED_EVENT = 'engineering-lab:role-selection-updated';

export const LIFECYCLE_STATUS_LABELS: Record<AcademicLifecycleStatus, string> = {
  published: 'Published & Available',
  draft: 'Draft',
  'blueprint-approved': 'Blueprint Approved',
  'blueprint-under-review': 'Blueprint Under Review',
  'authoring-planned': 'Authoring Planned',
  'authoring-in-progress': 'Authoring in Progress',
  proposed: 'Proposed',
  optional: 'Optional Extension',
  'planned-future-work': 'Planned Future Work',
};

export interface CatalogLifecycleEntry {
  bookId: string;
  lifecycleStatus: string;
}

export function buildCatalogStatusMap(
  catalogBooks: CatalogLifecycleEntry[]
): Map<string, AcademicLifecycleStatus> {
  const map = new Map<string, AcademicLifecycleStatus>();
  for (const cb of catalogBooks) {
    if (cb.lifecycleStatus === 'published') {
      map.set(cb.bookId, 'published');
    } else if (cb.lifecycleStatus === 'draft') {
      map.set(cb.bookId, 'draft');
    } else if (cb.lifecycleStatus === 'proposed') {
      map.set(cb.bookId, 'proposed');
    }
  }
  return map;
}

export function resolveCanonicalBookStatus(
  book: Pick<CurriculumBookSpec, 'id' | 'defaultStatus'>,
  catalogStatusMap: Map<string, AcademicLifecycleStatus>
): AcademicLifecycleStatus {
  return catalogStatusMap.get(book.id) ?? book.defaultStatus;
}

export interface BookActionDescriptor {
  label: string;
  href: string;
  installable: boolean;
}

export function getBookActionDescriptor(
  book: Pick<CurriculumBookSpec, 'id' | 'hasCatalogPage'>,
  status: AcademicLifecycleStatus
): BookActionDescriptor {
  if (status === 'published' && book.hasCatalogPage) {
    return {
      label: 'Open Book in Catalog',
      href: `/catalog/books/${book.id}`,
      installable: true,
    };
  }
  if (status === 'proposed' && book.hasCatalogPage) {
    return {
      label: 'Preview Book Roadmap',
      href: `/catalog/books/${book.id}`,
      installable: false,
    };
  }
  if (status === 'blueprint-approved') {
    return {
      label: 'View Approved Blueprint',
      href: `/curriculum#book-${book.id}`,
      installable: false,
    };
  }
  if (status === 'authoring-in-progress') {
    return {
      label: 'View Development Status',
      href: `/curriculum#book-${book.id}`,
      installable: false,
    };
  }
  return {
    label: book.hasCatalogPage ? 'Preview Book Roadmap' : 'View Approved Blueprint',
    href: book.hasCatalogPage ? `/catalog/books/${book.id}` : `/curriculum#book-${book.id}`,
    installable: false,
  };
}

export function createDefaultRoleSelection(
  primaryRoleId: RoleId = 'role-data-engineer'
): LearnerRoleSelection {
  return {
    schemaVersion: 2,
    curriculumVersion: CURRICULUM_VERSION,
    primaryRoleId,
    secondaryFocusRoleId: undefined,
    bookProgress: {},
    completedMilestones: {},
    diagnosticAttempts: [],
    completedProjects: {},
    assessmentAttempts: [],
  };
}

export function loadLearnerRoleSelection(): LearnerRoleSelection {
  if (typeof window === 'undefined') {
    return createDefaultRoleSelection();
  }
  try {
    const raw = window.localStorage.getItem(ROLE_SELECTION_STORAGE_KEY);
    if (!raw) return createDefaultRoleSelection();
    const parsed = JSON.parse(raw) as Partial<LearnerRoleSelection>;
    if (parsed.schemaVersion !== 2 || !parsed.primaryRoleId || !getCareerRoleById(parsed.primaryRoleId)) {
      return createDefaultRoleSelection();
    }
    return {
      schemaVersion: 2,
      curriculumVersion: parsed.curriculumVersion ?? CURRICULUM_VERSION,
      primaryRoleId: parsed.primaryRoleId,
      secondaryFocusRoleId:
        parsed.secondaryFocusRoleId && getCareerRoleById(parsed.secondaryFocusRoleId)
          ? parsed.secondaryFocusRoleId
          : undefined,
      bookProgress: parsed.bookProgress ?? {},
      completedMilestones: parsed.completedMilestones ?? {},
      diagnosticAttempts: Array.isArray(parsed.diagnosticAttempts) ? parsed.diagnosticAttempts : [],
      completedProjects: parsed.completedProjects ?? {},
      assessmentAttempts: Array.isArray(parsed.assessmentAttempts) ? parsed.assessmentAttempts : [],
    };
  } catch {
    return createDefaultRoleSelection();
  }
}

export function saveLearnerRoleSelection(selection: LearnerRoleSelection): LearnerRoleSelection {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ROLE_SELECTION_STORAGE_KEY, JSON.stringify(selection));
      window.dispatchEvent(new CustomEvent(ROLE_SELECTION_UPDATED_EVENT));
    } catch {
      // ignore storage quota errors
    }
  }
  return selection;
}

export interface DerivedDiagnosticState {
  activeWaiverScope: DiagnosticWaiverScope;
  perDomainAttemptsIn30d: Record<DiagnosticDomainId, number>;
  lockedDomains: DiagnosticDomainId[];
  cooldownUntil: string | null;
}

export function deriveDiagnosticState(
  selection: LearnerRoleSelection,
  asOfMs: number = Date.now()
): DerivedDiagnosticState {
  const currentAttempts = selection.diagnosticAttempts.filter(
    (a) => a.diagnosticId === 'diag-ml-math' && a.diagnosticVersion === CURRENT_DIAGNOSTIC_VERSION
  );

  let activeWaiverScope: DiagnosticWaiverScope = 'none';
  for (const att of currentAttempts) {
    if (att.overallOutcome === 'passed-full') {
      activeWaiverScope = 'full-ai1';
      break;
    }
    if (att.overallOutcome === 'passed-dl-prereq') {
      activeWaiverScope = 'dl-prereq-only';
    }
  }

  const thirtyDaysAgoMs = asOfMs - 30 * 24 * 60 * 60 * 1000;
  const perDomainAttemptsIn30d: Record<DiagnosticDomainId, number> = {
    D1: 0,
    D2: 0,
    D3: 0,
    D4: 0,
  };

  let latestFailedMs = 0;
  for (const att of currentAttempts) {
    const t = Date.parse(att.attemptedAt);
    if (Number.isFinite(t) && t >= thirtyDaysAgoMs && t <= asOfMs) {
      for (const dom of att.failedDomains) {
        perDomainAttemptsIn30d[dom] += 1;
      }
    }
    if (att.failedDomains.length > 0 && Number.isFinite(t) && t > latestFailedMs) {
      latestFailedMs = t;
    }
  }

  const lockedDomains = (['D1', 'D2', 'D3', 'D4'] as DiagnosticDomainId[]).filter(
    (d) => perDomainAttemptsIn30d[d] >= 2
  );
  const cooldownMs = latestFailedMs > 0 ? latestFailedMs + 7 * 24 * 60 * 60 * 1000 : 0;
  const cooldownUntil = cooldownMs > asOfMs ? new Date(cooldownMs).toISOString() : null;

  return {
    activeWaiverScope,
    perDomainAttemptsIn30d,
    lockedDomains,
    cooldownUntil,
  };
}

export function doesAttemptSatisfyRoleGate(
  attempt: AssessmentAttemptRecord,
  roleId: RoleId
): boolean {
  if (
    attempt.assessmentVersion !== CURRENT_ASSESSMENT_GATE_VERSION ||
    !attempt.passedAllFloors ||
    !attempt.passedOverall
  ) {
    return false;
  }
  if (attempt.assessmentId === 'PA-1') {
    if (roleId === 'role-analytics-engineer') {
      return (
        attempt.roleContext === 'role-analytics-engineer' ||
        attempt.roleContext === 'role-data-engineer' ||
        attempt.roleContext === 'role-data-platform-engineer'
      );
    }
    // Data Engineer & Data Platform Engineer require full EXPLAIN scope
    return (
      attempt.roleContext === 'role-data-engineer' ||
      attempt.roleContext === 'role-data-platform-engineer'
    );
  }
  if (attempt.assessmentId === 'PA-3') {
    if (roleId === 'role-data-platform-engineer') return attempt.trackVariant === 'data';
    if (roleId === 'role-ai-platform-engineer') return attempt.trackVariant === 'ai';
    return false;
  }
  return true;
}

export function deriveValidPassedAssessments(
  selection: LearnerRoleSelection,
  roleId: RoleId
): Set<'PA-1' | 'PA-2' | 'PA-3'> {
  const passed = new Set<'PA-1' | 'PA-2' | 'PA-3'>();
  for (const att of selection.assessmentAttempts) {
    if (doesAttemptSatisfyRoleGate(att, roleId)) {
      passed.add(att.assessmentId);
    }
  }
  return passed;
}

export function deriveActiveRemediationLocks(
  selection: LearnerRoleSelection
): Record<string, string[]> {
  const latestByKey = new Map<string, AssessmentAttemptRecord>();
  for (const att of selection.assessmentAttempts) {
    if (att.assessmentVersion !== CURRENT_ASSESSMENT_GATE_VERSION) continue;
    const key = `${att.assessmentId}::${att.roleContext}::${att.trackVariant ?? 'default'}`;
    const prev = latestByKey.get(key);
    if (!prev || att.attemptNumber > prev.attemptNumber) {
      latestByKey.set(key, att);
    }
  }
  const locks: Record<string, string[]> = {};
  for (const [key, att] of latestByKey.entries()) {
    if ((!att.passedAllFloors || !att.passedOverall) && att.remediationLockChapters.length > 0) {
      locks[key] = att.remediationLockChapters;
    }
  }
  return locks;
}

export type RoleReadinessStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Curriculum Complete'
  | 'Role-Ready Candidate';

export interface RolePathwaySummary {
  role: CareerRoleSpec;
  essentialUnits: RoleBookRelevanceEntry[];
  recommendedUnits: RoleBookRelevanceEntry[];
  optionalUnits: RoleBookRelevanceEntry[];
  completedEssentialUnitIds: string[];
  waivedUnitIds: string[];
  effectiveEssentialUnitCount: number;
  completedEssentialUnitCount: number;
  completedProjectIds: string[];
  passedAssessmentIds: ('PA-1' | 'PA-2' | 'PA-3')[];
  activeRemediationLocks: Record<string, string[]>;
  diagnosticState: DerivedDiagnosticState;
  creditedHours: number;
  remainingHours: number;
  installedEssentialBookCount: number;
  readinessStatus: RoleReadinessStatus;
}

export function isUnitCompleted(
  unitId: string,
  selection: LearnerRoleSelection,
  roleId: RoleId,
  diagState: DerivedDiagnosticState
): { completed: boolean; waived: boolean; creditedHours: number } {
  if (unitId === 'n1-rag-milestone') {
    const done = Boolean(selection.completedMilestones['n1-rag-milestone']) ||
      Boolean(selection.bookProgress['nosql-document-cache-search']?.completedAt);
    return { completed: done, waived: false, creditedHours: done ? MILESTONES['n1-rag-milestone'].estimatedHours : 0 };
  }

  const book = getCurriculumBookById(unitId);
  if (!book) return { completed: false, waived: false, creditedHours: 0 };

  if (selection.bookProgress[unitId]?.completedAt) {
    return { completed: true, waived: false, creditedHours: book.estimatedHours };
  }

  if (unitId === 'math-and-statistics-for-ml') {
    if (diagState.activeWaiverScope === 'full-ai1') {
      return { completed: true, waived: true, creditedHours: book.estimatedHours };
    }
    if (diagState.activeWaiverScope === 'dl-prereq-only') {
      const m3Done = Boolean(selection.completedMilestones['ai1-m3-stats']);
      if (roleId === 'role-applied-ai-engineer') {
        // Applied AI unlocks AI3 with dl-prereq-only (22.5h waived)
        return { completed: true, waived: true, creditedHours: m3Done ? 28.0 : 22.5 };
      }
      // AI/ML & AI Platform require full AI1 competence (22.5h waived, 5.5h ai1-m3-stats remaining)
      return { completed: m3Done, waived: m3Done, creditedHours: m3Done ? 28.0 : 22.5 };
    }
  }

  return { completed: false, waived: false, creditedHours: 0 };
}

export function computeRolePathwaySummary(
  roleId: RoleId,
  selection: LearnerRoleSelection,
  installedBookIds: Set<string>,
  asOfMs: number = Date.now()
): RolePathwaySummary {
  const role = getCareerRoleById(roleId) ?? CAREER_ROLES[0];
  const diagState = deriveDiagnosticState(selection, asOfMs);
  const passedSet = deriveValidPassedAssessments(selection, role.id);
  const locks = deriveActiveRemediationLocks(selection);

  const essentialUnits = role.relevanceEntries.filter(
    (e) => e.relevance === 'essential' || e.relevance === 'essential-prereq'
  );
  const recommendedUnits = role.relevanceEntries.filter((e) => e.relevance === 'recommended');
  const optionalUnits = role.relevanceEntries.filter((e) => e.relevance === 'optional');

  const completedEssentialUnitIds: string[] = [];
  const waivedUnitIds: string[] = [];
  let creditedBookAndMilestoneHours = 0;
  let installedEssentialBookCount = 0;

  for (const entry of essentialUnits) {
    if (installedBookIds.has(entry.unitId)) {
      installedEssentialBookCount += 1;
    }
    const status = isUnitCompleted(entry.unitId, selection, role.id, diagState);
    if (status.completed) {
      completedEssentialUnitIds.push(entry.unitId);
    }
    if (status.waived) {
      waivedUnitIds.push(entry.unitId);
    }
    creditedBookAndMilestoneHours += status.creditedHours;
  }

  const completedProjectIds = role.requiredProjectIds.filter(
    (pid) => Boolean(selection.completedProjects[pid]?.passed)
  );
  const creditedProjectHours = completedProjectIds.reduce((sum, pid) => {
    const p = CURRICULUM_PROJECTS.find((item) => item.id === pid);
    return sum + (p?.estimatedHours ?? 0);
  }, 0);

  const passedAssessmentIds = role.requiredAssessmentIds.filter((aid) => passedSet.has(aid));
  const creditedAssessmentHours = passedAssessmentIds.reduce((sum, aid) => {
    const a = PLACEMENT_ASSESSMENTS.find((item) => item.id === aid);
    return sum + (a?.durationHours ?? 0);
  }, 0);

  const creditedHours =
    Math.round((creditedBookAndMilestoneHours + creditedProjectHours + creditedAssessmentHours) * 10) / 10;
  const remainingHours = Math.max(
    0,
    Math.round((role.verifiedTotalHours - creditedHours) * 10) / 10
  );

  const allBooksDone = completedEssentialUnitIds.length === essentialUnits.length;
  const allProjectsDone = completedProjectIds.length === role.requiredProjectIds.length;
  const allAssessmentsDone = passedAssessmentIds.length === role.requiredAssessmentIds.length;

  let readinessStatus: RoleReadinessStatus = 'Not Started';
  if (allBooksDone && allProjectsDone && allAssessmentsDone) {
    readinessStatus = 'Role-Ready Candidate';
  } else if (allBooksDone) {
    readinessStatus = 'Curriculum Complete';
  } else if (
    creditedHours > 0 ||
    installedEssentialBookCount > 0 ||
    Object.keys(selection.bookProgress).length > 0
  ) {
    readinessStatus = 'In Progress';
  }

  return {
    role,
    essentialUnits,
    recommendedUnits,
    optionalUnits,
    completedEssentialUnitIds,
    waivedUnitIds,
    effectiveEssentialUnitCount: essentialUnits.length,
    completedEssentialUnitCount: completedEssentialUnitIds.length,
    completedProjectIds,
    passedAssessmentIds,
    activeRemediationLocks: locks,
    diagnosticState: diagState,
    creditedHours,
    remainingHours,
    installedEssentialBookCount,
    readinessStatus,
  };
}

export interface CareerSwitchDelta {
  fromRole: CareerRoleSpec;
  toRole: CareerRoleSpec;
  sharedEssentialUnitIds: string[];
  sharedProjectIds: string[];
  sharedOverlapHours: number;
  creditedProgressHours: number;
  retainedBreadthHours: number;
  remainingDeltaHours: number;
}

export function computeCareerSwitchDelta(
  fromRoleId: RoleId,
  toRoleId: RoleId,
  selection: LearnerRoleSelection
): CareerSwitchDelta {
  const fromRole = getCareerRoleById(fromRoleId) ?? CAREER_ROLES[0];
  const toRole = getCareerRoleById(toRoleId) ?? CAREER_ROLES[1];

  const fromEssential = new Set(
    fromRole.relevanceEntries
      .filter((e) => e.relevance === 'essential' || e.relevance === 'essential-prereq')
      .map((e) => e.unitId)
  );
  const toEssential = new Set(
    toRole.relevanceEntries
      .filter((e) => e.relevance === 'essential' || e.relevance === 'essential-prereq')
      .map((e) => e.unitId)
  );

  const sharedEssentialUnitIds: string[] = [];
  let sharedUnitHours = 0;

  for (const unitId of toEssential) {
    const directlyShared = fromEssential.has(unitId);
    const n1CarriedOver =
      unitId === 'nosql-document-cache-search' && fromEssential.has('n1-rag-milestone');
    if (directlyShared || n1CarriedOver) {
      sharedEssentialUnitIds.push(unitId);
      if (unitId === 'n1-rag-milestone') {
        sharedUnitHours += MILESTONES['n1-rag-milestone'].estimatedHours;
      } else if (n1CarriedOver) {
        sharedUnitHours += MILESTONES['n1-rag-milestone'].estimatedHours;
      } else {
        sharedUnitHours += getCurriculumBookById(unitId)?.estimatedHours ?? 0;
      }
    }
  }

  const sharedProjectIds = toRole.requiredProjectIds.filter((pid) =>
    fromRole.requiredProjectIds.includes(pid)
  );
  const sharedProjectHours = sharedProjectIds.reduce((sum, pid) => {
    return sum + (CURRICULUM_PROJECTS.find((p) => p.id === pid)?.estimatedHours ?? 0);
  }, 0);

  const sharedAssessments = toRole.requiredAssessmentIds.filter(
    (aid) => fromRole.requiredAssessmentIds.includes(aid) && aid !== 'PA-3'
  );
  const sharedAssessmentHours = sharedAssessments.reduce((sum, aid) => {
    if (aid === 'PA-1' && fromRole.id === 'role-analytics-engineer' && toRole.id !== 'role-analytics-engineer') {
      return sum; // Analytics Eng PA-1 does not satisfy full EXPLAIN PA-1
    }
    return sum + (PLACEMENT_ASSESSMENTS.find((a) => a.id === aid)?.durationHours ?? 0);
  }, 0);

  const sharedOverlapHours =
    Math.round((sharedUnitHours + sharedProjectHours + sharedAssessmentHours) * 10) / 10;

  const targetSummary = computeRolePathwaySummary(toRoleId, selection, new Set());
  let totalCompletedGlobalHours = 0;
  for (const book of CURRICULUM_BOOKS) {
    if (selection.bookProgress[book.id]?.completedAt) {
      totalCompletedGlobalHours += book.estimatedHours;
    }
  }
  if (
    selection.completedMilestones['n1-rag-milestone'] &&
    !selection.bookProgress['nosql-document-cache-search']?.completedAt
  ) {
    totalCompletedGlobalHours += MILESTONES['n1-rag-milestone'].estimatedHours;
  }
  for (const proj of CURRICULUM_PROJECTS) {
    if (selection.completedProjects[proj.id]?.passed) {
      totalCompletedGlobalHours += proj.estimatedHours;
    }
  }

  const retainedBreadthHours = Math.max(
    0,
    Math.round((totalCompletedGlobalHours - targetSummary.creditedHours) * 10) / 10
  );

  return {
    fromRole,
    toRole,
    sharedEssentialUnitIds,
    sharedProjectIds,
    sharedOverlapHours,
    creditedProgressHours: targetSummary.creditedHours,
    retainedBreadthHours,
    remainingDeltaHours: targetSummary.remainingHours,
  };
}
