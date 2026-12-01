import {
  ALL_QUESTIONS,
  QUESTION_BY_ID,
  getQuestionsForLesson as getStaticQuestionsForLesson,
} from '../data';
import { EXAM25_LESSON_QUESTION_IDS } from '../data/questions/exam25Mapping';
import { toPublicPkQuestion } from '../lib/pkQuestionSampler';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type { GrammarQuestion, Lesson, QuestionChoice, QuestionExplanation } from '../types/grammar';
import type { PublicPkQuestion } from '../types/pk';

interface DbQuestionRow {
  id: string;
  source_type: 'curriculum' | 'exam25';
  source_id: string;
  exam_number: number | null;
  question_number: number | null;
  exam_section: '問題1' | '問題2' | '問題3' | null;
  primary_lesson_id: string | null;
  question_type: 'multiple-choice' | 'sentence-ordering';
  prompt_before: string;
  prompt_after: string;
  prompt_furigana: string | null;
  passage_jp: string | null;
  passage_furigana: string | null;
  choices: QuestionChoice[];
  correct_choice_id: string | null;
  star_index: number | null;
  correct_order: [string, string, string, string] | null;
  explanation: QuestionExplanation;
  mapping_status: 'mapped' | 'unmapped';
  verification_status: 'verified' | 'needs_review';
  is_active: boolean;
}

interface DbLinkRow {
  question_id: string;
  concept_id: string;
  lesson_id: string;
}

export interface QuestionBankSnapshot {
  questions: GrammarQuestion[];
  questionById: Record<string, GrammarQuestion>;
  lessonQuestionIdsMap: Record<string, string[]>;
  fromDatabase: boolean;
}

let cachedBankPromise: Promise<QuestionBankSnapshot> | null = null;

function mapDbRowToQuestion(
  row: DbQuestionRow,
  conceptIds: string[]
): GrammarQuestion {
  const base = {
    id: row.id,
    lessonId: row.primary_lesson_id ?? '',
    type: row.question_type,
    grammarIds: conceptIds,
    promptParts: {
      before: row.prompt_before,
      after: row.prompt_after ?? '',
      furiganaPrompt: row.prompt_furigana ?? undefined,
    },
    explanation: row.explanation,
    sourceType: row.source_type,
    sourceId: row.source_id,
    examNumber: row.exam_number ?? undefined,
    questionNumber: row.question_number ?? undefined,
    examSection: row.exam_section ?? undefined,
    passageJp: row.passage_jp ?? undefined,
    passageFurigana: row.passage_furigana ?? undefined,
    mappingStatus: row.mapping_status,
    verificationStatus: row.verification_status,
    isActive: row.is_active,
  };

  if (row.question_type === 'multiple-choice') {
    const c = row.choices as [QuestionChoice, QuestionChoice, QuestionChoice, QuestionChoice];
    return {
      ...base,
      type: 'multiple-choice',
      choices: c,
      correctChoiceId: row.correct_choice_id ?? '1',
    };
  }

  return {
    ...base,
    type: 'sentence-ordering',
    starIndex: row.star_index ?? 2,
    chunks: row.choices as [QuestionChoice, QuestionChoice, QuestionChoice, QuestionChoice],
    correctOrder: row.correct_order ?? ['1', '2', '3', '4'],
  };
}

function buildStaticSnapshot(): QuestionBankSnapshot {
  const lessonQuestionIdsMap: Record<string, string[]> = {};
  for (const [lessonId, qIds] of Object.entries(EXAM25_LESSON_QUESTION_IDS)) {
    lessonQuestionIdsMap[lessonId] = [...qIds];
  }
  return {
    questions: ALL_QUESTIONS,
    questionById: QUESTION_BY_ID,
    lessonQuestionIdsMap,
    fromDatabase: false,
  };
}

/**
 * Loads verified active question bank + lesson concept links from Supabase DB when available,
 * falling back cleanly to the typed static bank if migrations 004–007 have not been applied yet.
 */
export async function fetchQuestionBank(forceRefresh = false): Promise<QuestionBankSnapshot> {
  if (!isSupabaseConfigured || !supabase) {
    return buildStaticSnapshot();
  }

  if (cachedBankPromise && !forceRefresh) {
    return cachedBankPromise;
  }

  cachedBankPromise = (async (): Promise<QuestionBankSnapshot> => {
    try {
      const [qRes, linkRes] = await Promise.all([
        supabase
          .from('question_bank')
          .select('*')
          .eq('is_active', true)
          .eq('verification_status', 'verified')
          .order('source_type', { ascending: true })
          .order('exam_number', { ascending: true, nullsFirst: true })
          .order('question_number', { ascending: true, nullsFirst: true })
          .order('id', { ascending: true })
          .range(0, 2999),
        supabase
          .from('question_concept_links')
          .select('question_id, concept_id, lesson_id')
          .eq('verification_status', 'verified')
          .range(0, 4999),
      ]);

      if (qRes.error || linkRes.error || !qRes.data || qRes.data.length === 0) {
        return buildStaticSnapshot();
      }

      const conceptMap = new Map<string, string[]>();
      const lessonQuestionIdsMap: Record<string, string[]> = {};

      for (const link of (linkRes.data ?? []) as DbLinkRow[]) {
        const list = conceptMap.get(link.question_id) ?? [];
        if (!list.includes(link.concept_id)) list.push(link.concept_id);
        conceptMap.set(link.question_id, list);

        if (!lessonQuestionIdsMap[link.lesson_id]) {
          lessonQuestionIdsMap[link.lesson_id] = [];
        }
        if (!lessonQuestionIdsMap[link.lesson_id].includes(link.question_id)) {
          lessonQuestionIdsMap[link.lesson_id].push(link.question_id);
        }
      }

      const questions = (qRes.data as DbQuestionRow[]).map((row) =>
        mapDbRowToQuestion(row, conceptMap.get(row.id) ?? [])
      );
      const questionById = Object.fromEntries(questions.map((q) => [q.id, q]));

      return {
        questions,
        questionById,
        lessonQuestionIdsMap,
        fromDatabase: true,
      };
    } catch {
      return buildStaticSnapshot();
    }
  })();

  return cachedBankPromise;
}

export async function fetchQuestionsForLesson(lesson: Lesson): Promise<{
  questions: GrammarQuestion[];
  fromDatabase: boolean;
}> {
  const snapshot = await fetchQuestionBank();
  if (!snapshot.fromDatabase) {
    return { questions: getStaticQuestionsForLesson(lesson), fromDatabase: false };
  }

  // Keep original lesson order first, then append mapped questions linked via DB (without duplicates)
  const orderedIds: string[] = [];
  const seen = new Set<string>();

  for (const id of lesson.questionIds) {
    if (!seen.has(id) && snapshot.questionById[id]) {
      seen.add(id);
      orderedIds.push(id);
    }
  }
  for (const id of snapshot.lessonQuestionIdsMap[lesson.id] ?? []) {
    if (!seen.has(id) && snapshot.questionById[id]) {
      seen.add(id);
      orderedIds.push(id);
    }
  }

  return {
    questions: orderedIds.map((id) => snapshot.questionById[id]),
    fromDatabase: true,
  };
}

/**
 * Security-critical PK loader:
 * Uses `pk_get_public_questions` RPC so answers and explanations are NEVER fetched during active PK matches.
 */
export async function fetchPkPublicQuestionsByIds(
  questionIds: string[]
): Promise<Record<string, PublicPkQuestion>> {
  const fallback: Record<string, PublicPkQuestion> = {};
  for (const id of questionIds) {
    const localQ = QUESTION_BY_ID[id];
    if (localQ) fallback[id] = toPublicPkQuestion(localQ);
  }

  if (!isSupabaseConfigured || !supabase || questionIds.length === 0) {
    return fallback;
  }

  try {
    const { data, error } = await supabase.rpc('pk_get_public_questions', {
      p_question_ids: questionIds,
    });
    if (error || !Array.isArray(data) || data.length === 0) {
      return fallback;
    }

    const result: Record<string, PublicPkQuestion> = { ...fallback };
    for (const item of data as PublicPkQuestion[]) {
      if (item?.id) {
        result[item.id] = item;
      }
    }
    return result;
  } catch {
    return fallback;
  }
}

/**
 * Post-match PK review loader: fetches full question + explanations ONLY after match reaches 'finished'.
 */
export async function fetchPkMatchReviewQuestions(
  matchId: string,
  questionIds: string[]
): Promise<Record<string, GrammarQuestion>> {
  const fallback: Record<string, GrammarQuestion> = {};
  for (const id of questionIds) {
    if (QUESTION_BY_ID[id]) fallback[id] = QUESTION_BY_ID[id];
  }

  if (!isSupabaseConfigured || !supabase) {
    return fallback;
  }

  try {
    const { data, error } = await supabase.rpc('pk_get_match_question_details', {
      p_match_id: matchId,
    });
    if (error || !Array.isArray(data) || data.length === 0) {
      return fallback;
    }

    const result: Record<string, GrammarQuestion> = { ...fallback };
    for (const q of data as GrammarQuestion[]) {
      if (q?.id) result[q.id] = q;
    }
    return result;
  } catch {
    return fallback;
  }
}
