import type { CurriculumId, GrammarPoint, GrammarQuestion, Lesson, QuestionType } from '../types/grammar';
import type { PracticeSessionConfig } from '../types/practice';
import { ALL_GRAMMAR_POINTS, GRAMMAR_BY_ID } from './grammar';
import { LESSONS } from './lessons';
import { ALL_QUESTIONS, QUESTION_BY_ID } from './questions';

export { LESSONS, ALL_GRAMMAR_POINTS, GRAMMAR_BY_ID, ALL_QUESTIONS, QUESTION_BY_ID };

export function getLessonById(lessonId: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === lessonId);
}

export function getGrammarForLesson(lesson: Lesson): GrammarPoint[] {
  return lesson.grammarIds
    .map((id) => GRAMMAR_BY_ID[id])
    .filter((item): item is GrammarPoint => Boolean(item));
}

export function getQuestionsForLesson(lesson: Lesson): GrammarQuestion[] {
  return lesson.questionIds
    .map((id) => QUESTION_BY_ID[id])
    .filter((item): item is GrammarQuestion => Boolean(item));
}

export function buildLessonSessionConfig(lesson: Lesson): PracticeSessionConfig {
  return {
    mode: 'lesson',
    sessionId: lesson.id,
    title: lesson.title,
    subtitle: lesson.curriculumLabel,
    questionIds: lesson.questionIds,
    grammarIds: lesson.grammarIds,
  };
}

/**
 * Extensible builder reserved for Phase 2 (Comprehensive Practice).
 */
export function buildComprehensiveSessionConfig(filters?: {
  curriculums?: CurriculumId[];
  questionTypes?: QuestionType[];
  questionLimit?: number;
}): PracticeSessionConfig {
  let pool = ALL_QUESTIONS;
  if (filters?.curriculums && filters.curriculums.length > 0) {
    const allowedLessons = new Set(
      LESSONS.filter((l) => filters.curriculums?.includes(l.curriculum)).map((l) => l.id)
    );
    pool = pool.filter((q) => allowedLessons.has(q.lessonId));
  }
  if (filters?.questionTypes && filters.questionTypes.length > 0) {
    pool = pool.filter((q) => filters.questionTypes?.includes(q.type));
  }
  const selected = filters?.questionLimit ? pool.slice(0, filters.questionLimit) : pool;
  const grammarIds = Array.from(new Set(selected.flatMap((q) => q.grammarIds)));

  return {
    mode: 'comprehensive',
    sessionId: 'comprehensive-custom',
    title: 'Luyện tập tổng hợp JLPT N3',
    subtitle: 'Tổng hợp đa bài học',
    questionIds: selected.map((q) => q.id),
    grammarIds,
    filters,
  };
}
