import type { GrammarQuestion } from '../types/grammar';
import type { LessonProgress, LessonStatus, PracticeSessionState, UserAnswer } from '../types/practice';

const STORAGE_KEY = 'punpou_n3_lesson_progress_v1';

export function createEmptySession(): PracticeSessionState {
  return {
    currentIndex: 0,
    answers: {},
    checkedMap: {},
    flaggedMap: {},
    startedAt: Date.now(),
  };
}

export function isQuestionCorrect(question: GrammarQuestion, answer: UserAnswer | undefined): boolean {
  if (!answer) return false;
  if (question.type === 'multiple-choice' && answer.type === 'multiple-choice') {
    return answer.selectedChoiceId === question.correctChoiceId;
  }
  if (question.type === 'sentence-ordering' && answer.type === 'sentence-ordering') {
    return question.correctOrder.every((chunkId, idx) => answer.slotOrder[idx] === chunkId);
  }
  return false;
}

export function isAnswerReadyToCheck(question: GrammarQuestion, answer: UserAnswer | undefined): boolean {
  if (!answer) return false;
  if (question.type === 'multiple-choice' && answer.type === 'multiple-choice') {
    return answer.selectedChoiceId !== null;
  }
  if (question.type === 'sentence-ordering' && answer.type === 'sentence-ordering') {
    return answer.slotOrder.every((slot) => slot !== null);
  }
  return false;
}

export function computeLessonProgress(
  lessonId: string,
  questions: GrammarQuestion[],
  session: PracticeSessionState,
  prevProgress?: LessonProgress
): LessonProgress {
  const totalQuestions = questions.length;
  let checkedCount = 0;
  let correctCount = 0;

  for (const q of questions) {
    if (session.checkedMap[q.id]) {
      checkedCount += 1;
      if (isQuestionCorrect(q, session.answers[q.id])) {
        correctCount += 1;
      }
    }
  }

  const answeredCount = Object.keys(session.answers).filter((qId) => {
    const q = questions.find((item) => item.id === qId);
    return q ? isAnswerReadyToCheck(q, session.answers[qId]) : false;
  }).length;

  let status: LessonStatus = 'not_started';
  if (totalQuestions > 0 && checkedCount === totalQuestions) {
    status = 'completed';
  } else if (checkedCount > 0 || answeredCount > 0) {
    status = 'in_progress';
  }

  const currentAccuracy =
    checkedCount > 0 ? Math.round((correctCount / checkedCount) * 100) : null;

  const bestAccuracy =
    status === 'completed' && currentAccuracy !== null
      ? Math.max(prevProgress?.bestAccuracy ?? 0, currentAccuracy)
      : (prevProgress?.bestAccuracy ?? null);

  return {
    lessonId,
    status,
    answeredCount,
    checkedCount,
    correctCount,
    totalQuestions,
    lastAccuracy: currentAccuracy,
    bestAccuracy,
    session: {
      ...session,
      completedAt: status === 'completed' ? (session.completedAt ?? Date.now()) : undefined,
    },
    updatedAt: Date.now(),
  };
}

export function loadAllProgress(): Record<string, LessonProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LessonProgress>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLessonProgress(progress: LessonProgress): Record<string, LessonProgress> {
  const all = loadAllProgress();
  const next = {
    ...all,
    [progress.lessonId]: progress,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors cleanly
  }
  return next;
}

export function resetLessonProgress(lessonId: string): Record<string, LessonProgress> {
  const all = loadAllProgress();
  const next = { ...all };
  delete next[lessonId];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors cleanly
  }
  return next;
}
