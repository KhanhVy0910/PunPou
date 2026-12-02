import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flag,
  Flame,
  Loader2,
  Send,
  Settings,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { QUESTION_BY_ID } from '../../data';
import { toPublicPkQuestion } from '../../lib/pkQuestionSampler';
import { formatPkError } from '../../services/pkService';
import { fetchPkPublicQuestionsByIds } from '../../services/questionBankService';
import type { PublicPkQuestion } from '../../types/pk';
import type {
  PkMatch,
  PkMatchAnswer,
  PkMatchPlayer,
  PkMatchQuestion,
  PkSubmittedAnswer,
} from '../../types/pk';
import { MultipleChoiceQuestionCard } from '../practice/MultipleChoiceQuestionCard';
import { SentenceOrderingQuestionCard } from '../practice/SentenceOrderingQuestionCard';
import { PkAvatar } from './PkAvatar';

interface PkBattleArenaProps {
  match: PkMatch;
  players: PkMatchPlayer[];
  matchQuestions: PkMatchQuestion[];
  answers: PkMatchAnswer[];
  myPlayerId: string;
  onlinePlayerIds: Set<string>;
  opponentOfflineSec: number;
  serverClockOffsetMs: number;
  onSubmitAnswer: (questionIndex: number, answer: PkSubmittedAnswer) => Promise<void>;
  onAdvanceQuestion: (expectedIndex: number) => Promise<void>;
  onForfeitMatch: () => Promise<void>;
}

export function PkBattleArena({
  match,
  players,
  matchQuestions,
  answers,
  myPlayerId,
  onlinePlayerIds,
  opponentOfflineSec,
  serverClockOffsetMs,
  onSubmitAnswer,
  onAdvanceQuestion,
  onForfeitMatch,
}: PkBattleArenaProps) {
  const { openSettings } = useTheme();
  const me = players.find((p) => p.player_id === myPlayerId);
  const opponent = players.find((p) => p.player_id !== myPlayerId);

  const [publicQuestionMap, setPublicQuestionMap] = useState<Record<string, PublicPkQuestion>>({});

  useEffect(() => {
    const ids = matchQuestions.map((mq) => mq.question_id);
    if (ids.length === 0) return;
    let active = true;
    void fetchPkPublicQuestionsByIds(ids).then((map) => {
      if (active) setPublicQuestionMap(map);
    });
    return () => {
      active = false;
    };
  }, [matchQuestions]);

  const currentIndex = match.current_question_index;
  const currentMq = matchQuestions.find((mq) => mq.question_index === currentIndex);
  const fallbackPublicQuestion = useMemo(() => {
    if (!currentMq) return undefined;
    const raw = QUESTION_BY_ID[currentMq.question_id];
    return raw ? toPublicPkQuestion(raw) : undefined;
  }, [currentMq]);
  const publicQuestion = currentMq
    ? (publicQuestionMap[currentMq.question_id] ?? fallbackPublicQuestion)
    : undefined;

  const myAnswerRow = answers.find(
    (a) => a.question_index === currentIndex && a.player_id === myPlayerId
  );
  const opponentAnswerRow = answers.find(
    (a) => a.question_index === currentIndex && a.player_id !== myPlayerId
  );
  const hasOpponentAnswered =
    Boolean(opponentAnswerRow) || (opponent?.answered_count ?? 0) > currentIndex;

  // Draft answer state for the current question
  const [draftChoiceId, setDraftChoiceId] = useState<string | null>(null);
  const [draftOrder, setDraftOrder] = useState<
    [string | null, string | null, string | null, string | null]
  >([null, null, null, null]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmSurrender, setConfirmSurrender] = useState(false);

  // Server-synchronized countdown timer
  const [remainingSec, setRemainingSec] = useState<number>(match.question_time_limit_sec);
  const advanceCalledRef = useRef<string | null>(null);

  // Reset local draft when question index changes (or restore if reconnected after submitting)
  useEffect(() => {
    setSubmitError(null);
    setSubmitting(false);

    if (myAnswerRow?.submitted_answer) {
      if ('selectedChoiceId' in myAnswerRow.submitted_answer) {
        setDraftChoiceId(myAnswerRow.submitted_answer.selectedChoiceId);
      } else if ('slotOrder' in myAnswerRow.submitted_answer) {
        setDraftOrder([...myAnswerRow.submitted_answer.slotOrder]);
      }
    } else {
      setDraftChoiceId(null);
      setDraftOrder([null, null, null, null]);
    }
  }, [currentIndex, myAnswerRow]);

  // Synchronized timer loop for both 'answering' deadline and 'revealed' auto-advance
  useEffect(() => {
    if (match.status !== 'active') return;

    const phaseKey = `${currentIndex}:${match.question_phase}`;

    const tick = () => {
      const serverNow = Date.now() + serverClockOffsetMs;

      if (match.question_phase === 'answering' && match.question_deadline_at) {
        const deadlineMs = new Date(match.question_deadline_at).getTime();
        const diffMs = deadlineMs - serverNow;
        setRemainingSec(Math.max(0, Math.ceil(diffMs / 1000)));

        if (diffMs <= 0 && advanceCalledRef.current !== phaseKey) {
          advanceCalledRef.current = phaseKey;
          void onAdvanceQuestion(currentIndex);
        }
      } else if (match.question_phase === 'revealed' && match.question_revealed_at) {
        setRemainingSec(0);
        const revealElapsed = serverNow - new Date(match.question_revealed_at).getTime();
        if (revealElapsed >= 2250 && advanceCalledRef.current !== phaseKey) {
          advanceCalledRef.current = phaseKey;
          void onAdvanceQuestion(currentIndex);
        }
      }
    };

    tick();
    const timer = window.setInterval(tick, 150);
    return () => window.clearInterval(timer);
  }, [
    match.status,
    match.question_phase,
    match.question_deadline_at,
    match.question_revealed_at,
    currentIndex,
    serverClockOffsetMs,
    onAdvanceQuestion,
  ]);

  if (!publicQuestion || !currentMq) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-2 text-sm font-semibold text-stone-600">Đang đồng bộ câu hỏi...</p>
        </div>
      </div>
    );
  }

  const isRevealed = match.question_phase === 'revealed';
  const isLocked = Boolean(myAnswerRow) || isRevealed || remainingSec <= 0;

  const canSubmit =
    !isLocked &&
    !submitting &&
    (publicQuestion.type === 'multiple-choice'
      ? draftChoiceId !== null
      : draftOrder.every((s) => s !== null));

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload: PkSubmittedAnswer =
        publicQuestion.type === 'multiple-choice'
          ? { selectedChoiceId: draftChoiceId! }
          : { slotOrder: draftOrder as [string, string, string, string] };

      await onSubmitAnswer(currentIndex, payload);
    } catch (err) {
      setSubmitError(formatPkError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const revealedCorrectChoiceId =
    isRevealed && currentMq.revealed_answer && 'selectedChoiceId' in currentMq.revealed_answer
      ? currentMq.revealed_answer.selectedChoiceId
      : null;

  const revealedCorrectOrder =
    isRevealed && currentMq.revealed_answer && 'slotOrder' in currentMq.revealed_answer
      ? currentMq.revealed_answer.slotOrder
      : null;

  const isOpponentOnline =
    opponent ? onlinePlayerIds.has(opponent.player_id) && opponentOfflineSec < 12 : false;

  const timerPct = Math.round((remainingSec / match.question_time_limit_sec) * 100);
  const progressPct = Math.round(((currentIndex + (isRevealed ? 1 : 0)) / match.question_count) * 100);

  return (
    <div className="min-h-screen bg-stone-50 pb-12">
      {/* Top Scoreboard Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            {/* Player Me */}
            <div className="flex min-w-0 items-center gap-2.5">
              <PkAvatar
                name={me?.player?.display_name ?? 'Bạn'}
                color={me?.player?.avatar_color}
                size="sm"
                online
                showStatusDot
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-bold text-stone-900 sm:text-sm">
                    {me?.player?.display_name ?? 'Bạn'}
                  </span>
                  {(me?.current_streak ?? 0) >= 2 && (
                    <span className="hidden items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 sm:inline-flex">
                      <Flame className="h-3 w-3 text-amber-600" />
                      {me?.current_streak}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-extrabold text-indigo-700">{me?.score ?? 0} điểm</span>
                  <span className="hidden text-stone-400 sm:inline">
                    · {myAnswerRow ? 'Đã gửi' : 'Đang làm'}
                  </span>
                </div>
              </div>
            </div>

            {/* Center Timer & Question Index */}
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Câu {currentIndex + 1}/{match.question_count}
              </span>
              <div
                className={`mt-0.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-black tabular-nums ${
                  isRevealed
                    ? 'bg-stone-100 text-stone-600'
                    : remainingSec <= 4
                      ? 'bg-rose-100 text-rose-700 animate-pulse'
                      : remainingSec <= 8
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-indigo-50 text-indigo-700'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{isRevealed ? 'Đáp án' : `${remainingSec}s`}</span>
              </div>
            </div>

            {/* Opponent */}
            <div className="flex min-w-0 items-center justify-end gap-2.5 text-right">
              <div className="min-w-0">
                <div className="flex items-center justify-end gap-1.5">
                  {(opponent?.current_streak ?? 0) >= 2 && (
                    <span className="hidden items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 sm:inline-flex">
                      <Flame className="h-3 w-3 text-amber-600" />
                      {opponent?.current_streak}
                    </span>
                  )}
                  <span className="truncate text-xs font-bold text-stone-900 sm:text-sm">
                    {opponent?.player?.display_name ?? 'Đối thủ'}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2 text-xs">
                  {!isOpponentOnline ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                      <WifiOff className="h-3 w-3" />
                      <span>Mất kết nối ({Math.round(opponentOfflineSec)}s)</span>
                    </span>
                  ) : (
                    <span
                      className={`hidden font-medium sm:inline ${
                        hasOpponentAnswered ? 'text-emerald-600' : 'text-stone-400'
                      }`}
                    >
                      {hasOpponentAnswered ? 'Đã trả lời' : 'Đang trả lời...'}
                    </span>
                  )}
                  <span className="font-extrabold text-stone-800">{opponent?.score ?? 0} điểm</span>
                </div>
              </div>
              <PkAvatar
                name={opponent?.player?.display_name ?? 'Đ'}
                color={opponent?.player?.avatar_color ?? '#0284c7'}
                size="sm"
                online={isOpponentOnline}
                showStatusDot
              />
            </div>
          </div>

          {/* Dual Progress Bar: Match Progress & Time Remaining */}
          <div className="mt-2.5 grid grid-cols-1 gap-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {!isRevealed && (
              <div className="h-1 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className={`h-full transition-all duration-200 ${
                    remainingSec <= 4
                      ? 'bg-rose-500'
                      : remainingSec <= 8
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${timerPct}%` }}
                />
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Arena Question Container */}
      <main className="mx-auto mt-6 max-w-3xl px-4 sm:px-6">
        {/* Opponent disconnect grace warning */}
        {!isOpponentOnline && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 sm:text-sm">
            <span>
              Đối thủ đang tạm mất kết nối. Hệ thống chờ tối đa 45 giây để đối thủ kết nối lại
              trước khi xử thắng kỹ thuật.
            </span>
          </div>
        )}

        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs sm:p-7">
          {publicQuestion.type === 'multiple-choice' ? (
            <MultipleChoiceQuestionCard
              question={publicQuestion}
              selectedChoiceId={draftChoiceId}
              isChecked={isLocked}
              revealedCorrectChoiceId={revealedCorrectChoiceId}
              onSelectChoice={(choiceId) => {
                if (!isLocked) setDraftChoiceId(choiceId);
              }}
            />
          ) : (
            <SentenceOrderingQuestionCard
              question={publicQuestion}
              slotOrder={draftOrder}
              isChecked={isLocked}
              revealedCorrectOrder={revealedCorrectOrder}
              onChangeOrder={(next) => {
                if (!isLocked) setDraftOrder(next);
              }}
            />
          )}

          {submitError && (
            <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
              {submitError}
            </p>
          )}

          {/* Bottom Control Row */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openSettings}
                aria-label="Mở cài đặt (Settings)"
                title="Cài đặt giao diện"
                className="inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white p-2 text-stone-500 hover:bg-stone-50 hover:text-stone-900 cursor-pointer"
              >
                <Settings className="h-4 w-4" />
              </button>

              {!confirmSurrender ? (
                <button
                  type="button"
                  onClick={() => setConfirmSurrender(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-500 hover:bg-stone-50 hover:text-rose-600 cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Thoát / Đầu hàng</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-rose-700">Xác nhận nhận thua?</span>
                  <button
                    type="button"
                    onClick={onForfeitMatch}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Đầu hàng
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSurrender(false)}
                    className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              )}
            </div>

            {!myAnswerRow && !isRevealed ? (
              <button
                type="button"
                disabled={!canSubmit}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>Gửi đáp án</span>
              </button>
            ) : !isRevealed ? (
              <div className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 sm:text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đã khóa đáp án — đang chờ đối thủ...</span>
              </div>
            ) : (
              <div
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold sm:text-sm ${
                  myAnswerRow?.is_correct
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {myAnswerRow?.is_correct ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>+1 điểm! Đang chuyển câu tiếp theo...</span>
                  </>
                ) : myAnswerRow?.is_timeout ? (
                  <>
                    <XCircle className="h-4 w-4" />
                    <span>Hết giờ (+0 điểm)! Đang chuyển câu...</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" />
                    <span>Chưa đúng (+0 điểm)! Đang chuyển câu...</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
