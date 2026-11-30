import { supabase } from '../lib/supabaseClient';
import type {
  PkHistoryEntry,
  PkMatch,
  PkMatchAnswer,
  PkMatchPlayer,
  PkMatchQuestion,
  PkPlayer,
  PkSubmittedAnswer,
} from '../types/pk';

export const AVATAR_COLORS = [
  '#4f46e5', // Indigo
  '#0284c7', // Sky
  '#059669', // Emerald
  '#d97706', // Amber
  '#e11d48', // Rose
  '#7c3aed', // Violet
];

const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên kết nối chưa được xác thực. Vui lòng tải lại trang.',
  INSUFFICIENT_QUESTION_BANK:
    'Ngân hàng câu hỏi trên máy chủ chưa đủ số câu hợp lệ. Vui lòng chạy migration seed câu hỏi.',
  INVALID_QUESTION_COUNT: 'Số câu hỏi phải thuộc danh sách: 20, 25, 30, 35, 40, 45 hoặc 50.',
  NOT_ROOM_HOST: 'Chỉ chủ phòng mới có quyền thay đổi số lượng câu hỏi.',
  ROOM_NOT_FOUND: 'Mã phòng không tồn tại hoặc đã bị đóng.',
  ROOM_FULL: 'Phòng đã đủ 2 người chơi.',
  MATCH_ALREADY_STARTED: 'Trận đấu đã bắt đầu hoặc đã kết thúc, không thể tham gia.',
  ALREADY_IN_MATCH: 'Bạn đang ở trong một trận đấu khác chưa kết thúc.',
  MATCH_NOT_FOUND: 'Không tìm thấy trận đấu.',
  QUESTION_CLOSED: 'Câu hỏi này đã đóng hoặc đã chuyển sang câu khác.',
  TIME_EXPIRED: 'Đã hết thời gian trả lời câu hỏi này.',
  ALREADY_ANSWERED: 'Bạn đã gửi đáp án cho câu hỏi này rồi.',
};

export function formatPkError(err: unknown): string {
  const raw =
    err && typeof err === 'object' && 'message' in err
      ? String((err as { message: unknown }).message)
      : String(err ?? 'Đã có lỗi xảy ra');

  for (const [code, msg] of Object.entries(ERROR_MESSAGES)) {
    if (raw.includes(code)) {
      return msg;
    }
  }
  if (raw.toLowerCase().includes('anonymous sign-ins are disabled')) {
    return 'Supabase chưa bật Anonymous Sign-Ins. Hãy bật trong Authentication → Providers → Anonymous Sign-Ins.';
  }
  return raw;
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Chưa cấu hình biến môi trường Supabase (VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY).'
    );
  }
  return supabase;
}

/**
 * Ensures an authenticated anonymous Supabase session exists and returns the user ID.
 */
export async function ensurePkAuthSession(): Promise<string> {
  const sb = requireSupabase();
  const { data: sessionData, error: sessionErr } = await sb.auth.getSession();
  if (sessionErr) throw sessionErr;
  if (sessionData.session?.user?.id) {
    return sessionData.session.user.id;
  }
  const { data: anonData, error: anonErr } = await sb.auth.signInAnonymously();
  if (anonErr) throw anonErr;
  if (!anonData.user?.id) {
    throw new Error('Không thể khởi tạo phiên người chơi ẩn danh.');
  }
  return anonData.user.id;
}

/**
 * Computes serverClockOffsetMs = serverNow - Date.now()
 */
export async function syncServerClockOffset(): Promise<number> {
  const sb = requireSupabase();
  const t0 = Date.now();
  const { data, error } = await sb.rpc('pk_get_server_time');
  const t1 = Date.now();
  if (error || !data) return 0;
  const serverMs = new Date(data as string).getTime();
  const rttHalf = Math.round((t1 - t0) / 2);
  return serverMs + rttHalf - t1;
}

export async function upsertPlayerProfile(
  displayName: string,
  avatarColor: string
): Promise<PkPlayer> {
  const sb = requireSupabase();
  await ensurePkAuthSession();
  const { data, error } = await sb.rpc('pk_upsert_player', {
    p_display_name: displayName,
    p_avatar_color: avatarColor,
  });
  if (error) throw error;
  return data as PkPlayer;
}

export async function fetchMyProfile(): Promise<PkPlayer | null> {
  const sb = requireSupabase();
  const uid = await ensurePkAuthSession();
  const { data, error } = await sb
    .from('players')
    .select('*')
    .eq('id', uid)
    .maybeSingle();
  if (error) throw error;
  return data as PkPlayer | null;
}

export async function fetchActiveMatch(): Promise<{
  match: PkMatch | null;
  serverNow: string;
}> {
  const sb = requireSupabase();
  await ensurePkAuthSession();
  const { data, error } = await sb.rpc('pk_get_active_match');
  if (error) throw error;
  const payload = data as { match: PkMatch | null; server_now: string };
  return { match: payload.match, serverNow: payload.server_now };
}

export async function fetchMatchHistory(limit = 15): Promise<PkHistoryEntry[]> {
  const sb = requireSupabase();
  await ensurePkAuthSession();
  const { data, error } = await sb.rpc('pk_get_my_history', { p_limit: limit });
  if (error) throw error;
  return (data as PkHistoryEntry[]) ?? [];
}

export async function joinMatchmaking(): Promise<{
  status: 'waiting' | 'matched' | 'existing_match';
  matchId: string | null;
}> {
  const sb = requireSupabase();
  await ensurePkAuthSession();
  const { data, error } = await sb.rpc('pk_join_matchmaking');
  if (error) throw error;
  const payload = data as {
    status: 'waiting' | 'matched' | 'existing_match';
    match_id: string | null;
  };
  return { status: payload.status, matchId: payload.match_id };
}

export async function heartbeatMatchmaking(): Promise<void> {
  const sb = requireSupabase();
  await sb.rpc('pk_heartbeat_queue');
}

export async function leaveMatchmaking(): Promise<void> {
  const sb = requireSupabase();
  await sb.rpc('pk_leave_matchmaking');
}

export async function createPrivateRoom(questionCount = 50): Promise<{
  matchId: string;
  roomCode: string;
}> {
  const sb = requireSupabase();
  await ensurePkAuthSession();
  const { data, error } = await sb.rpc('pk_create_room', {
    p_question_count: questionCount,
  });
  if (error) throw error;
  const payload = data as { match_id: string; room_code: string };
  return { matchId: payload.match_id, roomCode: payload.room_code };
}

export async function updateRoomQuestionCount(
  matchId: string,
  questionCount: number
): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.rpc('pk_update_room_question_count', {
    p_match_id: matchId,
    p_question_count: questionCount,
  });
  if (error) throw error;
}

export async function joinPrivateRoom(roomCode: string): Promise<string> {
  const sb = requireSupabase();
  await ensurePkAuthSession();
  const { data, error } = await sb.rpc('pk_join_room', { p_room_code: roomCode });
  if (error) throw error;
  return (data as { match_id: string }).match_id;
}

export async function setLobbyReady(matchId: string, ready: boolean): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.rpc('pk_set_ready', {
    p_match_id: matchId,
    p_ready: ready,
  });
  if (error) throw error;
}

export async function leaveLobby(matchId: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.rpc('pk_leave_lobby', { p_match_id: matchId });
  if (error) throw error;
}

export async function beginActivePlay(matchId: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.rpc('pk_begin_active_play', { p_match_id: matchId });
  if (error) throw error;
}

export async function submitPkAnswer(
  matchId: string,
  questionIndex: number,
  answer: PkSubmittedAnswer
): Promise<{ isCorrect: boolean; bothAnswered: boolean }> {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('pk_submit_answer', {
    p_match_id: matchId,
    p_question_index: questionIndex,
    p_answer: answer,
  });
  if (error) throw error;
  const payload = data as { is_correct: boolean; both_answered: boolean };
  return { isCorrect: payload.is_correct, bothAnswered: payload.both_answered };
}

export async function advancePkQuestion(
  matchId: string,
  expectedIndex: number
): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.rpc('pk_advance_question', {
    p_match_id: matchId,
    p_expected_index: expectedIndex,
  });
  if (error) throw error;
}

export async function heartbeatPkMatch(matchId: string): Promise<{
  status: string;
  forfeit: boolean;
  opponentOfflineSec: number;
}> {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('pk_heartbeat_match', { p_match_id: matchId });
  if (error) throw error;
  const payload = data as {
    status: string;
    forfeit: boolean;
    opponent_offline_sec: number;
  };
  return {
    status: payload.status,
    forfeit: payload.forfeit,
    opponentOfflineSec: payload.opponent_offline_sec,
  };
}

export async function forfeitPkMatch(matchId: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.rpc('pk_forfeit_match', { p_match_id: matchId });
  if (error) throw error;
}

export async function fetchFullMatchSnapshot(matchId: string): Promise<{
  match: PkMatch;
  players: PkMatchPlayer[];
  questions: PkMatchQuestion[];
  answers: PkMatchAnswer[];
}> {
  const sb = requireSupabase();

  const [matchRes, mpRes, mqRes, maRes] = await Promise.all([
    sb.from('matches').select('*').eq('id', matchId).single(),
    sb
      .from('match_players')
      .select('*, player:players(*)')
      .eq('match_id', matchId)
      .order('seat', { ascending: true }),
    sb
      .from('match_questions')
      .select('*')
      .eq('match_id', matchId)
      .order('question_index', { ascending: true }),
    sb
      .from('match_answers')
      .select('*')
      .eq('match_id', matchId)
      .order('question_index', { ascending: true }),
  ]);

  if (matchRes.error) throw matchRes.error;
  if (mpRes.error) throw mpRes.error;
  if (mqRes.error) throw mqRes.error;
  if (maRes.error) throw maRes.error;

  return {
    match: matchRes.data as PkMatch,
    players: (mpRes.data as PkMatchPlayer[]) ?? [],
    questions: (mqRes.data as PkMatchQuestion[]) ?? [],
    answers: (maRes.data as PkMatchAnswer[]) ?? [],
  };
}
