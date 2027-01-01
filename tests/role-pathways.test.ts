import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CAREER_ROLES,
  CURRICULUM_BOOKS,
  CURRICULUM_PACKS,
  CURRICULUM_PROJECTS,
  CURRENT_ASSESSMENT_GATE_VERSION,
  CURRENT_DIAGNOSTIC_VERSION,
  DSA_TIERS,
  ECOSYSTEM_TOTALS,
  getCareerRoleById,
  PLACEMENT_ASSESSMENTS,
} from '../src/lib/pathways/curriculumData';
import {
  computeCareerSwitchDelta,
  computeRolePathwaySummary,
  createDefaultRoleSelection,
  deriveActiveRemediationLocks,
  deriveDiagnosticState,
  deriveValidPassedAssessments,
  getBookActionDescriptor,
} from '../src/lib/pathways/pathwayEngine';

test('All 10 Packs, 31 Core Books, 3 DSA Tiers, 10 Projects, and 3 Assessments match reconciled totals', () => {
  assert.equal(CURRICULUM_PACKS.length, 10);
  assert.equal(CURRICULUM_BOOKS.filter((b) => b.isCoreBook).length, 31);
  assert.equal(DSA_TIERS.length, 3);
  assert.equal(CURRICULUM_PROJECTS.length, 10);
  assert.equal(PLACEMENT_ASSESSMENTS.length, 3);

  const packBooksSum = Math.round(CURRICULUM_PACKS.reduce((s, p) => s + p.estimatedHours, 0) * 10) / 10;
  assert.equal(packBooksSum, ECOSYSTEM_TOTALS.packBooksHours);

  const dsaTotal = DSA_TIERS.reduce((s, t) => s + t.estimatedHours, 0);
  assert.equal(dsaTotal, 96.0);

  const coreBooksSum = Math.round(CURRICULUM_BOOKS.reduce((s, b) => s + b.estimatedHours, 0) * 10) / 10;
  assert.equal(coreBooksSum, ECOSYSTEM_TOTALS.coreBooksHours);

  const projSum = CURRICULUM_PROJECTS.reduce((s, p) => s + p.estimatedHours, 0);
  assert.equal(projSum, ECOSYSTEM_TOTALS.projectsHours);

  const paSum = PLACEMENT_ASSESSMENTS.reduce((s, a) => s + a.durationHours, 0);
  assert.equal(paSum, ECOSYSTEM_TOTALS.assessmentsHours);

  assert.equal(coreBooksSum + projSum + paSum, ECOSYSTEM_TOTALS.mandatoryTotalHours);
  assert.equal(CURRICULUM_PACKS[8].id, 'platform-engineering-distributed-systems');
  assert.equal(CURRICULUM_PACKS[9].id, 'production-mlops-ai-infrastructure');
});

test('All 6 Career Roles have exact verified totals and non-installable blueprint books stay unpublished', () => {
  assert.equal(CAREER_ROLES.length, 6);

  const expectedTotals: Record<string, number> = {
    'role-analytics-engineer': 319.6,
    'role-data-engineer': 584.6,
    'role-data-platform-engineer': 722.6,
    'role-aiml-engineer': 502.6,
    'role-applied-ai-engineer': 458.6,
    'role-ai-platform-engineer': 658.1,
  };

  for (const role of CAREER_ROLES) {
    assert.equal(role.verifiedTotalHours, expectedTotals[role.id]);
    const componentSum =
      Math.round(
        (role.essentialBookHours +
          role.essentialMilestoneHours +
          role.essentialProjectHours +
          role.essentialAssessmentHours) *
          10
      ) / 10;
    assert.equal(componentSum, role.verifiedTotalHours);
  }

  const ae = getCareerRoleById('role-analytics-engineer')!;
  const aeSpark = ae.relevanceEntries.find((e) => e.unitId === 'distributed-batch-and-spark');
  assert.equal(aeSpark?.relevance, 'optional');

  const appAi = getCareerRoleById('role-applied-ai-engineer')!;
  const appAiN1 = appAi.relevanceEntries.find((e) => e.unitId === 'n1-rag-milestone');
  assert.equal(appAiN1?.relevance, 'essential-prereq');

  // Blueprint-approved books must not be marked published
  const blueprintBooks = CURRICULUM_BOOKS.filter((b) => !b.hasCatalogPage);
  assert.equal(blueprintBooks.length, 16);
  for (const b of blueprintBooks) {
    assert.notEqual(b.defaultStatus, 'published');
  }
});

test('Career switching preserves completed progress and computes exact overlap/delta math', () => {
  const selection = createDefaultRoleSelection('role-aiml-engineer');
  const sharedDeBooks = [
    'python',
    'linux',
    'git',
    'networking',
    'dsa',
    'sql-foundations',
    'analytical-sql',
    'relational-database-design',
    'fastapi-backend-engineering',
    'data-pipeline-quality-formats',
    'containers-and-ci-automation',
    'cloud-foundations-object-storage',
  ];
  const aiOnlyBooks = [
    'math-and-statistics-for-ml',
    'data-prep-and-classical-ml',
    'deep-learning-and-transformers',
    'llm-rag-and-vector-systems',
    'mlops-and-model-serving',
  ];
  for (const id of [...sharedDeBooks, ...aiOnlyBooks]) {
    selection.bookProgress[id] = {
      bookId: id,
      bookVersion: '1.0.0',
      completedChapterIds: ['ch-1'],
      masteredChapterIds: ['ch-1'],
      completedAt: '2027-01-01T00:00:00Z',
    };
  }
  selection.completedMilestones['n1-rag-milestone'] = {
    milestoneId: 'n1-rag-milestone',
    parentBookId: 'nosql-document-cache-search',
    requiredChapterIds: ['nsq1-03', 'nsq1-04', 'nsq1-08'],
    achievedAt: '2027-01-01T00:00:00Z',
  };
  for (const pid of ['PRJ-0', 'PRJ-6', 'PRJ-7', 'PRJ-8']) {
    selection.completedProjects[pid] = {
      projectId: pid,
      projectVersion: '1.0.0',
      passed: true,
      verifiedAt: '2027-01-01T00:00:00Z',
    };
  }

  const delta = computeCareerSwitchDelta('role-aiml-engineer', 'role-data-engineer', selection);
  assert.equal(delta.sharedOverlapHours, 309.1);
  assert.equal(delta.creditedProgressHours, 309.1);
  assert.equal(delta.remainingDeltaHours, 275.5);
  assert.equal(delta.retainedBreadthHours, 191.0); // 130h AI1..5 + 9h n1-rag + 52h PRJ-6,7,8
});

test('Diagnostic waivers, PA-1 role scoping, and latest-attempt remediation locks follow spec invariants', () => {
  const sel = createDefaultRoleSelection('role-applied-ai-engineer');
  sel.diagnosticAttempts.push({
    attemptId: 'att-1',
    diagnosticId: 'diag-ml-math',
    diagnosticVersion: CURRENT_DIAGNOSTIC_VERSION,
    attemptedAt: '2027-01-01T00:00:00Z',
    domainResults: {
      D1: { score: 83.3, passed: true },
      D2: { score: 83.3, passed: true },
      D3: { score: 50, passed: false },
      D4: { score: 83.3, passed: true },
    },
    failedDomains: ['D3'],
    overallScore: 75,
    overallOutcome: 'passed-dl-prereq',
  });

  const diag = deriveDiagnosticState(sel, Date.parse('2027-01-02T00:00:00Z'));
  assert.equal(diag.activeWaiverScope, 'dl-prereq-only');
  assert.equal(diag.perDomainAttemptsIn30d.D3, 1);

  const appAiSummary = computeRolePathwaySummary('role-applied-ai-engineer', sel, new Set());
  assert.equal(appAiSummary.waivedUnitIds.includes('math-and-statistics-for-ml'), true);

  // PA-1 under Analytics Engineer must NOT satisfy Data Engineer
  sel.assessmentAttempts.push({
    assessmentId: 'PA-1',
    assessmentVersion: CURRENT_ASSESSMENT_GATE_VERSION,
    roleContext: 'role-analytics-engineer',
    attemptNumber: 1,
    score: 82,
    domainScores: {},
    passedAllFloors: true,
    passedOverall: true,
    remediationLockChapters: [],
    attemptedAt: '2027-01-01T00:00:00Z',
  });
  assert.equal(deriveValidPassedAssessments(sel, 'role-analytics-engineer').has('PA-1'), true);
  assert.equal(deriveValidPassedAssessments(sel, 'role-data-engineer').has('PA-1'), false);

  // Remediation lock clears when latest attempt passes
  sel.assessmentAttempts.push(
    {
      assessmentId: 'PA-2',
      assessmentVersion: CURRENT_ASSESSMENT_GATE_VERSION,
      roleContext: 'role-applied-ai-engineer',
      attemptNumber: 1,
      score: 65,
      domainScores: {},
      passedAllFloors: false,
      passedOverall: false,
      remediationLockChapters: ['llm-07'],
      attemptedAt: '2027-01-01T00:00:00Z',
    },
    {
      assessmentId: 'PA-2',
      assessmentVersion: CURRENT_ASSESSMENT_GATE_VERSION,
      roleContext: 'role-applied-ai-engineer',
      attemptNumber: 2,
      score: 86,
      domainScores: {},
      passedAllFloors: true,
      passedOverall: true,
      remediationLockChapters: [],
      attemptedAt: '2027-01-05T00:00:00Z',
    }
  );
  const locks = deriveActiveRemediationLocks(sel);
  assert.equal(Object.keys(locks).length, 0);
});

test('Lifecycle-dependent Book actions and stage-level competency outcomes are accurate across all 6 roles', () => {
  const pub = getBookActionDescriptor({ id: 'python', hasCatalogPage: true }, 'published');
  assert.equal(pub.label, 'Open Book in Catalog');
  assert.equal(pub.installable, true);
  assert.equal(pub.href, '/catalog/books/python');

  const prop = getBookActionDescriptor({ id: 'analytical-sql', hasCatalogPage: true }, 'proposed');
  assert.equal(prop.label, 'Preview Book Roadmap');
  assert.equal(prop.installable, false);
  assert.equal(prop.href, '/catalog/books/analytical-sql');

  const bp = getBookActionDescriptor({ id: 'containers-and-ci-automation', hasCatalogPage: false }, 'blueprint-approved');
  assert.equal(bp.label, 'View Approved Blueprint');
  assert.equal(bp.installable, false);
  assert.equal(bp.href, '/curriculum#book-containers-and-ci-automation');

  const dev = getBookActionDescriptor({ id: 'draft-book', hasCatalogPage: false }, 'authoring-in-progress');
  assert.equal(dev.label, 'View Development Status');
  assert.equal(dev.installable, false);

  for (const role of CAREER_ROLES) {
    assert.ok(role.sequenceStages.length >= 3, `${role.id} missing sequence stages`);
    for (const stage of role.sequenceStages) {
      assert.ok(
        stage.stageOutcomeSummary.trim().length > 20,
        `${role.id} stage ${stage.stageNumber} missing stageOutcomeSummary`
      );
      assert.equal(/guarantee/i.test(stage.stageOutcomeSummary), false);
    }
  }
});
