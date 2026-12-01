import type { GrammarQuestion } from '../../types/grammar';
import { EXAM25_QUESTIONS } from './exam25Questions';
import { SHIN_KANZEN_QUESTIONS } from './shinKanzenQuestions';
import { SOU_MATOME_W1_QUESTIONS } from './souMatomeW1Questions';
import { SOU_MATOME_W1_D7_QUESTIONS } from './souMatomeW1D7Questions';
import { SOU_MATOME_W2_QUESTIONS } from './souMatomeW2Questions';
import { SOU_MATOME_W4_QUESTIONS } from './souMatomeW4Questions';
import { SOU_MATOME_W5_QUESTIONS } from './souMatomeW5Questions';
import { SOU_MATOME_W5_D7_QUESTIONS } from './souMatomeW5D7Questions';
import { SOU_MATOME_W6_QUESTIONS } from './souMatomeW6Questions';

export const CURRICULUM_QUESTIONS: GrammarQuestion[] = [
  ...SHIN_KANZEN_QUESTIONS,
  ...SOU_MATOME_W1_QUESTIONS,
  ...SOU_MATOME_W1_D7_QUESTIONS,
  ...SOU_MATOME_W2_QUESTIONS,
  ...SOU_MATOME_W4_QUESTIONS,
  ...SOU_MATOME_W5_QUESTIONS,
  ...SOU_MATOME_W5_D7_QUESTIONS,
  ...SOU_MATOME_W6_QUESTIONS,
];

export { EXAM25_QUESTIONS };

export const ALL_QUESTIONS: GrammarQuestion[] = [
  ...CURRICULUM_QUESTIONS,
  ...EXAM25_QUESTIONS,
];

export const QUESTION_BY_ID: Record<string, GrammarQuestion> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);
