import { defaultCurriculumEngine, SearchHit } from '@/lib/curriculum/engine';
import type { CapstoneMilestone, CourseId, GlossaryTerm, Lesson } from '@/types/curriculum';

export const PACKS = defaultCurriculumEngine.packs;
export const BOOKS = defaultCurriculumEngine.books;
export const COURSES = defaultCurriculumEngine.courses;
export const ALL_LESSONS: Lesson[] = defaultCurriculumEngine.lessons;
export const GLOSSARY_TERMS = defaultCurriculumEngine.glossaryTerms;
export const WEEKLY_CS_PROBLEMS = defaultCurriculumEngine.weeklyProblems;
export const CAPSTONE_MILESTONES: CapstoneMilestone[] = defaultCurriculumEngine.capstoneMilestones;
export const LEARNING_PATH_WEEKS = defaultCurriculumEngine.learningPathWeeks;

export function getPackById(id: string) {
  return defaultCurriculumEngine.getPackById(id);
}

export function getBookById(id: string) {
  return defaultCurriculumEngine.getBookById(id);
}

export function getBookCurriculumMap(bookId: string) {
  return defaultCurriculumEngine.getBookCurriculumMap(bookId);
}

export function getBookQualityReport(bookId: string) {
  return defaultCurriculumEngine.getBookQualityReport(bookId);
}

export function getProblemsForBook(bookId: string) {
  return defaultCurriculumEngine.getProblemsForBook(bookId);
}

export function getLessonById(id: string): Lesson | undefined {
  return defaultCurriculumEngine.getLessonById(id);
}

export function getCourseById(id: CourseId) {
  return defaultCurriculumEngine.getCourseById(id);
}

export function getLessonsForCourse(courseId: CourseId): Lesson[] {
  return defaultCurriculumEngine.getLessonsForCourse(courseId);
}

export function getAdjacentLessons(lessonId: string) {
  return defaultCurriculumEngine.getAdjacentLessons(lessonId);
}

export function searchCurriculum(query: string): SearchHit[] {
  return defaultCurriculumEngine.searchCurriculum(query);
}

export type { GlossaryTerm, SearchHit };
