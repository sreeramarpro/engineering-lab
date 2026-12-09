import fs from 'node:fs';
import path from 'node:path';
import { buildAllDistributionPackages } from './build-packages';
import { validateCatalogManifest } from '../src/lib/catalog/catalogService';
import { computeSha256Hex, inspectDistributedArtifact } from '../src/lib/catalog/serverArtifacts';
import { loadPackFromDirectory } from '../src/lib/packages/fsLoader';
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

const ROOT = path.resolve(__dirname, '..');
const PACK_DIR = path.join(ROOT, 'content/packs/programming-foundations');
const CATALOG_DIR = path.join(ROOT, 'content/catalog');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DOWNLOADS_DIR = path.join(PUBLIC_DIR, 'downloads');

/**
 * Legacy Milestone 4 Phase 1 migrated IDs distributed on `/catalog` with explicit
 * `pedagogicalVerification: "pending_human_review"` disclaimers. Any newly authored book/pack
 * outside this allowlist — or any build run with `--strict` — CANNOT enter `published`
 * until `lifecycleStatus` is `verified` with human `pedagogicalVerification: "verified"`.
 */
const LEGACY_MIGRATED_PHASE1_ALLOWLIST = new Set([
  'python',
  'linux',
  'git',
  'networking',
  'cs',
  'programming-foundations',
]);

interface SubjectConfig {
  id: string;
  slug: string;
  title: string;
  description: string;
  order: number;
  bookIds: string[];
}

const SUBJECT_DEFS: SubjectConfig[] = [
  {
    id: 'programming',
    slug: 'programming',
    title: 'Programming',
    description:
      'Learn how data, memory references, control structures, modules, OOP, file I/O, REST APIs, exceptions, logging, and pytest work from first principles in Python 3.14.',
    order: 1,
    bookIds: ['python'],
  },
  {
    id: 'operating-systems',
    slug: 'operating-systems',
    title: 'Operating Systems',
    description:
      'Understand Linux through WSL2 Ubuntu: filesystem trees, permissions, users, systemd services, environment configuration, and Unix CLI data pipelines.',
    order: 2,
    bookIds: ['linux'],
  },
  {
    id: 'version-control',
    slug: 'version-control',
    title: 'Version Control',
    description:
      'Reason accurately about Git commit DAGs, branching, merging vs. rebasing, conflict resolution, pull request workflows, repository hygiene, and GitHub Actions CI.',
    order: 3,
    bookIds: ['git'],
  },
  {
    id: 'computer-networking',
    slug: 'computer-networking',
    title: 'Computer Networking',
    description:
      'Trace packets from IP/CIDR addressing and TCP/UDP sockets to DNS lookup, HTTP semantics, TLS certificates, firewalls, and reverse proxies.',
    order: 4,
    bookIds: ['networking'],
  },
  {
    id: 'computer-science',
    slug: 'computer-science',
    title: 'Computer Science',
    description:
      'Connect data structures, searching/sorting, recursion, Big-O growth, CPU/RAM/storage architecture, and OS concurrency directly to everyday engineering code.',
    order: 5,
    bookIds: ['cs'],
  },
];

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
  // Step 1: Build and validate all distributable ZIPs in dist/packages/
  const artifacts = buildAllDistributionPackages(false);
  const artifactByKey = new Map(artifacts.map((a) => [`${a.kind}:${a.id}`, a]));

  // Step 2: Load canonical pack & books directly from content/
  const loaded = loadPackFromDirectory(PACK_DIR);
  if (!loaded.ok) {
    console.error('Canonical pack load failed:', loaded.issues);
    process.exit(1);
  }
  const { pack, books } = loaded.bundle;

  if (fs.existsSync(CATALOG_DIR)) {
    fs.rmSync(CATALOG_DIR, { recursive: true, force: true });
  }
  ensureDir(CATALOG_DIR);

  const lastUpdated = pack.metadata.updatedAt;
  const bookToSubject = new Map<string, SubjectConfig>();
  for (const s of SUBJECT_DEFS) {
    for (const bid of s.bookIds) {
      bookToSubject.set(bid, s);
    }
  }

  // Step 3: Build published Book catalog entries with exact SHA-256 of public/downloads/*.zip
  const bookEntries: CatalogBookEntry[] = books.map((pkg) => {
    const bm = pkg.manifest;
    const subj = bookToSubject.get(bm.id);
    if (!subj) {
      throw new Error(`No subject mapping defined for canonical book "${bm.id}"`);
    }

    const distArt = artifactByKey.get(`book:${bm.id}`);
    if (!distArt) {
      throw new Error(`Missing built ZIP artifact for book "${bm.id}"`);
    }

    const publishedArtifact = publishAndHashZip(distArt.distPath, distArt.fileName);

    const projects: CatalogProjectSummary[] = [];
    if (pkg.projects && pkg.projects.milestones.length > 0) {
      projects.push({
        id: `${bm.id}-capstone`,
        title: 'Personal Data Collector Capstone Project',
        summary:
          '8-milestone end-to-end Python application: inspect HTTP REST API, clean & validate JSON, export CSV/JSON, handle failures & logs, test with pytest, and ship on GitHub.',
        milestoneCount: pkg.projects.milestones.length,
      });
    }
    if (pkg.weeklyProblems && pkg.weeklyProblems.problems.length > 0) {
      projects.push({
        id: `${bm.id}-weekly-drills`,
        title: 'Weekly Algorithm & Systems Problem Set',
        summary:
          '16 progressive Python & computer science drills spanning Weeks 1–8 alongside systems and programming lessons.',
        problemCount: pkg.weeklyProblems.problems.length,
      });
    }

    const keywordsSet = new Set<string>();
    for (const ch of pkg.chapters) {
      for (const kw of ch.keywords.slice(0, 6)) keywordsSet.add(kw);
    }

    const lifecycleAudit = auditBookLifecycle(pkg, true);
    const allowBaselinePreview =
      !strictLifecycleGate && LEGACY_MIGRATED_PHASE1_ALLOWLIST.has(bm.id);
    if (!lifecycleAudit.eligibleForPublishing) {
      if (allowBaselinePreview) {
        console.warn(
          `[LIFECYCLE AUDIT] Book "${bm.id}" is still "${pkg.qualityReport.lifecycleStatus}" (${pkg.qualityReport.pedagogicalVerification}); distributed under Milestone 4 baseline preview policy with honest review badges.`
        );
      } else {
        console.warn(
          `[PUBLISH GATE BLOCKED] Book "${bm.id}" cannot become "published": ${lifecycleAudit.blockingReasons.join(' ')}`
        );
      }
    }
    const publicationStatus = lifecycleAudit.eligibleForPublishing
      ? 'published'
      : allowBaselinePreview
        ? 'published'
        : pkg.qualityReport.lifecycleStatus;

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
        'Engineering students and developers transitioning from basic syntax to systems-level technical independence on Windows/WSL2 and Python 3.14.',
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
        minAppVersion: pack.metadata.minAppVersion ?? '1.0.0',
        packageSchemaVersion: bm.schemaVersion,
        offlineSupported: true,
      },
      publicationStatus,
      curriculumLifecycleStatus: pkg.qualityReport.lifecycleStatus,
      technicalVerification: 'passed',
      pedagogicalVerification: pkg.qualityReport.pedagogicalVerification,
      includedInPackIds: [pack.id],
      packageArtifact: publishedArtifact,
      lastUpdated,
    };
  });

  // Step 4: Build Pack catalog entry with exact SHA-256 of public/downloads/programming-foundations-1.0.0.zip
  const packDist = artifactByKey.get(`pack:${pack.id}`);
  if (!packDist) {
    throw new Error(`Missing built ZIP artifact for pack "${pack.id}"`);
  }
  const packArtifact = publishAndHashZip(packDist.distPath, packDist.fileName);

  const packSubjectIds = Array.from(new Set(bookEntries.map((b) => b.subjectId)));
  const packSubjectTitles = Array.from(new Set(bookEntries.map((b) => b.subjectTitle)));
  const allPackProjects = bookEntries.flatMap((b) => b.projects);
  const packKeywords = Array.from(new Set([...pack.tags, ...bookEntries.flatMap((b) => b.keywords)])).slice(
    0,
    30
  );

  const packEligibility = evaluatePackPublishingEligibility(
    loaded.bundle,
    books.map((pkg) => auditBookLifecycle(pkg, true))
  );
  const allowPackPreview =
    !strictLifecycleGate && LEGACY_MIGRATED_PHASE1_ALLOWLIST.has(pack.id);
  const packPublicationStatus = packEligibility.eligibleForPublishing
    ? 'published'
    : allowPackPreview
      ? 'published'
      : pack.lifecycleStatus;

  const packEntry: CatalogPackEntry = {
    schemaVersion: CURRENT_CATALOG_SCHEMA_VERSION,
    id: pack.id,
    slug: pack.slug,
    title: pack.title,
    subtitle: pack.subtitle,
    shortDescription: pack.description,
    detailedDescription:
      'A complete 8-week foundational engineering curriculum pack bundling Python 3.14 Programming, Linux Fundamentals on WSL2, Git & GitHub workflows, Computer Networking, and Computer Science into a coordinated portable archive.',
    educationalPurpose:
      'Prepare learners to build, debug, version-control, network, and ship real software independently rather than memorizing isolated syntax or CLI recipes.',
    intendedAudience: pack.metadata.targetAudience,
    subjectIds: packSubjectIds,
    subjectTitles: packSubjectTitles,
    difficulty: 'foundational',
    bookIds: bookEntries.map((b) => b.id),
    totalBooks: bookEntries.length,
    totalChapters: bookEntries.reduce((s, b) => s + b.chapterCount, 0),
    estimatedTotalHours:
      Math.round(bookEntries.reduce((s, b) => s + b.estimatedHours, 0) * 10) / 10,
    estimatedWeeks: pack.metadata.estimatedWeeks,
    prerequisites: [
      'Basic familiarity with variables, loops, and editing text files on Windows.',
    ],
    learningOutcomes: bookEntries.flatMap((b) =>
      b.learningOutcomes.slice(0, 2).map((o) => `${b.shortTitle}: ${o.statement}`)
    ),
    learningSequence: pack.learningPath.map((wk) => ({
      week: wk.week,
      title: wk.title,
      focus: wk.focus,
      chapterCount: wk.lessonIds.length,
    })),
    practicalProjects: allPackProjects,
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
    packageArtifact: packArtifact,
    lastUpdated,
  };

  // Step 5: Build Subjects metadata
  const subjectEntries: CatalogSubjectEntry[] = SUBJECT_DEFS.map((s) => {
    const subjBooks = bookEntries.filter((b) => b.subjectId === s.id);
    const estHours =
      Math.round(subjBooks.reduce((sum, b) => sum + b.estimatedHours, 0) * 10) / 10;
    return {
      id: s.id,
      slug: s.slug,
      title: s.title,
      description: s.description,
      order: s.order,
      bookIds: subjBooks.map((b) => b.id),
      packIds: subjBooks.length > 0 ? [packEntry.id] : [],
      estimatedHours: estHours,
    };
  });

  const catalogManifest: PublicCatalogManifest = {
    schemaVersion: CURRENT_CATALOG_SCHEMA_VERSION,
    catalogVersion: '1.0.0',
    generatedAt: lastUpdated,
    downloadBaseUrl: '/downloads',
    subjects: subjectEntries,
    packs: [packEntry],
    books: bookEntries,
  };

  // Step 6: Validate generated catalog & distributed files on disk
  const val = validateCatalogManifest(catalogManifest);
  if (!val.ok) {
    console.error('Generated catalog failed validation:', val.issues);
    process.exit(1);
  }

  for (const entry of [packEntry, ...bookEntries]) {
    const check = inspectDistributedArtifact(PUBLIC_DIR, entry.packageArtifact);
    if (check.status !== 'AVAILABLE') {
      console.error(`Distributed artifact check failed for ${entry.id}:`, check);
      process.exit(1);
    }
  }

  // Step 7: Write structured files under content/catalog/
  writeJson(path.join(CATALOG_DIR, 'catalog.json'), catalogManifest);
  writeJson(path.join(CATALOG_DIR, `packs/${packEntry.id}.json`), packEntry);
  for (const b of bookEntries) {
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
    `Published catalog with ${packEntry.totalBooks} books (${bookEntries.length} standalone ZIPs + 1 pack ZIP) verified with SHA-256 checksums in public/downloads/.`
  );
}

main();
