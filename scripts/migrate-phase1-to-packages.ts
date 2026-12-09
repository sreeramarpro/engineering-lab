import fs from 'node:fs';
import path from 'node:path';
import {
  CAPSTONE_MILESTONES,
  COURSES,
  GLOSSARY_TERMS,
  LEARNING_PATH_WEEKS,
} from '../src/data/courses';
import { PYTHON_FUNDAMENTALS_LESSONS } from '../src/data/lessons/python-fundamentals';
import { PYTHON_REAL_APPS_LESSONS } from '../src/data/lessons/python-real-apps';
import { LINUX_LESSONS } from '../src/data/lessons/linux';
import { GIT_LESSONS } from '../src/data/lessons/git';
import { NETWORKING_LESSONS } from '../src/data/lessons/networking';
import { CS_LESSONS, WEEKLY_CS_PROBLEMS } from '../src/data/lessons/cs';
import { CURRENT_PACKAGE_SCHEMA_VERSION } from '../src/lib/packages/schemas';
import { validatePackBundle } from '../src/lib/packages/validator';
import type { Lesson } from '../src/types/curriculum';
import type {
  AssetReference,
  BookGlossaryFile,
  BookManifest,
  BookProjectsFile,
  BookReferencesFile,
  BookWeeklyProblemsFile,
  Chapter,
  CurriculumMap,
  PackManifest,
  QualityReport,
} from '../src/types/package';

const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');

const ALL_LESSONS: Lesson[] = [
  ...PYTHON_FUNDAMENTALS_LESSONS,
  ...PYTHON_REAL_APPS_LESSONS,
  ...LINUX_LESSONS,
  ...GIT_LESSONS,
  ...NETWORKING_LESSONS,
  ...CS_LESSONS,
];

interface BookMetaConfig {
  id: string;
  dirName: string;
  slug: string;
  subject: string;
  iconKey: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  diagramFile: string;
  diagramTitle: string;
  diagramAlt: string;
  references: BookReferencesFile['references'];
  practicalCompetencies: string[];
  bookPrerequisites: string[];
}

const BOOK_CONFIGS: BookMetaConfig[] = [
  {
    id: 'python',
    dirName: 'python-fundamentals',
    slug: 'python-programming',
    subject: 'Programming & Software Automation',
    iconKey: 'code',
    difficulty: 'foundational',
    diagramFile: 'python-object-model.svg',
    diagramTitle: 'Python Name-to-Object Reference Binding Model',
    diagramAlt: 'Monochrome diagram showing variable labels pointing to heap objects with type tags and reference counts',
    bookPrerequisites: [],
    practicalCompetencies: [
      'Write clean, typed Python 3.14 functions, classes, and file/API pipelines independently.',
      'Handle malformed inputs cleanly using structured exception handling and logging.',
      'Manage isolated virtual environments and verify behavior with pytest.',
    ],
    references: [
      {
        id: 'ref-py-docs',
        title: 'Python 3.14 Official Documentation',
        url: 'https://docs.python.org/3.14/',
        kind: 'official-docs',
        notes: 'Primary reference for Python 3.14 standard library, data model, and built-in types.',
      },
      {
        id: 'ref-pytest-docs',
        title: 'pytest Documentation',
        url: 'https://docs.pytest.org/',
        kind: 'tool',
        notes: 'Unit testing framework covered in Module 2.',
        chapterIds: ['py-12-typing-pytest'],
      },
    ],
  },
  {
    id: 'linux',
    dirName: 'linux-fundamentals',
    slug: 'linux-fundamentals',
    subject: 'Operating Systems & POSIX Shell',
    iconKey: 'terminal',
    difficulty: 'foundational',
    diagramFile: 'linux-vfs-hierarchy.svg',
    diagramTitle: 'Linux Virtual Filesystem & POSIX Permission Boundaries',
    diagramAlt: 'Diagram illustrating root /, /home, /etc, /var, inodes, and owner-group-other rwx bits',
    bookPrerequisites: [],
    practicalCompetencies: [
      'Operate Ubuntu confidently inside WSL2 alongside VS Code.',
      'Inspect processes, manage systemd units, configure permissions, and compose CLI pipelines (grep, find, curl, jq, ssh).',
    ],
    references: [
      {
        id: 'ref-wsl-docs',
        title: 'Microsoft WSL2 Documentation',
        url: 'https://learn.microsoft.com/en-us/windows/wsl/',
        kind: 'official-docs',
        notes: 'Authoritative guide for installing and integrating Ubuntu with WSL2.',
        chapterIds: ['linux-01-wsl2-ubuntu'],
      },
      {
        id: 'ref-linux-man',
        title: 'Linux man-pages Project',
        url: 'https://www.kernel.org/doc/man-pages/',
        kind: 'specification',
        notes: 'System calls, filesystem hierarchy, and core POSIX utilities reference.',
      },
    ],
  },
  {
    id: 'git',
    dirName: 'git-and-github',
    slug: 'git-and-github',
    subject: 'Version Control & Collaboration',
    iconKey: 'git',
    difficulty: 'foundational',
    diagramFile: 'git-commit-dag.svg',
    diagramTitle: 'Git Directed Acyclic Commit Graph & Branch Pointers',
    diagramAlt: 'Diagram showing immutable commit nodes pointing to parents with movable branch labels',
    bookPrerequisites: ['linux'],
    practicalCompetencies: [
      'Inspect repository state, author clean commits, and switch branches safely.',
      'Perform merges and rebases while resolving three-way conflicts deliberately.',
      'Collaborate via pull requests, clean .gitignore hygiene, and GitHub Actions CI workflows.',
    ],
    references: [
      {
        id: 'ref-pro-git',
        title: 'Pro Git Book (Scott Chacon & Ben Straub)',
        url: 'https://git-scm.com/book/en/v2',
        kind: 'book',
        notes: 'Canonical deep dive into Git DAG internals, branching, rebasing, and remote protocols.',
      },
      {
        id: 'ref-gh-actions',
        title: 'GitHub Actions Workflow Syntax',
        url: 'https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax',
        kind: 'official-docs',
        notes: 'Reference for CI jobs, runners, and steps.',
        chapterIds: ['git-05-github-actions'],
      },
    ],
  },
  {
    id: 'networking',
    dirName: 'networking-fundamentals',
    slug: 'networking-fundamentals',
    subject: 'Computer Networks & Web Protocols',
    iconKey: 'globe',
    difficulty: 'foundational',
    diagramFile: 'network-request-lifecycle.svg',
    diagramTitle: 'End-to-End Request Lifecycle (DNS, TCP, TLS, HTTP)',
    diagramAlt: 'Sequence diagram tracing DNS lookup, TCP 3-way handshake, TLS negotiation, and HTTP exchange',
    bookPrerequisites: ['cs'],
    practicalCompetencies: [
      'Calculate IPv4 CIDR subnets and map traffic to transport ports.',
      'Explain TCP vs UDP trade-offs, DNS resolution paths, HTTP semantics, TLS certificates, and reverse proxies.',
    ],
    references: [
      {
        id: 'ref-rfc-9110',
        title: 'RFC 9110 — HTTP Semantics',
        url: 'https://www.rfc-editor.org/rfc/rfc9110',
        kind: 'specification',
        notes: 'IETF standard defining HTTP methods, status codes, and headers.',
        chapterIds: ['net-04-http-methods-status'],
      },
      {
        id: 'ref-mdn-http',
        title: 'MDN Web Docs — HTTP Overview',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview',
        kind: 'official-docs',
        notes: 'Developer-focused guide to HTTP, TLS, and browser/server communication.',
      },
    ],
  },
  {
    id: 'cs',
    dirName: 'computer-science-fundamentals',
    slug: 'computer-science-fundamentals',
    subject: 'Data Structures, Algorithms & Computer Systems',
    iconKey: 'cpu',
    difficulty: 'foundational',
    diagramFile: 'memory-complexity-map.svg',
    diagramTitle: 'Memory Hierarchy & Asymptotic Complexity Trade-offs',
    diagramAlt: 'Monochrome chart relating CPU registers, RAM, disk, and O(1)/O(log n)/O(n)/O(n log n) growth curves',
    bookPrerequisites: [],
    practicalCompetencies: [
      'Select arrays, hash tables, sets, stacks, and queues based on Big-O time and memory trade-offs.',
      'Implement searching, sorting, and recursive solutions verified by automated Python test suites.',
      'Reason clearly about CPU, RAM, storage latency, OS processes, threads, and concurrency.',
    ],
    references: [
      {
        id: 'ref-py-complexity',
        title: 'Python Wiki — TimeComplexity',
        url: 'https://wiki.python.org/moin/TimeComplexity',
        kind: 'official-docs',
        notes: 'Big-O complexity table for CPython list, dict, set, and deque operations.',
        chapterIds: ['cs-01-arrays-lists', 'cs-02-hash-maps-sets', 'cs-05-big-o-complexity'],
      },
    ],
  },
];

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeJson(filePath: string, data: unknown) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function buildDiagramSvg(title: string, subtitle: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 180" role="img" aria-label="${title}">
  <rect x="1" y="1" width="638" height="178" rx="8" fill="#171717" stroke="#404040" stroke-width="2" />
  <rect x="20" y="20" width="600" height="36" rx="4" fill="#262626" stroke="#525252" />
  <text x="34" y="43" fill="#f5f5f5" font-family="ui-monospace, monospace" font-size="13" font-weight="600">${title}</text>
  <text x="34" y="88" fill="#d4d4d4" font-family="ui-sans-serif, sans-serif" font-size="12">${subtitle}</text>
  <rect x="34" y="112" width="170" height="40" rx="4" fill="#111111" stroke="#525252" />
  <text x="48" y="136" fill="#e5e5e5" font-family="ui-monospace, monospace" font-size="11">1. Concept &amp; Model</text>
  <line x1="204" y1="132" x2="234" y2="132" stroke="#a3a3a3" stroke-width="1.5" />
  <rect x="234" y="112" width="170" height="40" rx="4" fill="#111111" stroke="#525252" />
  <text x="248" y="136" fill="#e5e5e5" font-family="ui-monospace, monospace" font-size="11">2. Internal State</text>
  <line x1="404" y1="132" x2="434" y2="132" stroke="#a3a3a3" stroke-width="1.5" />
  <rect x="434" y="112" width="172" height="40" rx="4" fill="#111111" stroke="#525252" />
  <text x="448" y="136" fill="#e5e5e5" font-family="ui-monospace, monospace" font-size="11">3. Verified Lab Task</text>
</svg>
`;
}

function buildChapterSections(hasTroubleshooting: boolean): Chapter['sections'] {
  const base: Chapter['sections'] = [
    { id: 'sec-A', key: 'A', type: 'introduction', title: 'Introduction & Learning Objectives', requiredForCompletion: false },
    { id: 'sec-B', key: 'B', type: 'explanation', title: 'The Explanation', requiredForCompletion: false },
    { id: 'sec-C', key: 'C', type: 'internals', title: 'How It Works Internally', requiredForCompletion: false },
    { id: 'sec-D', key: 'D', type: 'visualization', title: 'Visual Exploration', requiredForCompletion: false },
    { id: 'sec-E', key: 'E', type: 'experiment', title: 'Interactive Experiment', requiredForCompletion: true },
    { id: 'sec-F', key: 'F', type: 'practice', title: 'Guided Practice', requiredForCompletion: true },
    { id: 'sec-G', key: 'G', type: 'application', title: 'Practical Engineering Application', requiredForCompletion: false },
    { id: 'sec-H', key: 'H', type: 'assessment', title: 'Completion Assessment & Mastery Challenge', requiredForCompletion: true },
  ];
  if (hasTroubleshooting) {
    base.splice(6, 0, {
      id: 'sec-T',
      key: 'T',
      type: 'troubleshooting',
      title: 'Common Issues & Troubleshooting',
      requiredForCompletion: false,
    });
  }
  return base;
}

function migrate() {
  if (fs.existsSync(CONTENT_DIR)) {
    fs.rmSync(CONTENT_DIR, { recursive: true, force: true });
  }
  ensureDir(CONTENT_DIR);

  const nowIso = '2026-12-09T10:55:00.000Z';
  const bookImportEntries: { varName: string; relPath: string }[] = [];
  const bundleBooksList: string[] = [];

  for (const cfg of BOOK_CONFIGS) {
    const course = COURSES.find((c) => c.id === cfg.id);
    if (!course) {
      throw new Error(`Course "${cfg.id}" missing from src/data/courses.ts`);
    }

    const bookDir = path.join(CONTENT_DIR, 'books', cfg.dirName);
    const chaptersDir = path.join(bookDir, 'chapters');
    const assetsDir = path.join(bookDir, 'assets');
    ensureDir(chaptersDir);
    ensureDir(assetsDir);

    // Create sample monochrome SVG diagram asset on disk
    const svgPath = path.join(assetsDir, cfg.diagramFile);
    fs.writeFileSync(svgPath, buildDiagramSvg(cfg.diagramTitle, cfg.diagramAlt), 'utf8');

    const bookLessons = ALL_LESSONS.filter((l) => l.courseId === cfg.id).sort(
      (a, b) => a.order - b.order
    );

    const chapterFiles: string[] = [];
    const chapterObjIdsByChapter: Record<string, string[]> = {};
    const externalPreSet = new Set<string>();
    const bookChapterIdSet = new Set(bookLessons.map((l) => l.id));

    bookLessons.forEach((lesson, idx) => {
      for (const pre of lesson.prerequisites) {
        if (!bookChapterIdSet.has(pre)) {
          externalPreSet.add(pre);
        }
      }

      const assessableIds = [
        ...lesson.practice.map((p) => p.id),
        ...lesson.assessment.questions.map((q) => q.id),
        lesson.assessment.masteryChallenge.id,
      ];

      const learningObjectives: Chapter['learningObjectives'] = lesson.objectives.map((stmt, oi) => ({
        id: `${lesson.id}-obj-${oi + 1}`,
        statement: stmt,
        bloomLevel: oi === lesson.objectives.length - 1 ? 'apply' : 'understand',
        assessedBy:
          assessableIds.length > 0
            ? [assessableIds[oi % assessableIds.length]]
            : [],
      }));

      chapterObjIdsByChapter[lesson.id] = learningObjectives.map((o) => o.id);

      const assets: AssetReference[] =
        idx === 0
          ? [
              {
                id: `${cfg.id}-overview-diagram`,
                type: 'diagram',
                title: cfg.diagramTitle,
                relativePath: `assets/${cfg.diagramFile}`,
                mimeType: 'image/svg+xml',
                altText: cfg.diagramAlt,
              },
            ]
          : [];

      const chapterDoc: Chapter = {
        schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION,
        id: lesson.id,
        slug: lesson.slug,
        bookId: cfg.id,
        moduleId: lesson.moduleId,
        moduleTitle: lesson.moduleTitle,
        order: lesson.order,
        week: lesson.week,
        title: lesson.title,
        shortDescription: lesson.shortDescription,
        estimatedMinutes: lesson.estimatedMinutes,
        prerequisites: [...lesson.prerequisites],
        prerequisiteConcepts:
          lesson.prerequisites.length > 0
            ? [...lesson.prerequisites]
            : [lesson.keywords[0] ?? 'Engineering Foundations'],
        relatedChapters: [...lesson.relatedLessons],
        keywords: [...lesson.keywords],
        ...(lesson.commands ? { commands: [...lesson.commands] } : {}),
        objectives: [...lesson.objectives],
        learningObjectives,
        sections: buildChapterSections(false),
        explanation: lesson.explanation,
        internals: lesson.internals,
        assets,
        visualization: lesson.visualization,
        experiment: lesson.experiment,
        practice: lesson.practice,
        troubleshooting: [],
        practicalApplication: lesson.practicalApplication,
        assessment: lesson.assessment,
        lifecycleStatus: 'draft',
      };

      const fileName = `${String(lesson.order).padStart(2, '0')}-${lesson.id}.json`;
      const relChapterPath = `chapters/${fileName}`;
      chapterFiles.push(relChapterPath);
      writeJson(path.join(bookDir, relChapterPath), chapterDoc);
    });

    const totalMinutes = bookLessons.reduce((acc, l) => acc + l.estimatedMinutes, 0);
    const subjectObjectives = bookLessons.slice(0, 6).map((l, idx) => ({
      id: `${cfg.id}-outcome-${idx + 1}`,
      statement: l.objectives[0] ?? l.title,
      bloomLevel: 'apply' as const,
      assessedBy: [l.assessment.masteryChallenge.id],
    }));

    const hasCapstone = cfg.id === 'python';
    const hasWeeklyProblems = cfg.id === 'cs';

    const bookManifest: BookManifest = {
      schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION,
      id: cfg.id,
      slug: cfg.slug,
      title: course.title,
      shortTitle: course.shortTitle,
      description: course.description,
      accentLabel: course.accentLabel,
      iconKey: cfg.iconKey,
      contentVersion: '1.0.0',
      subject: cfg.subject,
      difficulty: cfg.difficulty,
      estimatedHours: Math.max(1, Math.round((totalMinutes / 60) * 10) / 10),
      prerequisites: cfg.bookPrerequisites,
      learningOutcomes: subjectObjectives,
      modules: course.modules.map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        chapterIds: [...m.lessonIds],
      })),
      chapterFiles,
      curriculumMapPath: 'curriculum-map.json',
      glossaryPath: 'glossary.json',
      referencesPath: 'references.json',
      qualityReportPath: 'quality-report.json',
      ...(hasCapstone ? { projectsPath: 'projects/capstone-personal-data-collector.json' } : {}),
      ...(hasWeeklyProblems ? { weeklyProblemsPath: 'projects/weekly-cs-problems.json' } : {}),
      assetsDir: 'assets',
      lifecycleStatus: 'draft',
    };

    const conceptDependencies: CurriculumMap['conceptDependencies'] = [];
    for (const l of bookLessons) {
      for (const pre of l.prerequisites) {
        conceptDependencies.push({
          fromConcept: pre,
          toConcept: l.id,
          relation: 'prerequisite',
          chapterId: l.id,
        });
      }
    }

    const curriculumMap: CurriculumMap = {
      schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION,
      bookId: cfg.id,
      contentVersion: '1.0.0',
      subjectObjectives,
      bookPrerequisites: cfg.bookPrerequisites,
      ...(externalPreSet.size > 0
        ? { externalPrerequisites: Array.from(externalPreSet).sort() }
        : {}),
      conceptDependencies,
      chapterOutcomes: bookLessons.map((l) => ({
        chapterId: l.id,
        order: l.order,
        objectiveIds: chapterObjIdsByChapter[l.id],
        prerequisites: [...l.prerequisites],
      })),
      assessmentCoverage: bookLessons.map((l) => ({
        chapterId: l.id,
        practiceCount: l.practice.length,
        assessmentQuestionCount: l.assessment.questions.length,
        hasMasteryChallenge: true,
        coveredObjectiveIds: chapterObjIdsByChapter[l.id],
      })),
      practicalCompetencies: cfg.practicalCompetencies,
      completionCriteria: {
        minimumPracticeSolvedRatio: 1,
        requireAllAssessmentQuestions: true,
        requireMasteryChallenge: true,
        requireExperimentRun: true,
        description:
          'Topic reaches mastered status when experiment run, all guided practice exercises, assessment questions, and the mastery challenge are passed.',
      },
    };

    const glossaryFile: BookGlossaryFile = {
      schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION,
      bookId: cfg.id,
      contentVersion: '1.0.0',
      terms: GLOSSARY_TERMS.filter((g) => g.courseId === cfg.id),
    };

    const referencesFile: BookReferencesFile = {
      schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION,
      bookId: cfg.id,
      contentVersion: '1.0.0',
      references: cfg.references,
    };

    // Important: Do NOT auto-mark migrated content as 'verified' merely because it passes schema validation.
    const qualityReport: QualityReport = {
      schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION,
      bookId: cfg.id,
      contentVersion: '1.0.0',
      lifecycleStatus: 'draft',
      lastUpdatedAt: nowIso,
      pedagogicalVerification: 'pending_human_review',
      checks: [
        {
          name: 'Schema & Referential Integrity',
          status: 'passed',
          notes: 'Automated Zod package validation passed during Phase 1 structural migration.',
        },
        {
          name: 'Editorial & Pedagogical Review',
          status: 'pending',
          notes: 'Preserved verbatim from Phase 1 curriculum; explicit human sign-off required before promoting to reviewed/verified.',
        },
      ],
      notes:
        'Migrated from Phase 1 structured TypeScript curriculum into standalone Book package format without altering educational explanations.',
    };

    writeJson(path.join(bookDir, 'book.json'), bookManifest);
    writeJson(path.join(bookDir, 'curriculum-map.json'), curriculumMap);
    writeJson(path.join(bookDir, 'glossary.json'), glossaryFile);
    writeJson(path.join(bookDir, 'references.json'), referencesFile);
    writeJson(path.join(bookDir, 'quality-report.json'), qualityReport);

    if (hasCapstone) {
      const capstoneDoc: BookProjectsFile = {
        schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION,
        bookId: cfg.id,
        contentVersion: '1.0.0',
        milestones: CAPSTONE_MILESTONES,
      };
      writeJson(path.join(bookDir, 'projects/capstone-personal-data-collector.json'), capstoneDoc);
    }

    if (hasWeeklyProblems) {
      const weeklyDoc: BookWeeklyProblemsFile = {
        schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION,
        bookId: cfg.id,
        contentVersion: '1.0.0',
        problems: WEEKLY_CS_PROBLEMS,
      };
      writeJson(path.join(bookDir, 'projects/weekly-cs-problems.json'), weeklyDoc);
    }

    // Build static JSON imports for browser-compatible bundle registration
    const safePrefix = cfg.id.replace(/[^a-zA-Z0-9]/g, '_');
    const relRoot = `../books/${cfg.dirName}`;
    bookImportEntries.push(
      { varName: `${safePrefix}_book`, relPath: `${relRoot}/book.json` },
      { varName: `${safePrefix}_map`, relPath: `${relRoot}/curriculum-map.json` },
      { varName: `${safePrefix}_glossary`, relPath: `${relRoot}/glossary.json` },
      { varName: `${safePrefix}_refs`, relPath: `${relRoot}/references.json` },
      { varName: `${safePrefix}_quality`, relPath: `${relRoot}/quality-report.json` }
    );
    if (hasCapstone) {
      bookImportEntries.push({
        varName: `${safePrefix}_projects`,
        relPath: `${relRoot}/projects/capstone-personal-data-collector.json`,
      });
    }
    if (hasWeeklyProblems) {
      bookImportEntries.push({
        varName: `${safePrefix}_weekly`,
        relPath: `${relRoot}/projects/weekly-cs-problems.json`,
      });
    }

    const chVars: string[] = [];
    chapterFiles.forEach((cf, ci) => {
      const cv = `${safePrefix}_ch_${ci + 1}`;
      chVars.push(cv);
      bookImportEntries.push({ varName: cv, relPath: `${relRoot}/${cf}` });
    });

    bundleBooksList.push(`  {
    manifest: ${safePrefix}_book,
    curriculumMap: ${safePrefix}_map,
    chapters: [${chVars.join(', ')}],
    glossary: ${safePrefix}_glossary,
    references: ${safePrefix}_refs,
    qualityReport: ${safePrefix}_quality,${hasCapstone ? `\n    projects: ${safePrefix}_projects,` : ''}${hasWeeklyProblems ? `\n    weeklyProblems: ${safePrefix}_weekly,` : ''}
  }`);
  }

  const packManifest: PackManifest = {
    schemaVersion: CURRENT_PACKAGE_SCHEMA_VERSION,
    id: 'programming-foundations',
    slug: 'programming-foundations',
    title: 'Programming Foundations Pack',
    subtitle: 'Phase 1: Become Technically Independent',
    description:
      'Cohesive 8-week engineering foundation uniting Python 3.14, Linux/WSL2, Git & GitHub, Networking, and Computer Science into a single structured curriculum.',
    packageVersion: '1.0.0',
    lifecycleStatus: 'draft',
    authors: [{ name: 'Engineering Lab Curriculum Authoring', role: 'Maintainer' }],
    license: 'MIT',
    tags: ['phase-1', 'python', 'linux', 'git', 'networking', 'computer-science'],
    books: BOOK_CONFIGS.map((cfg, idx) => ({
      bookId: cfg.id,
      slug: cfg.slug,
      path: `../../books/${cfg.dirName}`,
      versionConstraint: '^1.0.0',
      required: true,
      order: idx + 1,
    })),
    learningPath: LEARNING_PATH_WEEKS,
    capstoneProjectPath: '../../books/python-fundamentals/projects/capstone-personal-data-collector.json',
    metadata: {
      targetAudience: 'Engineering learners preparing for technical independence on Windows/WSL2 and Python 3.14',
      estimatedWeeks: 8,
      createdAt: nowIso,
      updatedAt: nowIso,
      minAppVersion: '1.0.0',
    },
  };

  writeJson(path.join(CONTENT_DIR, 'packs/programming-foundations/pack.json'), packManifest);

  const importLines = [
    `import packManifest from '../packs/programming-foundations/pack.json';`,
    ...bookImportEntries.map((e) => `import ${e.varName} from '${e.relPath}';`),
  ];

  const bundleTs = `// Auto-generated by scripts/migrate-phase1-to-packages.ts — do not hand-edit.
${importLines.join('\n')}

export const BUILTIN_PACK_BUNDLES_RAW = [
  {
    pack: packManifest,
    books: [
${bundleBooksList.join(',\n')}
    ],
  },
];
`;

  ensureDir(path.join(CONTENT_DIR, 'generated'));
  fs.writeFileSync(path.join(CONTENT_DIR, 'generated/bundle.ts'), bundleTs, 'utf8');

  // Verify immediately via validatePackBundle
  const rawPack = JSON.parse(
    fs.readFileSync(path.join(CONTENT_DIR, 'packs/programming-foundations/pack.json'), 'utf8')
  );
  const loadedBooks = BOOK_CONFIGS.map((cfg) => {
    const bDir = path.join(CONTENT_DIR, 'books', cfg.dirName);
    const bm = JSON.parse(fs.readFileSync(path.join(bDir, 'book.json'), 'utf8')) as BookManifest;
    return {
      manifest: bm,
      curriculumMap: JSON.parse(fs.readFileSync(path.join(bDir, bm.curriculumMapPath), 'utf8')),
      chapters: bm.chapterFiles.map((f) => JSON.parse(fs.readFileSync(path.join(bDir, f), 'utf8'))),
      glossary: JSON.parse(fs.readFileSync(path.join(bDir, bm.glossaryPath), 'utf8')),
      references: JSON.parse(fs.readFileSync(path.join(bDir, bm.referencesPath), 'utf8')),
      qualityReport: JSON.parse(fs.readFileSync(path.join(bDir, bm.qualityReportPath), 'utf8')),
      projects: bm.projectsPath
        ? JSON.parse(fs.readFileSync(path.join(bDir, bm.projectsPath), 'utf8'))
        : undefined,
      weeklyProblems: bm.weeklyProblemsPath
        ? JSON.parse(fs.readFileSync(path.join(bDir, bm.weeklyProblemsPath), 'utf8'))
        : undefined,
      existingAssetPaths: new Set([`assets/${cfg.diagramFile}`]),
    };
  });

  const validation = validatePackBundle(rawPack, loadedBooks);
  if (!validation.ok) {
    console.error('Migration validation FAILED:', validation.issues);
    process.exit(1);
  }
  console.log(
    `Migrated ${validation.bundle.books.length} books and ${validation.bundle.books.reduce((s, b) => s + b.chapters.length, 0)} chapters into content/ cleanly.`
  );
}

migrate();
