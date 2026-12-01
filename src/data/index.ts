import type { CurriculumId, GrammarPoint, GrammarQuestion, Lesson, QuestionType } from '../types/grammar';
import type { PracticeSessionConfig } from '../types/practice';
import { ALL_GRAMMAR_POINTS, GRAMMAR_BY_ID } from './grammar';
import { LESSONS } from './lessons';
import { ALL_QUESTIONS, CURRICULUM_QUESTIONS, EXAM25_QUESTIONS, QUESTION_BY_ID } from './questions';
import { EXAM25_LESSON_QUESTION_IDS } from './questions/exam25Mapping';

export {
  LESSONS,
  ALL_GRAMMAR_POINTS,
  GRAMMAR_BY_ID,
  ALL_QUESTIONS,
  CURRICULUM_QUESTIONS,
  EXAM25_QUESTIONS,
  QUESTION_BY_ID,
};

export function getLessonById(lessonId: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === lessonId);
}

export function getGrammarForLesson(lesson: Lesson): GrammarPoint[] {
  return lesson.grammarIds
    .map((id) => GRAMMAR_BY_ID[id])
    .filter((item): item is GrammarPoint => Boolean(item));
}

export function getQuestionsForLesson(lesson: Lesson): GrammarQuestion[] {
  const orderedIds: string[] = [];
  const seen = new Set<string>();

  for (const id of lesson.questionIds) {
    if (!seen.has(id)) {
      seen.add(id);
      orderedIds.push(id);
    }
  }
  for (const id of EXAM25_LESSON_QUESTION_IDS[lesson.id] ?? []) {
    if (!seen.has(id)) {
      seen.add(id);
      orderedIds.push(id);
    }
  }

  return orderedIds
    .map((id) => QUESTION_BY_ID[id])
    .filter((item): item is GrammarQuestion => Boolean(item));
}

export function getQuestionCountForLesson(lesson: Lesson): number {
  return getQuestionsForLesson(lesson).length;
}

export function buildLessonSessionConfig(lesson: Lesson): PracticeSessionConfig {
  const lessonQuestions = getQuestionsForLesson(lesson);
  return {
    mode: 'lesson',
    sessionId: lesson.id,
    title: lesson.title,
    subtitle: lesson.curriculumLabel,
    questionIds: lessonQuestions.map((q) => q.id),
    grammarIds: lesson.grammarIds,
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects non-repeating random verified questions for Comprehensive Practice.
 */
export function selectComprehensiveQuestions(
  sourceBank: GrammarQuestion[],
  filters?: {
    sources?: ('curriculum' | 'exam25')[];
    curriculums?: CurriculumId[];
    lessonIds?: string[];
    grammarIds?: string[];
    questionTypes?: QuestionType[];
    questionLimit?: number;
    balanceByGrammar?: boolean;
  }
): GrammarQuestion[] {
  let pool = sourceBank.filter(
    (q) => q.verificationStatus !== 'needs_review' && q.isActive !== false
  );

  if (filters?.sources && filters.sources.length > 0) {
    const allowedSources = new Set(filters.sources);
    pool = pool.filter((q) => {
      const src = q.sourceType ?? (q.id.startsWith('e25-') ? 'exam25' : 'curriculum');
      return allowedSources.has(src);
    });
  }

  if (filters?.curriculums && filters.curriculums.length > 0) {
    const allowedCurriculums = new Set(filters.curriculums);
    const allowedGrammarIds = new Set(
      ALL_GRAMMAR_POINTS.filter((g) => {
        const l = LESSONS.find((item) => item.id === g.lessonId);
        return l ? allowedCurriculums.has(l.curriculum) : false;
      }).map((g) => g.id)
    );
    const allowedLessonIds = new Set(
      LESSONS.filter((l) => allowedCurriculums.has(l.curriculum)).map((l) => l.id)
    );
    pool = pool.filter(
      (q) =>
        (q.lessonId && allowedLessonIds.has(q.lessonId)) ||
        q.grammarIds.some((gid) => allowedGrammarIds.has(gid))
    );
  }

  if (filters?.lessonIds && filters.lessonIds.length > 0) {
    const allowedLessons = new Set(filters.lessonIds);
    const grammarInLessons = new Set(
      LESSONS.filter((l) => allowedLessons.has(l.id)).flatMap((l) => l.grammarIds)
    );
    pool = pool.filter(
      (q) =>
        (q.lessonId && allowedLessons.has(q.lessonId)) ||
        q.grammarIds.some((gid) => grammarInLessons.has(gid))
    );
  }

  if (filters?.grammarIds && filters.grammarIds.length > 0) {
    const allowedGrammar = new Set(filters.grammarIds);
    pool = pool.filter((q) => q.grammarIds.some((gid) => allowedGrammar.has(gid)));
  }

  if (filters?.questionTypes && filters.questionTypes.length > 0) {
    const allowedTypes = new Set(filters.questionTypes);
    pool = pool.filter((q) => allowedTypes.has(q.type));
  }

  // Deduplicate by ID just in case
  const uniquePool = Array.from(new Map(pool.map((q) => [q.id, q])).values());

  let ordered: GrammarQuestion[];
  if (filters?.balanceByGrammar) {
    // Interleave questions round-robin across primary grammar bucket so concepts are evenly sampled
    const buckets = new Map<string, GrammarQuestion[]>();
    for (const q of shuffleArray(uniquePool)) {
      const key = q.grammarIds[0] ?? 'unmapped';
      const arr = buckets.get(key) ?? [];
      arr.push(q);
      buckets.set(key, arr);
    }
    ordered = [];
    const iterators = shuffleArray([...buckets.values()]);
    let added = true;
    while (added) {
      added = false;
      for (const arr of iterators) {
        const next = arr.pop();
        if (next) {
          ordered.push(next);
          added = true;
        }
      }
    }
  } else {
    ordered = shuffleArray(uniquePool);
  }

  if (filters?.questionLimit && filters.questionLimit > 0) {
    return shuffleArray(ordered.slice(0, filters.questionLimit));
  }
  return ordered;
}

export function buildComprehensiveSessionConfig(filters?: {
  curriculums?: CurriculumId[];
  questionTypes?: QuestionType[];
  questionLimit?: number;
}): PracticeSessionConfig {
  const selected = selectComprehensiveQuestions(ALL_QUESTIONS, filters);
  const grammarIds = Array.from(new Set(selected.flatMap((q) => q.grammarIds)));

  return {
    mode: 'comprehensive',
    sessionId: 'comprehensive-custom',
    title: 'Luyện tập tổng hợp JLPT N3',
    subtitle: 'Tổng hợp đa bài học & Ngân hàng 25 đề',
    questionIds: selected.map((q) => q.id),
    grammarIds,
    filters,
  };
}
