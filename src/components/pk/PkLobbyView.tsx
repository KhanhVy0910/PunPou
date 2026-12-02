import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  Loader2,
  Settings,
  SlidersHorizontal,
  Swords,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { PK_QUESTION_COUNT_OPTIONS } from '../../lib/pkQuestionSampler';
import { formatPkError } from '../../services/pkService';
import type { PkMatch, PkMatchPlayer } from '../../types/pk';
import { PkAvatar } from './PkAvatar';

interface PkLobbyViewProps {
  match: PkMatch;
  players: PkMatchPlayer[];
  myPlayerId: string;
  onlinePlayerIds: Set<string>;
  serverClockOffsetMs: number;
  onToggleReady: (ready: boolean) => Promise<void>;
  onLeaveLobby: () => Promise<void>;
  onCountdownFinished: () => Promise<void>;
  onChangeQuestionCount?: (questionCount: number) => Promise<void>;
}

export function PkLobbyView({
  match,
  players,
  myPlayerId,
  onlinePlayerIds,
  serverClockOffsetMs,
  onToggleReady,
  onLeaveLobby,
  onCountdownFinished,
  onChangeQuestionCount,
}: PkLobbyViewProps) {
  const { openSettings } = useTheme();
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [busyReady, setBusyReady] = useState(false);
  const [busyQuestionCount, setBusyQuestionCount] = useState<number | null>(null);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [countdownNum, setCountdownNum] = useState<number | null>(null);

  const isHost = myPlayerId === match.host_id;

  const me = players.find((p) => p.player_id === myPlayerId);
  const opponent = players.find((p) => p.player_id !== myPlayerId);
  const p1 = players.find((p) => p.seat === 1);
  const p2 = players.find((p) => p.seat === 2);

  const inviteUrl =
    match.room_code && typeof window !== 'undefined'
      ? `${window.location.origin}/pk/join/${match.room_code}`
      : '';

  // Server-synchronized 3 - 2 - 1 countdown
  useEffect(() => {
    if (match.status !== 'countdown' || !match.countdown_ends_at) {
      setCountdownNum(null);
      return;
    }

    const endMs = new Date(match.countdown_ends_at).getTime();
    let triggeredBegin = false;

    const tick = () => {
      const serverNow = Date.now() + serverClockOffsetMs;
      const remainMs = endMs - serverNow;
      if (remainMs <= 0) {
        setCountdownNum(0);
        if (!triggeredBegin) {
          triggeredBegin = true;
          void onCountdownFinished();
        }
        return;
      }
      setCountdownNum(Math.min(3, Math.ceil(remainMs / 1000)));
    };

    tick();
    const timer = window.setInterval(tick, 100);
    return () => window.clearInterval(timer);
  }, [match.status, match.countdown_ends_at, serverClockOffsetMs, onCountdownFinished]);

  const handleCopyCode = async () => {
    if (!match.room_code) return;
    await navigator.clipboard.writeText(match.room_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyLink = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleReadyClick = async () => {
    if (!me || busyReady || match.status !== 'lobby') return;
    setBusyReady(true);
    try {
      await onToggleReady(!me.is_ready);
    } finally {
      setBusyReady(false);
    }
  };

  const renderPlayerCard = (mp: PkMatchPlayer | undefined, seatNum: 1 | 2) => {
    if (!mp) {
      return (
        <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-stone-300 bg-white/70 p-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-100 text-stone-400">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
          <p className="mt-4 text-base font-bold text-stone-700">Đang chờ người chơi {seatNum}...</p>
          <p className="mt-1 text-xs text-stone-500">
            Chia sẻ mã phòng hoặc link mời để bạn bè tham gia.
          </p>
        </div>
      );
    }

    const isMe = mp.player_id === myPlayerId;
    const isOnline = isMe || onlinePlayerIds.has(mp.player_id);
    const pName = mp.player?.display_name ?? `Người chơi ${seatNum}`;
    const pColor = mp.player?.avatar_color ?? '#4f46e5';

    return (
      <div
        className={`rounded-3xl border bg-white p-6 shadow-xs transition-all ${
          mp.is_ready
            ? 'border-emerald-400 ring-2 ring-emerald-500/15'
            : 'border-stone-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600">
            Người chơi {seatNum} {isMe ? '(Bạn)' : ''}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {isOnline ? 'Trực tuyến' : 'Đang kết nối lại'}
          </span>
        </div>

        <div className="mt-5 flex flex-col items-center text-center">
          <PkAvatar name={pName} color={pColor} size="lg" online={isOnline} showStatusDot />
          <h3 className="mt-3 text-lg font-bold text-stone-900">{pName}</h3>
          {mp.player && (
            <p className="mt-0.5 text-xs text-stone-500">
              {mp.player.wins} Thắng · {mp.player.losses} Thua · {mp.player.draws} Hòa
            </p>
          )}

          <div
            className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
              mp.is_ready
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {mp.is_ready ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Đã sẵn sàng</span>
              </>
            ) : (
              <>
                <Clock className="h-4 w-4 text-stone-400" />
                <span>Chưa sẵn sàng</span>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onLeaveLobby}
          disabled={match.status === 'countdown'}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Rời phòng</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700">
            <Swords className="h-4 w-4" />
            <span>
              {match.mode === 'private' ? 'Phòng thi đấu riêng' : 'Trận đấu nhanh (Quick Match)'} ·{' '}
              {match.question_count} câu
            </span>
          </span>
          <button
            type="button"
            onClick={openSettings}
            aria-label="Mở cài đặt (Settings)"
            title="Cài đặt giao diện"
            className="inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white p-2 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Private Room Invite Code Panel */}
      {match.mode === 'private' && match.room_code && (
        <div className="mb-6 rounded-3xl border border-indigo-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                Mã phòng thi đấu
              </p>
              <div className="mt-1 flex items-center gap-3">
                <span className="text-2xl font-extrabold tracking-[0.22em] text-indigo-700 sm:text-3xl">
                  {match.room_code}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedCode ? 'Đã sao chép' : 'Sao chép mã'}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer sm:text-sm"
            >
              {copiedLink ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Link2 className="h-4 w-4" />
              )}
              <span>{copiedLink ? 'Đã copy link mời!' : 'Sao chép link mời tham gia'}</span>
            </button>
          </div>

          {/* Question Count Setting (Host configurable in private lobby) */}
          <div className="mt-4 flex flex-col justify-between gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs text-stone-600 sm:text-sm">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                Số câu hỏi trận đấu:{' '}
                <strong className="text-stone-900">{match.question_count} câu</strong>
              </span>
              {!isHost && (
                <span className="text-xs text-stone-400">(Do chủ phòng chọn)</span>
              )}
            </div>

            {isHost && match.status === 'lobby' && onChangeQuestionCount && (
              <div className="flex flex-wrap items-center gap-1.5">
                {PK_QUESTION_COUNT_OPTIONS.map((count) => {
                  const isActive = match.question_count === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      disabled={busyQuestionCount !== null}
                      onClick={async () => {
                        if (isActive) return;
                        setLobbyError(null);
                        setBusyQuestionCount(count);
                        try {
                          await onChangeQuestionCount(count);
                        } catch (err) {
                          setLobbyError(formatPkError(err));
                        } finally {
                          setBusyQuestionCount(null);
                        }
                      }}
                      className={`min-w-[38px] rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {busyQuestionCount === count ? '...' : count}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {lobbyError && (
            <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {lobbyError}
            </p>
          )}
        </div>
      )}

      {/* Countdown Banner */}
      {match.status === 'countdown' && countdownNum !== null && (
        <div className="mb-6 rounded-3xl border-2 border-indigo-500 bg-indigo-950 p-6 text-center text-white shadow-md">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-200">
            Cả hai đã sẵn sàng · Đang tạo {match.question_count} câu hỏi đồng bộ
          </p>
          <p className="mt-2 text-5xl font-black tracking-tight text-amber-400">
            {countdownNum > 0 ? countdownNum : 'BẮT ĐẦU!'}
          </p>
        </div>
      )}

      {/* VS Symmetric Lobby Cards */}
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-[1fr_auto_1fr]">
        {renderPlayerCard(p1, 1)}

        <div className="flex items-center justify-center py-1">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-900 text-sm font-black text-white shadow-sm">
            VS
          </div>
        </div>

        {renderPlayerCard(p2, 2)}
      </div>

      {/* Ready Action Footer */}
      {match.status === 'lobby' && (
        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          <button
            type="button"
            disabled={!me || busyReady}
            onClick={handleReadyClick}
            className={`inline-flex min-w-[220px] items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-base font-bold shadow-sm transition-all cursor-pointer ${
              me?.is_ready
                ? 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-100'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {busyReady ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
            <span>{me?.is_ready ? 'Hủy sẵn sàng' : 'Sẵn sàng thi đấu'}</span>
          </button>

          <p className="text-xs text-stone-500">
            {!opponent
              ? 'Đang chờ người chơi thứ 2 vào phòng...'
              : me?.is_ready && !opponent.is_ready
                ? `Bạn đã sẵn sàng! Đang chờ ${opponent.player?.display_name ?? 'đối thủ'} nhấn Sẵn sàng...`
                : 'Cả hai người chơi cần nhấn «Sẵn sàng thi đấu» để bắt đầu đếm ngược.'}
          </p>
        </div>
      )}
    </div>
  );
}
