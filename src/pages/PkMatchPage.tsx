import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  advancePkQuestion,
  beginActivePlay,
  ensurePkAuthSession,
  fetchFullMatchSnapshot,
  forfeitPkMatch,
  formatPkError,
  heartbeatPkMatch,
  leaveLobby,
  setLobbyReady,
  submitPkAnswer,
  syncServerClockOffset,
  updateRoomQuestionCount,
} from '../services/pkService';
import type {
  PkMatch,
  PkMatchAnswer,
  PkMatchPlayer,
  PkMatchQuestion,
  PkSubmittedAnswer,
} from '../types/pk';
import { PkBattleArena } from '../components/pk/PkBattleArena';
import { PkLobbyView } from '../components/pk/PkLobbyView';
import { PkResultView } from '../components/pk/PkResultView';

export function PkMatchPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();

  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [match, setMatch] = useState<PkMatch | null>(null);
  const [players, setPlayers] = useState<PkMatchPlayer[]>([]);
  const [matchQuestions, setMatchQuestions] = useState<PkMatchQuestion[]>([]);
  const [answers, setAnswers] = useState<PkMatchAnswer[]>([]);
  const [onlinePlayerIds, setOnlinePlayerIds] = useState<Set<string>>(new Set());
  const [opponentOfflineSec, setOpponentOfflineSec] = useState(0);
  const [serverClockOffsetMs, setServerClockOffsetMs] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshingRef = useRef(false);

  const refreshSnapshot = useCallback(async () => {
    if (!matchId || refreshingRef.current) return;
    refreshingRef.current = true;
    try {
      const snap = await fetchFullMatchSnapshot(matchId);
      setMatch(snap.match);
      setPlayers(snap.players);
      setMatchQuestions(snap.questions);
      setAnswers(snap.answers);
    } catch (err) {
      setError(formatPkError(err));
    } finally {
      refreshingRef.current = false;
    }
  }, [matchId]);

  // Initial auth, clock sync, and snapshot load
  useEffect(() => {
    let active = true;
    async function init() {
      if (!isSupabaseConfigured || !matchId) {
        setError('Thiếu cấu hình Supabase hoặc mã trận đấu không hợp lệ.');
        setLoading(false);
        return;
      }
      try {
        const [uid, offset] = await Promise.all([
          ensurePkAuthSession(),
          syncServerClockOffset(),
        ]);
        if (!active) return;
        setMyPlayerId(uid);
        setServerClockOffsetMs(offset);
        await refreshSnapshot();
      } catch (err) {
        if (active) setError(formatPkError(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [matchId, refreshSnapshot]);

  // Subscribe to Realtime changes & Presence for this match
  useEffect(() => {
    if (!supabase || !matchId || !myPlayerId) return;

    const channel = supabase
      .channel(`pk-match-${matchId}`, {
        config: {
          presence: { key: myPlayerId },
        },
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches', filter: `id=eq.${matchId}` },
        () => {
          void refreshSnapshot();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_players', filter: `match_id=eq.${matchId}` },
        () => {
          void refreshSnapshot();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_questions', filter: `match_id=eq.${matchId}` },
        () => {
          void refreshSnapshot();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_answers', filter: `match_id=eq.${matchId}` },
        () => {
          void refreshSnapshot();
        }
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        setOnlinePlayerIds(new Set(Object.keys(state)));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ player_id: myPlayerId, online_at: new Date().toISOString() });
        }
      });

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [matchId, myPlayerId, refreshSnapshot]);

  // Periodic heartbeat during lobby/active match (handles reconnect & >45s disconnect forfeit)
  useEffect(() => {
    if (!matchId || !myPlayerId || !match) return;
    if (match.status !== 'lobby' && match.status !== 'active') return;

    const sendHeartbeat = async () => {
      try {
        const res = await heartbeatPkMatch(matchId);
        setOpponentOfflineSec(res.opponentOfflineSec);
        if (res.forfeit) {
          await refreshSnapshot();
        }
      } catch {
        // Ignore transient offline pulse
      }
    };

    void sendHeartbeat();
    const timer = window.setInterval(sendHeartbeat, 5000);
    return () => window.clearInterval(timer);
  }, [matchId, myPlayerId, match?.status, refreshSnapshot]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-2 text-sm font-semibold text-stone-600">Đang kết nối phòng đấu PK...</p>
        </div>
      </div>
    );
  }

  if (error || !match || !myPlayerId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-stone-50 px-4 text-center">
        <div className="max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-xs">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="mt-3 text-lg font-bold text-stone-900">Không thể tải trận đấu</h1>
          <p className="mt-2 text-sm text-stone-600">
            {error ?? 'Trận đấu không tồn tại hoặc bạn không thuộc trận đấu này.'}
          </p>
          <Link
            to="/pk"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về đấu trường PK</span>
          </Link>
        </div>
      </div>
    );
  }

  if (match.status === 'cancelled') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-stone-50 px-4 text-center">
        <div className="max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-xs">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-3 text-lg font-bold text-stone-900">Phòng đấu đã bị hủy</h1>
          <p className="mt-2 text-sm text-stone-600">
            Chủ phòng hoặc đối thủ đã rời phòng trước khi trận đấu bắt đầu.
          </p>
          <Link
            to="/pk"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại trang PK</span>
          </Link>
        </div>
      </div>
    );
  }

  if (match.status === 'lobby' || match.status === 'countdown') {
    return (
      <div className="min-h-screen bg-stone-50">
        <PkLobbyView
          match={match}
          players={players}
          myPlayerId={myPlayerId}
          onlinePlayerIds={onlinePlayerIds}
          serverClockOffsetMs={serverClockOffsetMs}
          onToggleReady={async (ready) => {
            await setLobbyReady(match.id, ready);
            await refreshSnapshot();
          }}
          onLeaveLobby={async () => {
            await leaveLobby(match.id);
            navigate('/pk');
          }}
          onCountdownFinished={async () => {
            await beginActivePlay(match.id);
            await refreshSnapshot();
          }}
          onChangeQuestionCount={async (qCount) => {
            await updateRoomQuestionCount(match.id, qCount);
            await refreshSnapshot();
          }}
        />
      </div>
    );
  }

  if (match.status === 'active') {
    return (
      <PkBattleArena
        match={match}
        players={players}
        matchQuestions={matchQuestions}
        answers={answers}
        myPlayerId={myPlayerId}
        onlinePlayerIds={onlinePlayerIds}
        opponentOfflineSec={opponentOfflineSec}
        serverClockOffsetMs={serverClockOffsetMs}
        onSubmitAnswer={async (qIdx, ans: PkSubmittedAnswer) => {
          await submitPkAnswer(match.id, qIdx, ans);
          await refreshSnapshot();
        }}
        onAdvanceQuestion={async (expectedIdx) => {
          await advancePkQuestion(match.id, expectedIdx);
          await refreshSnapshot();
        }}
        onForfeitMatch={async () => {
          await forfeitPkMatch(match.id);
          await refreshSnapshot();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <PkResultView
        match={match}
        players={players}
        matchQuestions={matchQuestions}
        answers={answers}
        myPlayerId={myPlayerId}
        onPlayAgain={() => navigate('/pk')}
      />
    </div>
  );
}
