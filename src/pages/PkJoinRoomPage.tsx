import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { formatPkError, joinPrivateRoom } from '../services/pkService';

export function PkJoinRoomPage() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function runJoin() {
      if (!isSupabaseConfigured) {
        setError('Chưa cấu hình biến môi trường Supabase để tham gia phòng.');
        return;
      }
      if (!roomCode) {
        setError('Link mời không hợp lệ.');
        return;
      }
      try {
        const matchId = await joinPrivateRoom(roomCode);
        if (active) {
          navigate(`/pk/match/${matchId}`, { replace: true });
        }
      } catch (err) {
        if (active) {
          setError(formatPkError(err));
        }
      }
    }

    void runJoin();
    return () => {
      active = false;
    };
  }, [roomCode, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-stone-50 px-4 text-center">
      {error ? (
        <div className="max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-xs">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="mt-3 text-lg font-bold text-stone-900">Không thể tham gia phòng</h1>
          <p className="mt-2 text-sm text-stone-600">{error}</p>
          <Link
            to="/pk"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về đấu trường PK</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
          <p className="text-sm font-semibold text-stone-700">
            Đang tham gia phòng <span className="font-bold uppercase">{roomCode}</span>...
          </p>
        </div>
      )}
    </div>
  );
}
