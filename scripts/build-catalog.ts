import fs from 'node:fs';
import path from 'node:path';
import {
  buildAllDistributionPackages,
  loadCanonicalProjectsAndCompetencies,
} from './build-packages';
import { validateCatalogManifest } from '../src/lib/catalog/catalogService';
import { computeSha256Hex, inspectDistributedArtifact } from '../src/lib/catalog/serverArtifacts';
import { loadBookFromDirectory, loadPackFromDirectory } from '../src/lib/packages/fsLoader';
import {
  auditBookLifecycle,
  evaluatePackPublishingEligibility,
} from '../src/lib/packages/lifecycle';
import {
  CURRENT_CATALOG_SCHEMA_VERSION,
  CatalogBookEntry,
  CatalogPackEntry,
  CatalogProjectSummary,
  CatalogSubjectEntry,
  PublicCatalogManifest,
} from '../src/types/catalog';
import type { LoadedBookPackage } from '../src/lib/packages/validator';
import type { PackManifest, ProjectManifest } from '../src/types/package';

const ROOT = path.resolve(__dirname, '..');
const PACKS_DIR = path.join(ROOT, 'content/packs');
const BOOKS_DIR = path.join(ROOT, 'content/books');
const PROPOSED_BOOKS_FILE = path.join(ROOT, 'content/proposed/books.json');
const PROPOSED_SUBJECTS_FILE = path.join(ROOT, 'content/proposed/subjects.json');
const CATALOG_DIR = path.join(ROOT, 'content/catalog');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DOWNLOADS_DIR = path.join(PUBLIC_DIR, 'downloads');

interface SubjectConfig {
  id: string;
  slug: string;
  title: string;
  aliases?: string[];
  description: string;
  order: number;
}

interface ProposedBookStub {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  shortDescription: string;
  detailedDescription?: string;
  purpose?: string;
  intendedAudience?: string;
  subjectId: string;
  subjectTitle: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  estimatedHours?: number;
  prerequisites: string[];
  learningOutcomes?: {
    id: string;
    statement: string;
    bloomLevel: 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create';
    assessedBy?: string[];
  }[];
  topicCoverage?: string[];
  proposedChapters?: {
    id: string;
    title: string;
    description: string;
    estimatedHours: number;
    concepts?: string[];
    practicalApplication?: string;
  }[];
  proposedModules?: {
    id: string;
    title: string;
    estimatedHours: number;
    overview: string;
    mainConcepts: string[];
    chapterIds: string[];
  }[];
  proposedCapstone?: {
    id: string;
    title: string;
    estimatedHours: number;
    summary: string;
    plannedIntegrations: string[];
  };
  planningStatusTitle?: string;
  planningStatusDescription?: string;
  practicalLearningApproach?: string[];
  assessmentApproach?: string[];
  supportedCompetencies?: {
    id: string;
    description: string;
  }[];
  projectRelationship?: string;
  difficultyProgression?: string;
  scopeBoundaries?: {
    inScope: string[];
    outOfScope: string[];
  };
  keywords: string[];
  includedInPackIds?: string[];
}

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeJson(filePath: string, data: unknown) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function publishAndHashZip(srcDistPath: string, fileName: string) {
  ensureDir(DOWNLOADS_DIR);
  const destPath = path.join(DOWNLOADS_DIR, fileName);
  fs.copyFileSync(srcDistPath, destPath);
  const exactDistributedBytes = new Uint8Array(fs.readFileSync(destPath));
  const sha256 = computeSha256Hex(exactDistributedBytes);

  return {
    fileName,
    downloadPath: `/downloads/${fileName}`,
    sizeBytes: exactDistributedBytes.byteLength,
    sha256,
    downloadAvailable: true,
  };
}

function main() {
  const strictLifecycleGate = process.argv.includes('--strict');
  const artifacts = buildAllDistributionPackages(false);
  const artifactByKey = new Map(artifacts.map((a) => [`${a.kind}:${a.id}`, a]));

  // 1. Load canonical subjects and proposed book stubs from content/proposed/
  const subjectConfigs: SubjectConfig[] = fs.existsSync(PROPOSED_SUBJECTS_FILE)
    ? (JSON.parse(fs.readFileSync(PROPOSED_SUBJECTS_FILE, 'utf8')) as { subjects: SubjectConfig[] }).subjects
    : [];
  const subjectById = new Map<string, SubjectConfig>();
  for (const s of subjectConfigs) {
    subjectById.set(s.id, s);
    subjectById.set(s.title, s);
    for (const a of s.aliases ?? []) subjectById.set(a, s);
  }

  const proposedStubs: ProposedBookStub[] = fs.existsSync(PROPOSED_BOOKS_FILE)
    ? (JSON.parse(fs.readFileSync(PROPOSED_BOOKS_FILE, 'utf8')) as { books: ProposedBookStub[] }).books
    : [];

  // 2. Load canonical packs from content/packs/
  const loadedPacks: { pack: PackManifest; books: LoadedBookPackage[] }[] = [];
  if (fs.existsSync(PACKS_DIR)) {
    for (const entry of fs.readdirSync(PACKS_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const packDir = path.join(PACKS_DIR, entry.name);
      if (!fs.existsSync(path.join(packDir, 'pack.json'))) continue;
      const loaded = loadPackFromDirectory(packDir);
      if (!loaded.ok) {
        console.error(`Canonical pack "${entry.name}" load failed:`, loaded.issues);
        process.exit(1);
      }
      loadedPacks.push(loaded.bundle);
    }
  }

  // Order packs by pathway sequence (prerequisite depth, then canonical pack order)
  const PACK_SEQUENCE_PRIORITY: Record<string, number> = {
    'programming-foundations': 1,
    'sql-database-engineering': 2,
    'backend-data-ingestion': 3,
  };
  loadedPacks.sort((a, b) => {
    const depthA = a.pack.prerequisites?.packIds?.length ?? 0;
    const depthB = b.pack.prerequisites?.packIds?.length ?? 0;
    if (depthA !== depthB) return depthA - depthB;
    const prioA = PACK_SEQUENCE_PRIORITY[a.pack.id] ?? 999;
    const prioB = PACK_SEQUENCE_PRIORITY[b.pack.id] ?? 999;
    if (prioA !== prioB) return prioA - prioB;
    return a.pack.title.localeCompare(b.pack.title);
  });

  // 3. Load all canonical materialized books from content/books/
  const books: LoadedBookPackage[] = [];
  if (fs.existsSync(BOOKS_DIR)) {
    for (const d of fs.readdirSync(BOOKS_DIR, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const bookDir = path.join(BOOKS_DIR, d.name);
      if (!fs.existsSync(path.join(bookDir, 'book.json'))) continue;
      const res = loadBookFromDirectory(bookDir);
      if (!res.ok) {
        console.error(`Canonical book "${d.name}" failed validation:`, res.issues);
        process.exit(1);
      }
      books.push(res.book);
    }
  }

  // Derive pack membership strictly from canonical pack.json manifests
  const packIdsByBookId = new Map<string, string[]>();
  for (const bundle of loadedPacks) {
    for (const ref of bundle.pack.books) {
      const list = packIdsByBookId.get(ref.bookId) ?? [];
      if (!list.includes(bundle.pack.id)) list.push(bundle.pack.id);
      packIdsByBookId.set(ref.bookId, list);
    }
  }

  const { projects: canonicalProjects } = loadCanonicalProjectsAndCompetencies();
  const projectsById = new Map<string, ProjectManifest>(canonicalProjects.map((p) => [p.id, p]));

  const bookAudits = books.map((pkg) => auditBookLifecycle(pkg, true));
  const bookAuditById = new Map(bookAudits.map((a) => [a.bookId, a]));

  if (strictLifecycleGate) {
    for (const bundle of loadedPacks) {
      const bundleAudits = bundle.books
        .map((b) => bookAuditById.get(b.manifest.id))
        .filter((a): a is NonNullable<typeof a> => Boolean(a));
      const packEligibility = evaluatePackPublishingEligibility(bundle, bundleAudits);
      if (!packEligibility.eligibleForPublishing) {
        console.error('Strict public catalog gate failed: unverified/draft curriculum cannot be published.');
        for (const reason of packEligibility.blockingReasons) {
          console.error(`  - ${reason}`);
        }
        process.exit(1);
      }
    }
  }

  if (fs.existsSync(CATALOG_DIR)) {
    fs.rmSync(CATALOG_DIR, { recursive: true, force: true });
  }
  ensureDir(CATALOG_DIR);

  const lastUpdated =
    loadedPacks[0]?.pack.metadata.updatedAt ?? new Date().toISOString();

  // 4. Build materialized Book catalog entries
  const bookEntries: CatalogBookEntry[] = books.map((pkg) => {
    const bm = pkg.manifest;
    const subj = subjectById.get(bm.subject) ?? {
      id: bm.subject,
      slug: bm.subject,
      title: bm.accentLabel || bm.subject,
      description: bm.description,
      order: 99,
    };

    const distArt = artifactByKey.get(`book:${bm.id}`);
    if (!distArt) {
      throw new Error(`Missing built ZIP artifact for book "${bm.id}"`);
    }

    const publishedArtifact = publishAndHashZip(distArt.distPath, distArt.fileName);

    const projects: CatalogProjectSummary[] = [];
    for (const pid of bm.projectRefs ?? []) {
      const p = projectsById.get(pid);
      if (p) {
        projects.push({
          id: p.id,
          title: p.title,
          summary: p.description,
          milestoneCount: p.milestones.length,
        });
      }
    }
    if (projects.length === 0 && pkg.projects && pkg.projects.milestones.length > 0) {
      const matchedCanonical = canonicalProjects.find(
        (p) => p.compatibility?.legacyCapstoneBookId === bm.id || p.referencedByBooks?.includes(bm.id)
      );
      projects.push(
        matchedCanonical
          ? {
              id: matchedCanonical.id,
              title: matchedCanonical.title,
              summary: matchedCanonical.description,
              milestoneCount: pkg.projects.milestones.length,
            }
          : {
              id: `${bm.id}-capstone`,
              title: `${bm.shortTitle} Capstone Project`,
              summary: bm.description,
              milestoneCount: pkg.projects.milestones.length,
            }
      );
    }
    if (pkg.weeklyProblems && pkg.weeklyProblems.problems.length > 0) {
      projects.push({
        id: `${bm.id}-weekly-drills`,
        title: 'Weekly Algorithm & Systems Problem Set',
        summary: `${pkg.weeklyProblems.problems.length} progressive drills alongside systems and programming lessons.`,
        problemCount: pkg.weeklyProblems.problems.length,
      });
    }

    const keywordsSet = new Set<string>();
    for (const ch of pkg.chapters) {
      for (const kw of ch.keywords.slice(0, 6)) keywordsSet.add(kw);
    }

    const lifecycleAudit = bookAuditById.get(bm.id)!;
    if (!lifecycleAudit.eligibleForPublishing) {
      console.warn(
        `[PUBLISH GATE HELD] Book "${bm.id}" remains "${pkg.qualityReport.lifecycleStatus}" (${pkg.qualityReport.pedagogicalVerification}); not promoted to published.`
      );
    }
    const publicationStatus = lifecycleAudit.eligibleForPublishing
      ? 'published'
      : pkg.qualityReport.lifecycleStatus;
    const gatedArtifact = {
      ...publishedArtifact,
      downloadAvailable: lifecycleAudit.eligibleForPublishing && publishedArtifact.downloadAvailable,
    };

    return {
      schemaVersion: CURRENT_CATALOG_SCHEMA_VERSION,
      id: bm.id,
      slug: bm.slug,
      title: bm.title,
      shortTitle: bm.shortTitle,
      shortDescription: bm.description,
      detailedDescription: `${bm.description} Covers ${pkg.chapters.length} structured chapters combining conceptual explanations, internal execution steps, interactive visualizations, browser/local labs, practice checks, and a mastery challenge.`,
      subjectId: subj.id,
      subjectTitle: subj.title,
      difficulty: bm.difficulty,
      estimatedHours: bm.estimatedHours,
      intendedAudience:
        'Engineering students and developers transitioning from basic syntax to systems-level technical independence.',
      prerequisites: bm.prerequisites,
      learningOutcomes: bm.learningOutcomes,
      chapterCount: pkg.chapters.length,
      chapters: pkg.chapters.map((ch) => ({
        id: ch.id,
        slug: ch.slug,
        order: ch.order,
        week: ch.week,
        title: ch.title,
        shortDescription: ch.shortDescription,
        estimatedMinutes: ch.estimatedMinutes,
        practiceCount: ch.practice.length,
        assessmentQuestionCount: ch.assessment.questions.length + 1,
        experimentTitle: ch.experiment.title,
        experimentRuntime: ch.experiment.runtime,
        keywords: ch.keywords,
      })),
      practicalExercisesCount: pkg.chapters.reduce((s, c) => s + c.practice.length, 0),
      interactiveExperimentsCount: pkg.chapters.length,
      assessmentQuestionsCount: pkg.chapters.reduce(
        (s, c) => s + c.assessment.questions.length + 1,
        0
      ),
      glossaryTermsCount: pkg.glossary.terms.length,
      projects,
      keywords: Array.from(keywordsSet).slice(0, 24),
      version: bm.contentVersion,
      compatibility: {
        minAppVersion: '1.0.0',
        packageSchemaVersion: bm.schemaVersion,
        offlineSupported: true,
      },
      publicationStatus,
      curriculumLifecycleStatus: pkg.qualityReport.lifecycleStatus,
      technicalVerification: 'passed',
      pedagogicalVerification: pkg.qualityReport.pedagogicalVerification,
      includedInPackIds: packIdsByBookId.get(bm.id) ?? [],
      packageArtifact: gatedArtifact,
      lastUpdated: pkg.qualityReport.lastUpdatedAt || lastUpdated,
    };
  });

  // 5. Build Proposed (Upcoming) Book catalog entries from content/proposed/books.json
  const materializedBookIds = new Set(bookEntries.map((b) => b.id));
  const upcomingBookEntries: CatalogBookEntry[] = proposedStubs
    .filter((u) => !materializedBookIds.has(u.id))
    .map((u) => {
      const packIds = packIdsByBookId.get(u.id) ?? u.includedInPackIds ?? [];
      const linkedProjects: CatalogProjectSummary[] = canonicalProjects
        .filter((p) => p.referencedByBooks?.includes(u.id))
        .map((p) => ({
          id: p.id,
          title: p.title,
          summary: p.description,
          milestoneCount: p.milestones.length,
        }));
      return {
        schemaVersion: CURRENT_CATALOG_SCHEMA_VERSION,
        id: u.id,
        slug: u.slug,
        title: u.title,
        shortTitle: u.shortTitle,
        shortDescription: u.shortDescription,
        detailedDescription:
          u.detailedDescription ??
          `${u.shortDescription} Planned for future release; curriculum structure and chapters are not yet finalized.`,
        subjectId: u.subjectId,
        subjectTitle: u.subjectTitle,
        difficulty: u.difficulty,
        estimatedHours: u.estimatedHours ?? 0,
        intendedAudience:
          u.intendedAudience ?? 'Engineering learners preparing for technical independence.',
        prerequisites: u.prerequisites,
        learningOutcomes: (u.learningOutcomes ?? []).map((o) => ({
          id: o.id,
          statement: o.statement,
          bloomLevel: o.bloomLevel,
          assessedBy: o.assessedBy ?? [],
        })),
        chapterCount: u.proposedChapters?.length ?? 0,
        chapters: [],
        practicalExercisesCount: 0,
        interactiveExperimentsCount: 0,
        assessmentQuestionsCount: 0,
        glossaryTermsCount: 0,
        projects: linkedProjects,
        keywords: u.keywords,
        version: '0.1.0-roadmap',
        compatibility: {
          minAppVersion: '1.0.0',
          packageSchemaVersion: '1.0.0',
          offlineSupported: false,
        },
        publicationStatus: 'proposed',
        curriculumLifecycleStatus: 'proposed',
        technicalVerification: 'passed',
        pedagogicalVerification: 'pending_human_review',
        includedInPackIds: packIds,
        packageArtifact: {
          fileName: `${u.slug}-upcoming.zip`,
          downloadPath: `/downloads/${u.slug}-upcoming.zip`,
          sizeBytes: 0,
          sha256: '0'.repeat(64),
          downloadAvailable: false,
        },
        lastUpdated,
        ...(u.purpose ? { purpose: u.purpose } : {}),
        ...(u.topicCoverage ? { topicCoverage: u.topicCoverage } : {}),
        ...(u.proposedChapters ? { proposedChapters: u.proposedChapters } : {}),
        ...(u.proposedModules ? { proposedModules: u.proposedModules } : {}),
        ...(u.proposedCapstone ? { proposedCapstone: u.proposedCapstone } : {}),
        ...(u.planningStatusTitle ? { planningStatusTitle: u.planningStatusTitle } : {}),
        ...(u.planningStatusDescription
          ? { planningStatusDescription: u.planningStatusDescription }
          : {}),
        ...(u.practicalLearningApproach
          ? { practicalLearningApproach: u.practicalLearningApproach }
          : {}),
        ...(u.assessmentApproach ? { assessmentApproach: u.assessmentApproach } : {}),
        ...(u.supportedCompetencies ? { supportedCompetencies: u.supportedCompetencies } : {}),
        ...(u.projectRelationship ? { projectRelationship: u.projectRelationship } : {}),
        ...(u.difficultyProgression ? { difficultyProgression: u.difficultyProgression } : {}),
        ...(u.scopeBoundaries ? { scopeBoundaries: u.scopeBoundaries } : {}),
      };
    });

  const allCatalogBooks = [...bookEntries, ...upcomingBookEntries];
  const catalogBookById = new Map(allCatalogBooks.map((b) => [b.id, b]));

  // 6. Build Pack catalog entries dynamically from canonical pack.json manifests
  const packEntries: CatalogPackEntry[] = loadedPacks.map((bundle) => {
    const pack = bundle.pack;
    const bundleAudits = bundle.books
      .map((b) => bookAuditById.get(b.manifest.id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
    const packEligibility = evaluatePackPublishingEligibility(bundle, bundleAudits);

    const packBookEntries = pack.books
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((ref) => catalogBookById.get(ref.bookId))
      .filter((b): b is CatalogBookEntry => Boolean(b));

    const packDist = artifactByKey.get(`pack:${pack.id}`);
    if (!packDist) {
      throw new Error(`Missing built ZIP artifact for pack "${pack.id}"`);
    }
    const packArtifact = publishAndHashZip(packDist.distPath, packDist.fileName);

    const packSubjectIds = Array.from(new Set(packBookEntries.map((b) => b.subjectId)));
    const packSubjectTitles = Array.from(new Set(packBookEntries.map((b) => b.subjectTitle)));
    const packProjects: CatalogProjectSummary[] =
      (pack.projectRefs ?? []).length > 0
        ? (pack.projectRefs ?? [])
            .map((pref) => projectsById.get(pref.projectId))
            .filter((p): p is ProjectManifest => Boolean(p))
            .map((p) => ({
              id: p.id,
              title: p.title,
              summary: p.description,
              milestoneCount: p.milestones.length,
            }))
        : packBookEntries.flatMap((b) => b.projects);

    const packKeywords = Array.from(
      new Set([...pack.tags, ...packBookEntries.flatMap((b) => b.keywords)])
    ).slice(0, 30);

    const packPublicationStatus = packEligibility.eligibleForPublishing
      ? 'published'
      : pack.lifecycleStatus;
    const gatedPackArtifact = {
      ...packArtifact,
      downloadAvailable: packEligibility.eligibleForPublishing && packArtifact.downloadAvailable,
    };

    return {
      schemaVersion: CURRENT_CATALOG_SCHEMA_VERSION,
      id: pack.id,
      slug: pack.slug,
      title: pack.title,
      subtitle: pack.subtitle,
      shortDescription: pack.description,
      detailedDescription: pack.description,
      educationalPurpose:
        pack.intendedRole
          ? `Prepare learners for the ${pack.intendedRole} role by building, debugging, and shipping software independently.`
          : 'Prepare learners to build, debug, and ship real software independently rather than memorizing isolated syntax.',
      intendedAudience: pack.metadata.targetAudience,
      subjectIds: packSubjectIds,
      subjectTitles: packSubjectTitles,
      difficulty:
        pack.id === 'programming-foundations' ? 'foundational' : 'intermediate',
      bookIds: packBookEntries.map((b) => b.id),
      totalBooks: packBookEntries.length,
      totalChapters: packBookEntries.reduce(
        (s, b) => s + (b.chapterCount > 0 ? b.chapterCount : (b.proposedChapters?.length ?? 0)),
        0
      ),
      estimatedTotalHours:
        Math.round(
          (packBookEntries.reduce((s, b) => s + b.estimatedHours, 0) +
            packProjects.reduce((s, p) => {
              const proj = projectsById.get(p.id);
              return s + (pack.id === 'programming-foundations' ? 0 : (proj?.estimatedHours ?? 0));
            }, 0)) *
            10
        ) / 10,
      releasedHours:
        Math.round(
          packBookEntries
            .filter((b) => b.publicationStatus === 'published' && b.pedagogicalVerification === 'verified')
            .reduce((s, b) => s + b.estimatedHours, 0) * 10
        ) / 10,
      releasedProjectHours:
        Math.round(
          packProjects.reduce((s, p) => {
            const proj = projectsById.get(p.id);
            return s + (proj?.lifecycleStatus === 'published' ? proj.estimatedHours : 0);
          }, 0) * 10
        ) / 10,
      expandingHours:
        Math.round(
          packBookEntries
            .filter((b) => !(b.publicationStatus === 'published' && b.pedagogicalVerification === 'verified'))
            .reduce((s, b) => s + b.estimatedHours, 0) * 10
        ) / 10,
      estimatedWeeks: pack.metadata.estimatedWeeks,
      prerequisites: pack.prerequisites?.summary ?? [],
      learningOutcomes: packBookEntries.flatMap((b) =>
        b.learningOutcomes.slice(0, 2).map((o) => `${b.shortTitle}: ${o.statement}`)
      ),
      learningSequence: pack.learningPath.map((wk) => {
        const firstId = wk.lessonIds[0] ?? '';
        const noteLower = wk.csTopicNote.toLowerCase();
        let availability: 'released' | 'in-development' | 'upcoming' = 'released';
        if (firstId.startsWith('cs-') || noteLower.includes('upcoming')) {
          availability = 'upcoming';
        } else if (
          firstId.startsWith('net-') ||
          noteLower.includes('re-releasing') ||
          noteLower.includes('pending release')
        ) {
          const netBook = packBookEntries.find((b) => b.id === 'networking');
          availability =
            netBook && netBook.publicationStatus === 'published' && netBook.pedagogicalVerification === 'verified'
              ? 'released'
              : 'in-development';
        }
        return {
          week: wk.week,
          title: wk.title,
          focus: wk.focus,
          chapterCount: wk.lessonIds.length,
          availability,
          note: wk.csTopicNote,
        };
      }),
      practicalProjects: packProjects,
      keywords: packKeywords,
      version: pack.packageVersion,
      compatibility: {
        minAppVersion: pack.metadata.minAppVersion ?? '1.0.0',
        packageSchemaVersion: pack.schemaVersion,
        offlineSupported: true,
      },
      publicationStatus: packPublicationStatus,
      curriculumLifecycleStatus: pack.lifecycleStatus,
      technicalVerification: 'passed',
      pedagogicalVerification: packEligibility.eligibleForPublishing
        ? 'verified'
        : 'pending_human_review',
      packageArtifact: gatedPackArtifact,
      lastUpdated: pack.metadata.updatedAt || lastUpdated,
      ...(pack.id === 'sql-database-engineering'
        ? {
            extendedPacingNote:
              '86h of Books + 20h Relational Data Platform project = 106h (~12-13 hrs/week over 8.5-9 weeks). Extended 10-11 week pacing track recommended at 8-10 hrs/week.',
          }
        : pack.id === 'backend-data-ingestion'
          ? {
              extendedPacingNote:
                '78h of Books + 22h API-to-Warehouse Pipeline project = 100h (~11.5-12.5 hrs/week over 8.5-9 weeks). Extended 10-week pacing track recommended at ~10 hrs/week.',
            }
          : {}),
    };
  });

  // 7. Build Subjects metadata dynamically
  const subjectEntries: CatalogSubjectEntry[] = subjectConfigs.map((s) => {
    const subjBooks = allCatalogBooks.filter((b) => b.subjectId === s.id);
    const estHours =
      Math.round(subjBooks.reduce((sum, b) => sum + b.estimatedHours, 0) * 10) / 10;
    const subjPackIds = Array.from(new Set(subjBooks.flatMap((b) => b.includedInPackIds)));
    return {
      id: s.id,
      slug: s.slug,
      title: s.title,
      description: s.description,
      order: s.order,
      bookIds: subjBooks.map((b) => b.id),
      packIds: subjPackIds,
      estimatedHours: estHours,
    };
  });

  const catalogManifest: PublicCatalogManifest = {
    schemaVersion: CURRENT_CATALOG_SCHEMA_VERSION,
    catalogVersion: '1.0.0',
    generatedAt: lastUpdated,
    downloadBaseUrl: '/downloads',
    subjects: subjectEntries,
    packs: packEntries,
    books: allCatalogBooks,
  };

  // 8. Validate generated catalog & distributed files on disk
  const val = validateCatalogManifest(catalogManifest);
  if (!val.ok) {
    console.error('Generated catalog failed validation:', val.issues);
    process.exit(1);
  }

  for (const entry of [...packEntries, ...allCatalogBooks]) {
    if ('publicationStatus' in entry && entry.publicationStatus === 'proposed') {
      if (entry.packageArtifact.downloadAvailable || entry.packageArtifact.sizeBytes !== 0) {
        console.error(`Proposed book ${entry.id} must not have a downloadable artifact.`);
        process.exit(1);
      }
      continue;
    }
    const check = inspectDistributedArtifact(PUBLIC_DIR, entry.packageArtifact);
    if (check.status !== 'AVAILABLE') {
      console.error(`Distributed artifact check failed for ${entry.id}:`, check);
      process.exit(1);
    }
  }

  // 9. Write structured files under content/catalog/
  writeJson(path.join(CATALOG_DIR, 'catalog.json'), catalogManifest);
  for (const pe of packEntries) {
    writeJson(path.join(CATALOG_DIR, `packs/${pe.id}.json`), pe);
  }
  for (const b of allCatalogBooks) {
    writeJson(path.join(CATALOG_DIR, `books/${b.id}.json`), b);
  }
  for (const s of subjectEntries) {
    writeJson(path.join(CATALOG_DIR, `subjects/${s.id}.json`), s);
  }

  const bundleTs = `// Auto-generated by scripts/build-catalog.ts — do not hand-edit.
import catalogManifest from '../catalog.json';

export const PUBLIC_CATALOG_RAW = catalogManifest;
`;
  ensureDir(path.join(CATALOG_DIR, 'generated'));
  fs.writeFileSync(path.join(CATALOG_DIR, 'generated/catalogBundle.ts'), bundleTs, 'utf8');

  console.log(
    `Published catalog with ${packEntries.length} pack(s), ${allCatalogBooks.length} books (${bookEntries.length} standalone ZIPs + ${packEntries.length} pack ZIP(s)) verified with SHA-256 checksums in public/downloads/.`
  );
}

main();
