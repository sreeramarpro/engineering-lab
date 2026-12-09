import type {
  CapstoneMilestone,
  Course,
  GlossaryTerm,
  Lesson,
  WeeklyCSProblem,
} from '@/types/curriculum';
import type {
  BookManifest,
  BookReferencesFile,
  Chapter,
  CurriculumMap,
  PackLearningWeek,
  PackManifest,
  QualityReport,
} from '@/types/package';
import type { LoadedBookPackage, LoadedPackBundle } from '@/lib/packages/validator';

export interface InstalledBookEntry {
  manifest: BookManifest;
  curriculumMap: CurriculumMap;
  chapters: Chapter[];
  glossary: GlossaryTerm[];
  references: BookReferencesFile;
  qualityReport: QualityReport;
  projects: CapstoneMilestone[];
  weeklyProblems: WeeklyCSProblem[];
}

export interface CurriculumEngineData {
  packs: PackManifest[];
  books: InstalledBookEntry[];
  courses: Course[];
  lessons: Lesson[];
  glossaryTerms: GlossaryTerm[];
  weeklyProblems: WeeklyCSProblem[];
  weeklyProblemsByBook: Record<string, WeeklyCSProblem[]>;
  capstoneMilestones: CapstoneMilestone[];
  learningPathWeeks: PackLearningWeek[];
}

export function chapterToLesson(ch: Chapter): Lesson {
  return {
    id: ch.id,
    slug: ch.slug,
    courseId: ch.bookId,
    moduleId: ch.moduleId,
    moduleTitle: ch.moduleTitle,
    order: ch.order,
    week: ch.week,
    title: ch.title,
    shortDescription: ch.shortDescription,
    estimatedMinutes: ch.estimatedMinutes,
    prerequisites: ch.prerequisites,
    relatedLessons: ch.relatedChapters,
    keywords: ch.keywords,
    commands: ch.commands,
    objectives: ch.objectives,
    explanation: ch.explanation,
    internals: ch.internals,
    visualization: ch.visualization,
    experiment: ch.experiment,
    practice: ch.practice,
    troubleshooting: ch.troubleshooting.length > 0 ? ch.troubleshooting : undefined,
    assets: ch.assets.length > 0 ? ch.assets : undefined,
    lifecycleStatus: ch.lifecycleStatus,
    contentSchemaVersion: ch.contentSchemaVersion,
    contentBlocks: ch.contentBlocks,
    practicalApplication: ch.practicalApplication,
    assessment: ch.assessment,
  };
}

export function bookToCourse(book: LoadedBookPackage): Course {
  return {
    id: book.manifest.id,
    title: book.manifest.title,
    shortTitle: book.manifest.shortTitle,
    description: book.manifest.description,
    accentLabel: book.manifest.accentLabel,
    iconKey: book.manifest.iconKey,
    contentVersion: book.manifest.contentVersion,
    lifecycleStatus: book.qualityReport.lifecycleStatus,
    modules: book.manifest.modules.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      lessonIds: m.chapterIds,
    })),
  };
}

function toInstalledBookEntry(pkg: LoadedBookPackage): InstalledBookEntry {
  return {
    manifest: pkg.manifest,
    curriculumMap: pkg.curriculumMap,
    chapters: pkg.chapters,
    glossary: pkg.glossary.terms,
    references: pkg.references,
    qualityReport: pkg.qualityReport,
    projects: pkg.projects?.milestones ?? [],
    weeklyProblems: pkg.weeklyProblems?.problems ?? [],
  };
}

function assembleEngineData(
  orderedBooks: InstalledBookEntry[],
  packs: PackManifest[],
  learningPathWeeks: PackLearningWeek[]
): CurriculumEngineData {
  const courses: Course[] = [];
  const lessons: Lesson[] = [];
  const glossaryTerms: GlossaryTerm[] = [];
  const weeklyProblems: WeeklyCSProblem[] = [];
  const weeklyProblemsByBook: Record<string, WeeklyCSProblem[]> = {};
  const capstoneMilestones: CapstoneMilestone[] = [];

  for (const entry of orderedBooks) {
    courses.push({
      id: entry.manifest.id,
      title: entry.manifest.title,
      shortTitle: entry.manifest.shortTitle,
      description: entry.manifest.description,
      accentLabel: entry.manifest.accentLabel,
      iconKey: entry.manifest.iconKey,
      contentVersion: entry.manifest.contentVersion,
      lifecycleStatus: entry.qualityReport.lifecycleStatus,
      modules: entry.manifest.modules.map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        lessonIds: m.chapterIds,
      })),
    });

    for (const ch of entry.chapters) {
      lessons.push(chapterToLesson(ch));
    }

    glossaryTerms.push(...entry.glossary);

    if (entry.weeklyProblems.length > 0) {
      weeklyProblemsByBook[entry.manifest.id] = entry.weeklyProblems;
      weeklyProblems.push(...entry.weeklyProblems);
    }

    if (entry.projects.length > 0) {
      capstoneMilestones.push(...entry.projects);
    }
  }

  learningPathWeeks.sort((a, b) => a.week - b.week);
  capstoneMilestones.sort((a, b) => a.number - b.number);

  return {
    packs,
    books: orderedBooks,
    courses,
    lessons,
    glossaryTerms,
    weeklyProblems,
    weeklyProblemsByBook,
    capstoneMilestones,
    learningPathWeeks,
  };
}

export function buildEngineDataFromBundles(bundles: LoadedPackBundle[]): CurriculumEngineData {
  const packs: PackManifest[] = [];
  const booksById = new Map<string, InstalledBookEntry>();
  const learningPathWeeks: PackLearningWeek[] = [];

  for (const bundle of bundles) {
    packs.push(bundle.pack);
    for (const wk of bundle.pack.learningPath) {
      if (!learningPathWeeks.some((existing) => existing.week === wk.week)) {
        learningPathWeeks.push(wk);
      }
    }

    for (const pkg of bundle.books) {
      if (booksById.has(pkg.manifest.id)) continue;
      booksById.set(pkg.manifest.id, toInstalledBookEntry(pkg));
    }
  }

  const orderedBooks: InstalledBookEntry[] = [];
  for (const bundle of bundles) {
    for (const pkg of bundle.books) {
      const entry = booksById.get(pkg.manifest.id);
      if (entry && !orderedBooks.includes(entry)) {
        orderedBooks.push(entry);
      }
    }
  }

  return assembleEngineData(orderedBooks, packs, learningPathWeeks);
}

export function buildEngineDataFromBooks(
  installedBooks: LoadedBookPackage[],
  catalogPacks: PackManifest[] = []
): CurriculumEngineData {
  const booksById = new Map<string, InstalledBookEntry>();
  for (const pkg of installedBooks) {
    if (!booksById.has(pkg.manifest.id)) {
      booksById.set(pkg.manifest.id, toInstalledBookEntry(pkg));
    }
  }

  // Order books using pack catalog order where present, followed by any standalone/custom books
  const orderedBooks: InstalledBookEntry[] = [];
  const seenIds = new Set<string>();
  const learningPathWeeks: PackLearningWeek[] = [];

  for (const pack of catalogPacks) {
    for (const ref of pack.books) {
      const entry = booksById.get(ref.bookId);
      if (entry && !seenIds.has(ref.bookId)) {
        orderedBooks.push(entry);
        seenIds.add(ref.bookId);
      }
    }
    for (const wk of pack.learningPath) {
      if (!learningPathWeeks.some((existing) => existing.week === wk.week)) {
        learningPathWeeks.push(wk);
      }
    }
  }

  for (const [id, entry] of booksById.entries()) {
    if (!seenIds.has(id)) {
      orderedBooks.push(entry);
      seenIds.add(id);
    }
  }

  return assembleEngineData(orderedBooks, catalogPacks, learningPathWeeks);
}
