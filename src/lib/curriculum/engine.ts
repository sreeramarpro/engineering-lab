import { BUILTIN_PACK_BUNDLES_RAW } from '../../../content/generated/bundle';
import {
  CurriculumEngineData,
  InstalledBookEntry,
  buildEngineDataFromBooks,
  buildEngineDataFromBundles,
} from '@/lib/packages/adapter';
import { LoadedBookPackage, LoadedPackBundle, validatePackBundle } from '@/lib/packages/validator';
import type {
  CapstoneMilestone,
  Course,
  CourseId,
  GlossaryTerm,
  Lesson,
  WeeklyCSProblem,
} from '@/types/curriculum';
import type {
  CurriculumMap,
  PackLearningWeek,
  PackManifest,
  QualityReport,
} from '@/types/package';

export interface SearchHit {
  kind: 'lesson' | 'glossary' | 'cs-problem';
  id: string;
  title: string;
  subtitle: string;
  courseId?: CourseId;
  href: string;
  matchedIn: string;
}

export interface CurriculumEngine {
  packs: PackManifest[];
  books: InstalledBookEntry[];
  courses: Course[];
  lessons: Lesson[];
  glossaryTerms: GlossaryTerm[];
  weeklyProblems: WeeklyCSProblem[];
  capstoneMilestones: CapstoneMilestone[];
  learningPathWeeks: PackLearningWeek[];
  getPackById: (id: string) => PackManifest | undefined;
  getBookById: (id: string) => InstalledBookEntry | undefined;
  getBookCurriculumMap: (bookId: string) => CurriculumMap | undefined;
  getBookQualityReport: (bookId: string) => QualityReport | undefined;
  getProblemsForBook: (bookId: string) => WeeklyCSProblem[];
  getLessonById: (id: string) => Lesson | undefined;
  getCourseById: (id: CourseId) => Course | undefined;
  getLessonsForCourse: (courseId: CourseId) => Lesson[];
  getAdjacentLessons: (lessonId: string) => { prev: Lesson | null; next: Lesson | null };
  searchCurriculum: (query: string) => SearchHit[];
}

export function createCurriculumEngine(bundles: LoadedPackBundle[]): CurriculumEngine {
  return createEngineFromData(buildEngineDataFromBundles(bundles));
}

export function createCurriculumEngineFromBooks(
  installedBooks: LoadedBookPackage[],
  catalogPacks: PackManifest[] = []
): CurriculumEngine {
  return createEngineFromData(buildEngineDataFromBooks(installedBooks, catalogPacks));
}

function createEngineFromData(data: CurriculumEngineData): CurriculumEngine {
  const packsById = new Map(data.packs.map((p) => [p.id, p]));
  const booksById = new Map(data.books.map((b) => [b.manifest.id, b]));
  const coursesById = new Map(data.courses.map((c) => [c.id, c]));
  const lessonsById = new Map(data.lessons.map((l) => [l.id, l]));

  const getBookById = (id: string) => booksById.get(id);
  const getCourseById = (id: CourseId) => coursesById.get(id);
  const getLessonById = (id: string) => lessonsById.get(id);

  const getLessonsForCourse = (courseId: CourseId): Lesson[] => {
    const book = booksById.get(courseId);
    if (book) {
      return book.manifest.modules
        .flatMap((m) => m.chapterIds.map((cid) => lessonsById.get(cid)).filter((x): x is Lesson => Boolean(x)));
    }
    return data.lessons.filter((l) => l.courseId === courseId).sort((a, b) => a.order - b.order);
  };

  const getAdjacentLessons = (lessonId: string): { prev: Lesson | null; next: Lesson | null } => {
    const lesson = lessonsById.get(lessonId);
    if (!lesson) return { prev: null, next: null };
    const courseLessons = getLessonsForCourse(lesson.courseId);
    const idx = courseLessons.findIndex((l) => l.id === lessonId);
    return {
      prev: idx > 0 ? courseLessons[idx - 1] : null,
      next: idx >= 0 && idx < courseLessons.length - 1 ? courseLessons[idx + 1] : null,
    };
  };

  const getProblemsForBook = (bookId: string): WeeklyCSProblem[] => {
    return data.weeklyProblemsByBook[bookId] ?? [];
  };

  const searchCurriculum = (query: string): SearchHit[] => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const hits: SearchHit[] = [];

    for (const lesson of data.lessons) {
      const course = getCourseById(lesson.courseId);
      const inTitle = lesson.title.toLowerCase().includes(q);
      const inKeywords = lesson.keywords.some((k) => k.toLowerCase().includes(q));
      const inCommands = (lesson.commands ?? []).some((c) => c.toLowerCase().includes(q));
      const inDesc =
        lesson.shortDescription.toLowerCase().includes(q) ||
        lesson.explanation.definitions.some((d) => d.term.toLowerCase().includes(q));

      if (inTitle || inKeywords || inCommands || inDesc) {
        hits.push({
          kind: 'lesson',
          id: lesson.id,
          title: lesson.title,
          subtitle: `${course?.shortTitle ?? lesson.courseId} · ${lesson.moduleTitle}`,
          courseId: lesson.courseId,
          href: `/lessons/${lesson.id}`,
          matchedIn: inCommands
            ? 'command'
            : inKeywords
              ? 'keyword'
              : inTitle
                ? 'title'
                : 'concept',
        });
      }
    }

    for (const term of data.glossaryTerms) {
      if (
        term.term.toLowerCase().includes(q) ||
        term.shortDef.toLowerCase().includes(q) ||
        term.engineeringContext.toLowerCase().includes(q)
      ) {
        hits.push({
          kind: 'glossary',
          id: term.id,
          title: term.term,
          subtitle: `Glossary · ${term.shortDef.slice(0, 72)}...`,
          courseId: term.courseId,
          href: `/notes?tab=glossary&q=${encodeURIComponent(term.term)}`,
          matchedIn: 'glossary',
        });
      }
    }

    for (const entry of data.books) {
      for (const prob of entry.weeklyProblems) {
        if (
          prob.title.toLowerCase().includes(q) ||
          prob.conceptTag.toLowerCase().includes(q) ||
          prob.prompt.toLowerCase().includes(q)
        ) {
          hits.push({
            kind: 'cs-problem',
            id: prob.id,
            title: `Week ${prob.week}: ${prob.title}`,
            subtitle: `${entry.manifest.shortTitle} Problem · ${prob.difficulty} · ${prob.conceptTag}`,
            courseId: entry.manifest.id,
            href: `/courses/${entry.manifest.id}#weekly-problems`,
            matchedIn: 'problem',
          });
        }
      }
    }

    return hits.slice(0, 20);
  };

  return {
    packs: data.packs,
    books: data.books,
    courses: data.courses,
    lessons: data.lessons,
    glossaryTerms: data.glossaryTerms,
    weeklyProblems: data.weeklyProblems,
    capstoneMilestones: data.capstoneMilestones,
    learningPathWeeks: data.learningPathWeeks,
    getPackById: (id) => packsById.get(id),
    getBookById,
    getBookCurriculumMap: (bookId) => booksById.get(bookId)?.curriculumMap,
    getBookQualityReport: (bookId) => booksById.get(bookId)?.qualityReport,
    getProblemsForBook,
    getLessonById,
    getCourseById,
    getLessonsForCourse,
    getAdjacentLessons,
    searchCurriculum,
  };
}

function loadValidatedBuiltinEngine(): CurriculumEngine {
  const validatedBundles: LoadedPackBundle[] = [];
  for (const rawBundle of BUILTIN_PACK_BUNDLES_RAW) {
    const res = validatePackBundle(rawBundle.pack, rawBundle.books);
    if (!res.ok) {
      throw new Error(
        `Built-in curriculum package validation failed: ${res.issues
          .map((i) => `[${i.code}] ${i.scope}: ${i.message}`)
          .join('; ')}`
      );
    }
    validatedBundles.push(res.bundle);
  }
  return createCurriculumEngine(validatedBundles);
}

export const defaultCurriculumEngine = loadValidatedBuiltinEngine();
