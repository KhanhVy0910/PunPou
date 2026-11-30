import type { CurriculumId, QuestionType } from './grammar';

export type LessonStatus = 'not_started' | 'in_progress' | 'completed';

export type PracticeMode = 'lesson' | 'comprehensive';

export type UserAnswer =
  | {
      type: 'multiple-choice';
      selectedChoiceId: string | null;
    }
  | {
      type: 'sentence-ordering';
      /** 4 slots; null means empty slot; string is chunk id ('1'..'4') */
      slotOrder: [string | null, string | null, string | null, string | null];
    };

export interface PracticeSessionState {
  currentIndex: number;
  answers: Record<string, UserAnswer>;
  checkedMap: Record<string, boolean>;
  flaggedMap: Record<string, boolean>;
  startedAt: number;
  completedAt?: number;
}

export interface LessonProgress {
  lessonId: string;
  status: LessonStatus;
  answeredCount: number;
  checkedCount: number;
  correctCount: number;
  totalQuestions: number;
  lastAccuracy: number | null;
  bestAccuracy: number | null;
  session: PracticeSessionState;
  updatedAt: number;
}

/**
 * Extensible configuration model for both Lesson Practice and future Comprehensive Practice.
 */
export interface PracticeSessionConfig {
  mode: PracticeMode;
  sessionId: string;
  title: string;
  subtitle?: string;
  questionIds: string[];
  grammarIds: string[];
  filters?: {
    curriculums?: CurriculumId[];
    questionTypes?: QuestionType[];
    questionLimit?: number;
  };
}
