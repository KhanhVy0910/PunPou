import type { GrammarQuestion } from '../types/grammar';
import type { PublicPkQuestion } from '../types/pk';

export const PK_MATCH_QUESTION_COUNT = 50;
export const PK_TARGET_ORDERING_COUNT = 15;
export const PK_QUESTION_COUNT_OPTIONS = [20, 25, 30, 35, 40, 45, 50] as const;
export type PkQuestionCount = (typeof PK_QUESTION_COUNT_OPTIONS)[number];

export interface BankValidationResult {
  valid: boolean;
  totalValid: number;
  multipleChoiceCount: number;
  sentenceOrderingCount: number;
  errorMessage: string | null;
}

export function isValidPkQuestion(question: GrammarQuestion): boolean {
  if (question.type === 'multiple-choice') {
    return (
      question.choices.length === 4 &&
      ['1', '2', '3', '4'].includes(question.correctChoiceId) &&
      Boolean(question.promptParts.before || question.promptParts.after)
    );
  }
  return (
    question.chunks.length === 4 &&
    question.correctOrder.length === 4 &&
    question.starIndex >= 0 &&
    question.starIndex <= 3 &&
    Boolean(question.promptParts.before || question.promptParts.after)
  );
}

export function evaluateBankSufficiency(
  bank: GrammarQuestion[],
  requiredCount: number = PK_MATCH_QUESTION_COUNT
): BankValidationResult {
  const validQuestions = bank.filter(isValidPkQuestion);
  const mc = validQuestions.filter((q) => q.type === 'multiple-choice').length;
  const so = validQuestions.filter((q) => q.type === 'sentence-ordering').length;
  const totalValid = validQuestions.length;

  if (totalValid < requiredCount) {
    return {
      valid: false,
      totalValid,
      multipleChoiceCount: mc,
      sentenceOrderingCount: so,
      errorMessage: `Ngân hàng câu hỏi hiện có ${totalValid} câu hợp lệ, chưa đủ ${requiredCount} câu không trùng lặp để mở trận PK.`,
    };
  }

  return {
    valid: true,
    totalValid,
    multipleChoiceCount: mc,
    sentenceOrderingCount: so,
    errorMessage: null,
  };
}

function shuffleInPlace<T>(items: T[], rng: () => number = Math.random): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * Sampling without replacement from the full bank with balanced distribution
 * between 文の文法1 (multiple-choice) and 文の文法2 (sentence-ordering).
 */
export function samplePkQuestions(
  bank: GrammarQuestion[],
  count: number = PK_MATCH_QUESTION_COUNT,
  rng: () => number = Math.random
): GrammarQuestion[] {
  const valid = bank.filter(isValidPkQuestion);
  if (valid.length < count) {
    throw new Error(
      `INSUFFICIENT_QUESTION_BANK: Cần ${count} câu hỏi hợp lệ nhưng chỉ có ${valid.length}.`
    );
  }

  const mcPool = shuffleInPlace(
    valid.filter((q) => q.type === 'multiple-choice'),
    rng
  );
  const soPool = shuffleInPlace(
    valid.filter((q) => q.type === 'sentence-ordering'),
    rng
  );

  const targetSo = Math.min(Math.round((PK_TARGET_ORDERING_COUNT / PK_MATCH_QUESTION_COUNT) * count), soPool.length);
  const targetMc = Math.min(count - targetSo, mcPool.length);
  const finalSo = Math.min(count - targetMc, soPool.length);

  const selected = [...mcPool.slice(0, targetMc), ...soPool.slice(0, finalSo)];
  return shuffleInPlace(selected, rng);
}

/**
 * Strips correct answer & explanation so active PK view never leaks answer keys.
 */
export function toPublicPkQuestion(question: GrammarQuestion): PublicPkQuestion {
  if (question.type === 'multiple-choice') {
    return {
      id: question.id,
      type: 'multiple-choice',
      promptParts: { ...question.promptParts },
      choices: [...question.choices] as typeof question.choices,
    };
  }
  return {
    id: question.id,
    type: 'sentence-ordering',
    promptParts: { ...question.promptParts },
    starIndex: question.starIndex,
    chunks: [...question.chunks] as [
      typeof question.chunks[0],
      typeof question.chunks[1],
      typeof question.chunks[2],
      typeof question.chunks[3],
    ],
  };
}
