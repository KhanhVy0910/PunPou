import type { QuestionChoice, QuestionType } from './grammar';

export type PkMatchMode = 'quick' | 'private';

export type PkMatchStatus = 'lobby' | 'countdown' | 'active' | 'finished' | 'cancelled';

export type PkQuestionPhase = 'answering' | 'revealed';

export type PkFinishReason = 'completed' | 'forfeit' | 'cancelled' | null;

export type PkSubmittedAnswer =
  | { selectedChoiceId: string }
  | { slotOrder: [string, string, string, string] };

export interface PkPlayer {
  id: string;
  display_name: string;
  avatar_color: string;
  wins: number;
  losses: number;
  draws: number;
  matches_played: number;
  created_at: string;
  updated_at: string;
}

export interface PkMatch {
  id: string;
  mode: PkMatchMode;
  room_code: string | null;
  host_id: string;
  status: PkMatchStatus;
  question_count: number;
  question_time_limit_sec: number;
  current_question_index: number;
  question_phase: PkQuestionPhase;
  countdown_ends_at: string | null;
  question_started_at: string | null;
  question_deadline_at: string | null;
  question_revealed_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  finish_reason: PkFinishReason;
  winner_id: string | null;
  created_at: string;
}

export interface PkMatchPlayer {
  match_id: string;
  player_id: string;
  seat: 1 | 2;
  is_ready: boolean;
  score: number;
  correct_count: number;
  wrong_count: number;
  timeout_count: number;
  current_streak: number;
  best_streak: number;
  total_response_ms: number;
  answered_count: number;
  last_seen_at: string;
  joined_at: string;
  player?: PkPlayer;
}

export interface PkMatchQuestion {
  match_id: string;
  question_index: number;
  question_id: string;
  question_type: QuestionType;
  revealed_answer: PkSubmittedAnswer | null;
}

export interface PkMatchAnswer {
  id: string;
  match_id: string;
  question_index: number;
  player_id: string;
  submitted_answer: PkSubmittedAnswer | null;
  is_correct: boolean;
  is_timeout: boolean;
  response_ms: number;
  answered_at: string;
}

export interface PkHistoryEntry {
  match_id: string;
  mode: PkMatchMode;
  finished_at: string | null;
  finish_reason: PkFinishReason;
  winner_id: string | null;
  my_score: number;
  my_correct: number;
  opponent_name: string | null;
  opponent_score: number | null;
}

/**
 * Sanitized question projection used during active PK answering so correct answers
 * and explanations are never passed into active question components before server reveal.
 */
export type PublicPkQuestion =
  | {
      id: string;
      type: 'multiple-choice';
      promptParts: {
        before: string;
        after: string;
        furiganaPrompt?: string;
      };
      choices: [QuestionChoice, QuestionChoice, QuestionChoice, QuestionChoice];
    }
  | {
      id: string;
      type: 'sentence-ordering';
      promptParts: {
        before: string;
        after: string;
        furiganaPrompt?: string;
      };
      starIndex: number;
      chunks: [QuestionChoice, QuestionChoice, QuestionChoice, QuestionChoice];
    };
