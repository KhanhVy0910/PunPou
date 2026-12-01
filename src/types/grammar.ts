export type CurriculumId = 'shin-kanzen' | 'sou-matome';

export type QuestionType = 'multiple-choice' | 'sentence-ordering';

export interface GrammarExample {
  jp: string;
  furigana?: string;
  vi: string;
}

export interface GrammarPoint {
  id: string;
  lessonId: string;
  pattern: string;
  reading?: string;
  meaning: string;
  connections: string[];
  usage: string;
  examples: GrammarExample[];
  notes: string[];
}

export interface DistractorExplanation {
  label: string;
  reason: string;
}

export interface QuestionExplanation {
  correctAnswerSummary: string;
  fullSentenceJp: string;
  fullSentenceFurigana: string;
  translationVi: string;
  grammarAnalysis: string;
  whyCorrect: string;
  distractorAnalysis: DistractorExplanation[];
  jlptTip: string;
}

export interface QuestionChoice {
  id: string; // '1' | '2' | '3' | '4'
  text: string;
}

export interface BaseQuestion {
  id: string;
  lessonId: string;
  type: QuestionType;
  grammarIds: string[];
  promptParts: {
    before: string;
    after: string;
    furiganaPrompt?: string;
  };
  explanation: QuestionExplanation;
  sourceType?: 'curriculum' | 'exam25';
  sourceId?: string;
  examNumber?: number;
  questionNumber?: number;
  examSection?: '問題1' | '問題2' | '問題3';
  passageJp?: string;
  passageFurigana?: string;
  mappingStatus?: 'mapped' | 'unmapped';
  verificationStatus?: 'verified' | 'needs_review';
  isActive?: boolean;
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  type: 'multiple-choice';
  choices: [QuestionChoice, QuestionChoice, QuestionChoice, QuestionChoice];
  correctChoiceId: string;
}

export interface SentenceOrderingQuestion extends BaseQuestion {
  type: 'sentence-ordering';
  starIndex: number; // 0-based index among the 4 slots (typically 2 for _ _ ★ _)
  chunks: [QuestionChoice, QuestionChoice, QuestionChoice, QuestionChoice];
  correctOrder: [string, string, string, string]; // array of chunk ids in slot order 0..3
}

export type GrammarQuestion = MultipleChoiceQuestion | SentenceOrderingQuestion;

export interface Lesson {
  id: string;
  order: number;
  curriculum: CurriculumId;
  curriculumLabel: string;
  sectionGroup: string;
  title: string;
  japaneseTitle?: string;
  description: string;
  grammarIds: string[];
  questionIds: string[];
  isReviewLesson?: boolean;
}
