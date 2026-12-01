import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  MinusCircle,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { QUESTION_BY_ID } from '../../data';
import { fetchPkMatchReviewQuestions } from '../../services/questionBankService';
import type { GrammarQuestion } from '../../types/grammar';
import type {
  PkMatch,
  PkMatchAnswer,
  PkMatchPlayer,
  PkMatchQuestion,
  PkSubmittedAnswer,
} from '../../types/pk';
import { ExplanationPanel } from '../practice/ExplanationPanel';
import { PkAvatar } from './PkAvatar';

interface PkResultViewProps {
  match: PkMatch;
  players: PkMatchPlayer[];
  matchQuestions: PkMatchQuestion[];
  answers: PkMatchAnswer[];
  myPlayerId: string;
  onPlayAgain: () => void;
}

function formatSubmittedAnswer(
  qId: string,
  submitted: PkSubmittedAnswer | null | undefined,
  questionMap: Record<string, GrammarQuestion>
): string {
  if (!submitted) return 'Không trả lời';
  const q = questionMap[qId] ?? QUESTION_BY_ID[qId];
  if (!q) return '—';

  if ('selectedChoiceId' in submitted && q.type === 'multiple-choice') {
    const c = q.choices.find((item) => item.id === submitted.selectedChoiceId);
    return c ? `${c.id}. ${c.text}` : submitted.selectedChoiceId;
  }
  if ('slotOrder' in submitted && q.type === 'sentence-ordering') {
    return submitted.slotOrder
      .map((cid, idx) => (idx === q.starIndex ? `★${cid}` : cid))
      .join(' → ');
  }
  return '—';
}

export function PkResultView({
  match,
  players,
  matchQuestions,
  answers,
  myPlayerId,
  onPlayAgain,
}: PkResultViewProps) {
  const [filter, setFilter] = useState<'all' | 'wrong' | 'lost_point'>('all');
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [reviewQuestions, setReviewQuestions] = useState<Record<string, GrammarQuestion>>({});

  useEffect(() => {
    const ids = matchQuestions.map((mq) => mq.question_id);
    if (ids.length === 0) return;
    let active = true;
    void fetchPkMatchReviewQuestions(match.id, ids).then((map) => {
      if (active) setReviewQuestions(map);
    });
    return () => {
      active = false;
    };
  }, [match.id, matchQuestions]);

  const me = players.find((p) => p.player_id === myPlayerId);
  const opponent = players.find((p) => p.player_id !== myPlayerId);

  const isDraw = match.winner_id === null;
  const isWin = match.winner_id === myPlayerId;

  const myAccuracy =
    me && me.answered_count > 0
      ? Math.round((me.correct_count / match.question_count) * 100)
      : 0;
  const oppAccuracy =
    opponent && opponent.answered_count > 0
      ? Math.round((opponent.correct_count / match.question_count) * 100)
      : 0;

  const myAvgSec =
    me && me.answered_count > 0
      ? (me.total_response_ms / me.answered_count / 1000).toFixed(1)
      : '—';
  const oppAvgSec =
    opponent && opponent.answered_count > 0
      ? (opponent.total_response_ms / opponent.answered_count / 1000).toFixed(1)
      : '—';

  const durationSec =
    match.started_at && match.finished_at
      ? Math.max(
          0,
          Math.round(
            (new Date(match.finished_at).getTime() - new Date(match.started_at).getTime()) /
              1000
          )
        )
      : null;

  const formatDuration = (sec: number | null) => {
    if (sec === null) return '—';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}p ${String(s).padStart(2, '0')}s`;
  };

  const rows = matchQuestions.map((mq) => {
    const q = reviewQuestions[mq.question_id] ?? QUESTION_BY_ID[mq.question_id];
    const myAns = answers.find(
      (a) => a.question_index === mq.question_index && a.player_id === myPlayerId
    );
    const oppAns = answers.find(
      (a) => a.question_index === mq.question_index && a.player_id !== myPlayerId
    );
    return { mq, q, myAns, oppAns };
  });

  const filteredRows = rows.filter(({ myAns, oppAns }) => {
    if (filter === 'wrong') return !myAns?.is_correct;
    if (filter === 'lost_point') return !myAns?.is_correct && Boolean(oppAns?.is_correct);
    return true;
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Winner Banner */}
      <section
        className={`rounded-3xl border p-6 shadow-sm sm:p-8 ${
          isDraw
            ? 'border-stone-300 bg-stone-900 text-white'
            : isWin
              ? 'border-emerald-300 bg-gradient-to-br from-emerald-900 via-teal-900 to-stone-900 text-white'
              : 'border-rose-300 bg-gradient-to-br from-rose-950 via-stone-900 to-slate-900 text-white'
        }`}
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs">
            <Trophy
              className={`h-7 w-7 ${
                isDraw ? 'text-stone-200' : isWin ? 'text-amber-300' : 'text-rose-300'
              }`}
            />
          </div>

          <span className="mt-3 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest">
            {match.finish_reason === 'forfeit'
              ? isWin
                ? 'Thắng do đối thủ thoát / mất kết nối'
                : 'Thua do thoát trận / mất kết nối'
              : `Hoàn thành ${match.question_count} câu hỏi`}
          </span>

          <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-4xl">
            {isDraw ? 'TRẬN ĐẤU HÒA!' : isWin ? 'BẠN ĐÃ CHIẾN THẮNG!' : 'CHƯA THẮNG LẦN NÀY'}
          </h1>

          <p className="mt-1.5 text-sm text-white/80">
            Thời gian trận đấu: {formatDuration(durationSec)}
          </p>

          {/* Scoreboard Comparison */}
          <div className="mt-7 grid w-full grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr]">
            {/* Me Card */}
            <div className="rounded-2xl bg-white/10 p-5 text-left backdrop-blur-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PkAvatar
                    name={me?.player?.display_name ?? 'Bạn'}
                    color={me?.player?.avatar_color}
                  />
                  <div>
                    <p className="text-xs font-semibold text-white/70">Bạn</p>
                    <p className="text-base font-bold">{me?.player?.display_name ?? 'Bạn'}</p>
                  </div>
                </div>
                <p className="text-3xl font-black">{me?.score ?? 0}</p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/15 pt-3 text-center text-xs">
                <div>
                  <p className="text-white/65">Đúng / Sai</p>
                  <p className="mt-0.5 font-bold">
                    {me?.correct_count ?? 0} / {me?.wrong_count ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-white/65">Bỏ trống</p>
                  <p className="mt-0.5 font-bold">{me?.timeout_count ?? 0}</p>
                </div>
                <div>
                  <p className="text-white/65">Chính xác</p>
                  <p className="mt-0.5 font-bold">{myAccuracy}%</p>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-white/75">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> TB: {myAvgSec}s/câu
                </span>
                <span className="inline-flex items-center gap-1">
                  <Flame className="h-3 w-3 text-amber-300" /> Chuỗi đúng: {me?.best_streak ?? 0}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center text-lg font-black text-white/60">
              VS
            </div>

            {/* Opponent Card */}
            <div className="rounded-2xl bg-white/10 p-5 text-left backdrop-blur-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PkAvatar
                    name={opponent?.player?.display_name ?? 'Đối thủ'}
                    color={opponent?.player?.avatar_color ?? '#0284c7'}
                  />
                  <div>
                    <p className="text-xs font-semibold text-white/70">Đối thủ</p>
                    <p className="text-base font-bold">
                      {opponent?.player?.display_name ?? 'Đối thủ'}
                    </p>
                  </div>
                </div>
                <p className="text-3xl font-black">{opponent?.score ?? 0}</p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/15 pt-3 text-center text-xs">
                <div>
                  <p className="text-white/65">Đúng / Sai</p>
                  <p className="mt-0.5 font-bold">
                    {opponent?.correct_count ?? 0} / {opponent?.wrong_count ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-white/65">Bỏ trống</p>
                  <p className="mt-0.5 font-bold">{opponent?.timeout_count ?? 0}</p>
                </div>
                <div>
                  <p className="text-white/65">Chính xác</p>
                  <p className="mt-0.5 font-bold">{oppAccuracy}%</p>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-white/75">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> TB: {oppAvgSec}s/câu
                </span>
                <span className="inline-flex items-center gap-1">
                  <Flame className="h-3 w-3 text-amber-300" /> Chuỗi đúng:{' '}
                  {opponent?.best_streak ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-stone-900 shadow-xs hover:bg-stone-100 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Đấu lại</span>
            </button>

            <Link
              to="/pk"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Về trang PK</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 50-Question Review Table */}
      <section className="mt-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              Bảng tổng hợp {matchQuestions.length} câu hỏi & Giải thích chi tiết
            </h2>
            <p className="text-xs text-stone-500">
              Nhấn vào từng câu để xem đầy đủ giải thích ngữ pháp, dịch nghĩa và mẹo JLPT N3.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Tất cả (${rows.length})` },
                { id: 'wrong', label: `Câu mình sai / bỏ (${rows.filter((r) => !r.myAns?.is_correct).length})` },
                { id: 'lost_point', label: 'Câu đối thủ hơn điểm' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  filter === tab.id
                    ? 'bg-stone-900 text-white'
                    : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredRows.map(({ mq, q, myAns, oppAns }) => {
            if (!q) return null;
            const isExpanded = expandedIndex === mq.question_index;
            const myRight = Boolean(myAns?.is_correct);
            const myTimeout = Boolean(myAns?.is_timeout) || !myAns;

            return (
              <div
                key={mq.question_index}
                className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIndex((prev) =>
                      prev === mq.question_index ? null : mq.question_index
                    )
                  }
                  className="flex w-full items-start justify-between gap-4 p-4 text-left transition-colors hover:bg-stone-50/70 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-700">
                        Câu {mq.question_index + 1}
                      </span>

                      {myRight ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đúng (+1)
                        </span>
                      ) : myTimeout ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600">
                          <MinusCircle className="h-3.5 w-3.5" />
                          Không trả lời (0)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
                          <XCircle className="h-3.5 w-3.5" />
                          Sai (0)
                        </span>
                      )}

                      <span className="text-xs text-stone-400">
                        Đối thủ:{' '}
                        <strong
                          className={
                            oppAns?.is_correct ? 'text-emerald-600' : 'text-stone-500'
                          }
                        >
                          {oppAns?.is_correct ? 'Đúng (+1)' : 'Sai / Hết giờ'}
                        </strong>
                      </span>
                    </div>

                    <p className="font-jp truncate text-sm font-medium text-stone-900 sm:text-base">
                      {q.explanation.fullSentenceJp}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
                      <span>
                        Bạn chọn:{' '}
                        <strong className="font-jp text-stone-900">
                          {formatSubmittedAnswer(q.id, myAns?.submitted_answer, reviewQuestions)}
                        </strong>
                      </span>
                      <span>
                        Đáp án đúng:{' '}
                        <strong className="font-jp text-emerald-700">
                          {q.explanation.correctAnswerSummary}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {isExpanded ? (
                    <ChevronUp className="mt-1 h-5 w-5 shrink-0 text-stone-400" />
                  ) : (
                    <ChevronDown className="mt-1 h-5 w-5 shrink-0 text-stone-400" />
                  )}
                </button>

                {isExpanded && (
                  <div className="border-t border-stone-100 bg-stone-50/50 px-4 pb-5 pt-1">
                    <ExplanationPanel
                      question={q}
                      isCorrect={myRight}
                      onOpenTheory={() => {}}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
