import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Hash,
  History,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ALL_QUESTIONS } from '../data';
import {
  evaluateBankSufficiency,
  PK_QUESTION_COUNT_OPTIONS,
  type PkQuestionCount,
} from '../lib/pkQuestionSampler';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  AVATAR_COLORS,
  createPrivateRoom,
  ensurePkAuthSession,
  fetchActiveMatch,
  fetchMatchHistory,
  fetchMyProfile,
  formatPkError,
  heartbeatMatchmaking,
  joinMatchmaking,
  joinPrivateRoom,
  leaveMatchmaking,
  upsertPlayerProfile,
} from '../services/pkService';
import type { PkHistoryEntry, PkMatch, PkPlayer } from '../types/pk';
import { PkAvatar } from '../components/pk/PkAvatar';

export function PkHomePage() {
  const navigate = useNavigate();

  const bankCheck = useMemo(() => evaluateBankSufficiency(ALL_QUESTIONS), []);

  const [player, setPlayer] = useState<PkPlayer | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  const [activeMatch, setActiveMatch] = useState<PkMatch | null>(null);
  const [history, setHistory] = useState<PkHistoryEntry[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [selectedQuestionCount, setSelectedQuestionCount] = useState<PkQuestionCount>(50);
  const [isSearchingQueue, setIsSearchingQueue] = useState(false);
  const [searchSeconds, setSearchSeconds] = useState(0);
  const [busyAction, setBusyAction] = useState<'create' | 'join' | 'quick' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const queueChannelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);

  const loadLobbyContext = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoadingInit(false);
      return;
    }
    try {
      const uid = await ensurePkAuthSession();
      let prof = await fetchMyProfile();
      if (!prof) {
        prof = await upsertPlayerProfile(
          `Thí sinh ${uid.slice(0, 4).toUpperCase()}`,
          AVATAR_COLORS[0]
        );
      }
      setPlayer(prof);
      setDisplayName(prof.display_name);
      setAvatarColor(prof.avatar_color);

      const [activeRes, histRes] = await Promise.all([
        fetchActiveMatch(),
        fetchMatchHistory(10),
      ]);
      setActiveMatch(activeRes.match);
      setHistory(histRes);
    } catch (err) {
      setErrorMsg(formatPkError(err));
    } finally {
      setLoadingInit(false);
    }
  }, []);

  useEffect(() => {
    void loadLobbyContext();
  }, [loadLobbyContext]);

  // Matchmaking Realtime subscription + heartbeat while searching
  useEffect(() => {
    if (!isSearchingQueue || !supabase || !player) return;

    setSearchSeconds(0);
    const secTimer = window.setInterval(() => {
      setSearchSeconds((s) => s + 1);
    }, 1000);

    const hbTimer = window.setInterval(() => {
      void heartbeatMatchmaking();
    }, 8000);

    const channel = supabase
      .channel(`pk-queue-${player.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matchmaking_queue',
          filter: `player_id=eq.${player.id}`,
        },
        (payload) => {
          const row = payload.new as { status?: string; match_id?: string | null } | undefined;
          if (row?.status === 'matched' && row.match_id) {
            setIsSearchingQueue(false);
            navigate(`/pk/match/${row.match_id}`);
          }
        }
      )
      .subscribe();

    queueChannelRef.current = channel;

    // Fallback safety check every 4s in case Realtime missed initial transition
    const checkTimer = window.setInterval(async () => {
      try {
        const res = await fetchActiveMatch();
        if (res.match) {
          setIsSearchingQueue(false);
          navigate(`/pk/match/${res.match.id}`);
        }
      } catch {
        // Ignore transient network hiccup while waiting
      }
    }, 4000);

    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(hbTimer);
      window.clearInterval(checkTimer);
      void supabase?.removeChannel(channel);
      queueChannelRef.current = null;
    };
  }, [isSearchingQueue, player, navigate]);

  // Clean up matchmaking queue if user navigates away while searching
  useEffect(() => {
    return () => {
      if (isSearchingQueue && isSupabaseConfigured) {
        void leaveMatchmaking();
      }
    };
  }, [isSearchingQueue]);

  const handleSaveProfile = async () => {
    if (!isSupabaseConfigured || !displayName.trim()) return;
    setSavingProfile(true);
    setErrorMsg(null);
    try {
      const updated = await upsertPlayerProfile(displayName, avatarColor);
      setPlayer(updated);
      setDisplayName(updated.display_name);
      setProfileSavedToast(true);
      setTimeout(() => setProfileSavedToast(false), 2000);
    } catch (err) {
      setErrorMsg(formatPkError(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleQuickMatch = async () => {
    if (!bankCheck.valid || !isSupabaseConfigured) return;
    setErrorMsg(null);
    setBusyAction('quick');
    try {
      if (displayName.trim() && player && displayName.trim() !== player.display_name) {
        const updated = await upsertPlayerProfile(displayName, avatarColor);
        setPlayer(updated);
      }
      const res = await joinMatchmaking();
      if ((res.status === 'matched' || res.status === 'existing_match') && res.matchId) {
        navigate(`/pk/match/${res.matchId}`);
        return;
      }
      setIsSearchingQueue(true);
    } catch (err) {
      setErrorMsg(formatPkError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleCancelSearch = async () => {
    setIsSearchingQueue(false);
    try {
      await leaveMatchmaking();
    } catch {
      // Ignore cleanup errors
    }
  };

  const handleCreateRoom = async () => {
    if (!bankCheck.valid || !isSupabaseConfigured) return;
    setErrorMsg(null);
    setBusyAction('create');
    try {
      if (displayName.trim() && player && displayName.trim() !== player.display_name) {
        const updated = await upsertPlayerProfile(displayName, avatarColor);
        setPlayer(updated);
      }
      const { matchId } = await createPrivateRoom(selectedQuestionCount);
      navigate(`/pk/match/${matchId}`);
    } catch (err) {
      setErrorMsg(formatPkError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCodeInput.trim().toUpperCase();
    if (!code || !bankCheck.valid || !isSupabaseConfigured) return;
    setErrorMsg(null);
    setBusyAction('join');
    try {
      if (displayName.trim() && player && displayName.trim() !== player.display_name) {
        const updated = await upsertPlayerProfile(displayName, avatarColor);
        setPlayer(updated);
      }
      const matchId = await joinPrivateRoom(code);
      navigate(`/pk/match/${matchId}`);
    } catch (err) {
      setErrorMsg(formatPkError(err));
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Arena Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-stone-900 via-indigo-950 to-slate-900 p-6 text-white shadow-md sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 ring-1 ring-inset ring-indigo-400/30">
              <Swords className="h-3.5 w-3.5" />
              <span>Đấu trường trực tuyến 1vs1 · Real-time</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              PK – Đấu trường ngữ pháp JLPT N3
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-indigo-100/85 sm:text-base">
              Thách đấu trực tiếp với người học khác hoặc mời bạn bè qua mã phòng. Mỗi trận gồm{' '}
              <span className="font-semibold text-white">50 câu hỏi ngẫu nhiên</span> đồng bộ từ
              ngân hàng {bankCheck.totalValid} câu chuẩn JLPT N3, chấm điểm và đếm giờ trực tiếp
              trên máy chủ.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:min-w-[280px]">
            <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
              <p className="text-xs text-indigo-200">Số câu / trận</p>
              <p className="mt-1 text-xl font-bold">50 câu</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
              <p className="text-xs text-indigo-200">Giới hạn / câu</p>
              <p className="mt-1 text-xl font-bold">20 giây</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
              <p className="text-xs text-indigo-200">Ngân hàng câu hỏi</p>
              <p className="mt-1 text-xl font-bold">{bankCheck.totalValid} câu</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
              <p className="text-xs text-indigo-200">Điểm trả lời đúng</p>
              <p className="mt-1 text-xl font-bold">+1 điểm</p>
            </div>
          </div>
        </div>
      </section>

      {/* Supabase Not Configured Warning */}
      {!isSupabaseConfigured && (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="space-y-1.5 text-sm">
              <p className="font-bold">Chưa kết nối Supabase Backend cho chế độ PK Online</p>
              <p>
                Để chạy thi đấu 1vs1 trực tuyến, hãy tạo project Supabase, chạy 2 file migration trong{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold">
                  supabase/migrations/
                </code>{' '}
                (bật Anonymous Sign-Ins), sau đó cấu hình biến môi trường{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold">
                  VITE_SUPABASE_URL
                </code>{' '}
                và{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold">
                  VITE_SUPABASE_ANON_KEY
                </code>
                .
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Bank insufficiency error */}
      {!bankCheck.valid && (
        <div className="mt-6 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm font-medium text-rose-900">
          {bankCheck.errorMessage}
        </div>
      )}

      {/* Active Match Reconnect Banner */}
      {activeMatch && (
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-indigo-300 bg-indigo-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Trận đấu đang diễn ra
              </p>
              <p className="text-sm font-semibold text-stone-900">
                Bạn đang ở trong một trận PK (
                {activeMatch.status === 'lobby'
                  ? `Phòng chờ · ${activeMatch.question_count} câu`
                  : `Câu ${activeMatch.current_question_index + 1}/${activeMatch.question_count}`}
                ).
              </p>
            </div>
          </div>
          <Link
            to={`/pk/match/${activeMatch.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <span>Kết nối lại trận đấu</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* Error Alert */}
      {errorMsg && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="rounded-lg p-1 text-rose-500 hover:bg-rose-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Profile + Matchmaking / Room Actions Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Player Card & Stats */}
        <section className="space-y-6 lg:col-span-4">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-3.5">
              <PkAvatar name={displayName || 'P'} color={avatarColor} size="lg" online showStatusDot />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                  Hồ sơ đấu trường
                </p>
                <h2 className="truncate text-lg font-bold text-stone-900">
                  {loadingInit ? 'Đang tải...' : player?.display_name ?? 'Khách N3'}
                </h2>
                {player && (
                  <p className="mt-0.5 text-xs text-stone-500">
                    {player.matches_played} trận · {player.wins} Thắng / {player.losses} Thua /{' '}
                    {player.draws} Hòa
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 space-y-3 border-t border-stone-100 pt-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600">
                  Tên hiển thị khi thi đấu
                </label>
                <input
                  type="text"
                  maxLength={28}
                  disabled={!isSupabaseConfigured || loadingInit}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nhập tên của bạn..."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm text-stone-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Màu đại diện</label>
                <div className="mt-2 flex items-center gap-2">
                  {AVATAR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      disabled={!isSupabaseConfigured}
                      onClick={() => setAvatarColor(color)}
                      className={`h-7 w-7 rounded-full transition-transform cursor-pointer ${
                        avatarColor === color
                          ? 'scale-110 ring-2 ring-stone-900 ring-offset-2'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={!isSupabaseConfigured || savingProfile || !displayName.trim()}
                onClick={handleSaveProfile}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
              >
                {savingProfile ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5" />
                )}
                <span>{profileSavedToast ? 'Đã lưu hồ sơ!' : 'Cập nhật tên & avatar'}</span>
              </button>
            </div>
          </div>

          {/* Match Rules Card */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
            <h3 className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              <span>Thể lệ trận đấu PK</span>
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-stone-600 sm:text-sm">
              <li>
                • Bộ đề <strong className="text-stone-800">50 câu mặc định</strong> (hoặc tùy chọn{' '}
                <strong className="text-stone-800">20–50 câu</strong> khi tạo phòng riêng), lấy ngẫu
                nhiên không trùng lặp từ {bankCheck.totalValid} câu ({bankCheck.multipleChoiceCount}{' '}
                <span className="font-jp">文の文法1</span> & {bankCheck.sentenceOrderingCount}{' '}
                <span className="font-jp">文の文法2</span>).
              </li>
              <li>• Hai người chơi làm cùng bộ câu hỏi và cùng thứ tự câu hỏi.</li>
              <li>• Mỗi câu có tối đa <strong className="text-stone-800">20 giây</strong> trả lời (đồng bộ theo giờ máy chủ).</li>
              <li>• Trả lời đúng +1 điểm; sai hoặc hết giờ +0 điểm; không sửa đáp án sau khi gửi.</li>
              <li>• Hết trận, người nhiều điểm hơn thắng; bằng điểm tính Hòa.</li>
            </ul>
          </div>
        </section>

        {/* Right: 3 Game Modes + History */}
        <section className="space-y-6 lg:col-span-8">
          {/* Quick Match Searching Overlay Card */}
          {isSearchingQueue ? (
            <div className="rounded-3xl border-2 border-indigo-400 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-stone-900">
                Đang tìm kiếm đối thủ trực tuyến...
              </h2>
              <p className="mt-1.5 text-sm text-stone-600">
                Hệ thống sẽ tự động ghép cặp ngay khi có người chơi khác tham gia hàng chờ.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-stone-100 px-4 py-1.5 text-xs font-semibold text-stone-700">
                <Clock className="h-3.5 w-3.5 text-indigo-600" />
                <span>Thời gian chờ: {searchSeconds}s</span>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleCancelSearch}
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                  <span>Hủy tìm kiếm</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* 1. Quick Match */}
              <div className="flex flex-col justify-between rounded-3xl border border-indigo-200 bg-white p-6 shadow-xs transition-all hover:border-indigo-400 hover:shadow-md md:col-span-2">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Ghép cặp tự động</span>
                    </div>
                    <h2 className="mt-2.5 text-xl font-bold text-stone-900">
                      Tìm đối thủ (Quick Match)
                    </h2>
                    <p className="mt-1 text-sm text-stone-600">
                      Vào hàng chờ matchmaking và thi đấu ngay khi ghép được với một người chơi
                      khác đang trực tuyến.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={
                      !isSupabaseConfigured ||
                      !bankCheck.valid ||
                      Boolean(activeMatch) ||
                      busyAction !== null
                    }
                    onClick={handleQuickMatch}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 cursor-pointer"
                  >
                    {busyAction === 'quick' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Swords className="h-4 w-4" />
                    )}
                    <span>Tìm đối thủ ngay</span>
                  </button>
                </div>
              </div>

              {/* 2. Create Private Room */}
              <div className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-xs transition-all hover:border-indigo-300">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <Users className="h-3.5 w-3.5" />
                    <span>Đấu với bạn bè</span>
                  </div>
                  <h2 className="mt-2.5 text-lg font-bold text-stone-900">Tạo phòng riêng</h2>
                  <p className="mt-1 text-sm text-stone-600">
                    Nhận mã phòng 6 ký tự và link mời để gửi cho bạn bè cùng thi đấu.
                  </p>

                  <div className="mt-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-stone-600">
                      <span>Số lượng câu hỏi</span>
                      <span className="text-indigo-600">{selectedQuestionCount} câu</span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-7 gap-1">
                      {PK_QUESTION_COUNT_OPTIONS.map((count) => {
                        const isSelected = selectedQuestionCount === count;
                        return (
                          <button
                            key={count}
                            type="button"
                            disabled={Boolean(activeMatch) || busyAction !== null}
                            onClick={() => setSelectedQuestionCount(count)}
                            className={`rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                              isSelected
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'border border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                            }`}
                          >
                            {count}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    !isSupabaseConfigured ||
                    !bankCheck.valid ||
                    Boolean(activeMatch) ||
                    busyAction !== null
                  }
                  onClick={handleCreateRoom}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 cursor-pointer"
                >
                  {busyAction === 'create' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span>Tạo phòng PK mới</span>
                </button>
              </div>

              {/* 3. Join Private Room */}
              <form
                onSubmit={handleJoinRoom}
                className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    <Hash className="h-3.5 w-3.5" />
                    <span>Có mã mời</span>
                  </div>
                  <h2 className="mt-2.5 text-lg font-bold text-stone-900">Tham gia phòng</h2>
                  <p className="mt-1 text-sm text-stone-600">
                    Nhập mã phòng 6 ký tự do bạn bè chia sẻ để vào phòng chờ.
                  </p>

                  <input
                    type="text"
                    maxLength={8}
                    disabled={!isSupabaseConfigured || Boolean(activeMatch)}
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    placeholder="VD: K7M4P9"
                    className="mt-3 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-center text-base font-bold tracking-[0.2em] text-stone-900 uppercase placeholder:tracking-normal placeholder:font-normal focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    !isSupabaseConfigured ||
                    !bankCheck.valid ||
                    Boolean(activeMatch) ||
                    roomCodeInput.trim().length < 4 ||
                    busyAction !== null
                  }
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'join' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                  <span>Tham gia phòng</span>
                </button>
              </form>
            </div>
          )}

          {/* Match History */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-stone-900">
                <History className="h-4 w-4 text-indigo-600" />
                <span>Lịch sử đấu gần đây</span>
              </h3>
              {player && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  {player.wins} trận thắng
                </span>
              )}
            </div>

            {history.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-stone-200 p-6 text-center text-sm text-stone-500">
                Bạn chưa hoàn thành trận PK nào. Hãy thử Tìm đối thủ hoặc Tạo phòng để bắt đầu!
              </p>
            ) : (
              <div className="mt-4 divide-y divide-stone-100">
                {history.map((item) => {
                  const isDraw = item.winner_id === null;
                  const isWin = player && item.winner_id === player.id;
                  return (
                    <div
                      key={item.match_id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                            isDraw
                              ? 'bg-stone-100 text-stone-700'
                              : isWin
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {isDraw ? 'Hòa' : isWin ? 'Thắng' : 'Thua'}
                        </span>
                        <div>
                          <p className="font-semibold text-stone-900">
                            vs {item.opponent_name ?? 'Đối thủ'}
                          </p>
                          <p className="text-xs text-stone-500">
                            {item.mode === 'quick' ? 'Đấu nhanh' : 'Phòng riêng'}
                            {item.finish_reason === 'forfeit' ? ' · Xử thua do thoát/mất kết nối' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-bold text-stone-900">
                          {item.my_score} – {item.opponent_score ?? 0}
                        </span>
                        <Link
                          to={`/pk/match/${item.match_id}`}
                          className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50"
                        >
                          Xem chi tiết
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
