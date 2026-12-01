import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type { UserNote } from '../types/notes';
import { isPermanentAccount } from './authService';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

function requireAuthenticatedClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Chưa kết nối Supabase Backend để lưu ghi chú.');
  }
  return supabase;
}

async function requireSignedInUserId(): Promise<{ uid: string; accessToken: string }> {
  const sb = requireAuthenticatedClient();
  const { data, error } = await sb.auth.getSession();
  if (error) throw error;
  const session = data.session;
  if (!session || !isPermanentAccount(session.user)) {
    throw new Error('NOTES_AUTH_REQUIRED');
  }
  return { uid: session.user.id, accessToken: session.access_token };
}

export function formatNotesError(err: unknown): string {
  const raw =
    err && typeof err === 'object' && 'message' in err
      ? String((err as { message: unknown }).message)
      : String(err ?? 'Đã có lỗi xảy ra khi lưu ghi chú.');
  const lower = raw.toLowerCase();

  if (raw.includes('NOTES_AUTH_REQUIRED')) {
    return 'Vui lòng đăng nhập tài khoản để đồng bộ sổ ghi chú.';
  }
  if (
    lower.includes('relation "public.user_notes" does not exist') ||
    lower.includes("could not find the table 'public.user_notes'")
  ) {
    return 'Bảng user_notes chưa được tạo trên Supabase. Vui lòng chạy migration 011_user_notes_schema.sql.';
  }
  if (lower.includes('jwt') || lower.includes('not authenticated') || lower.includes('row-level security')) {
    return 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.';
  }
  return raw;
}

export async function listUserNotes(): Promise<UserNote[]> {
  const sb = requireAuthenticatedClient();
  const { uid } = await requireSignedInUserId();
  const { data, error } = await sb
    .from('user_notes')
    .select('*')
    .eq('user_id', uid)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as UserNote[];
}

export async function createUserNote(title: string): Promise<UserNote> {
  const sb = requireAuthenticatedClient();
  const { uid } = await requireSignedInUserId();
  const cleanTitle = title.trim();
  if (!cleanTitle) {
    throw new Error('Vui lòng nhập tên sổ ghi chú.');
  }
  const { data, error } = await sb
    .from('user_notes')
    .insert({
      user_id: uid,
      title: cleanTitle.slice(0, 120),
      content: '',
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as UserNote;
}

export async function renameUserNote(noteId: string, newTitle: string): Promise<UserNote> {
  const sb = requireAuthenticatedClient();
  const { uid } = await requireSignedInUserId();
  const cleanTitle = newTitle.trim();
  if (!cleanTitle) {
    throw new Error('Tên sổ ghi chú không được để trống.');
  }
  const { data, error } = await sb
    .from('user_notes')
    .update({ title: cleanTitle.slice(0, 120) })
    .eq('id', noteId)
    .eq('user_id', uid)
    .select('*')
    .single();
  if (error) throw error;
  return data as UserNote;
}

export async function updateUserNoteContent(noteId: string, content: string): Promise<UserNote> {
  const sb = requireAuthenticatedClient();
  const { uid } = await requireSignedInUserId();
  const { data, error } = await sb
    .from('user_notes')
    .update({ content })
    .eq('id', noteId)
    .eq('user_id', uid)
    .select('*')
    .single();
  if (error) throw error;
  return data as UserNote;
}

export async function deleteUserNote(noteId: string): Promise<void> {
  const sb = requireAuthenticatedClient();
  const { uid } = await requireSignedInUserId();
  const { error } = await sb
    .from('user_notes')
    .delete()
    .eq('id', noteId)
    .eq('user_id', uid);
  if (error) throw error;
}

/**
 * Best-effort keepalive flush for pagehide / tab-hidden transitions so in-flight typing
 * is persisted safely to Postgres even if the user closes the browser tab immediately.
 */
export function flushNoteContentKeepalive(
  noteId: string,
  userId: string,
  accessToken: string,
  content: string
): void {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !accessToken) return;
  const endpoint = `${SUPABASE_URL}/rest/v1/user_notes?id=eq.${encodeURIComponent(
    noteId
  )}&user_id=eq.${encodeURIComponent(userId)}`;
  try {
    void fetch(endpoint, {
      method: 'PATCH',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ content }),
    });
  } catch {
    // Ignore unload network interruptions
  }
}
