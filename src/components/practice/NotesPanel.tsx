import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CloudOff,
  Loader2,
  LogOut,
  NotebookPen,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { signOutAccount, useAuthSession } from '../../services/authService';
import {
  createUserNote,
  deleteUserNote,
  flushNoteContentKeepalive,
  formatNotesError,
  listUserNotes,
  renameUserNote,
  updateUserNoteContent,
} from '../../services/notesService';
import type { NoteSaveStatus, UserNote } from '../../types/notes';
import { AccountAuthCard } from '../auth/AccountAuthCard';

interface NotesPanelProps {
  /** Called by parent or tab switch to guarantee pending edits are persisted immediately */
  registerFlushHandler?: (fn: () => Promise<void>) => void;
}

const AUTOSAVE_DEBOUNCE_MS = 650;

function formatShortTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function NotesPanel({ registerFlushHandler }: NotesPanelProps) {
  const { session, user, isSignedInAccount, loading: authLoading } = useAuthSession();

  const [notes, setNotes] = useState<UserNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [creatingNote, setCreatingNote] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Active editor
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState('');
  const [saveStatus, setSaveStatus] = useState<NoteSaveStatus>('idle');
  const [saveErrorText, setSaveErrorText] = useState<string | null>(null);
  const [lastSavedAtText, setLastSavedAtText] = useState<string | null>(null);

  // Inline rename
  const [renamingNoteId, setRenamingNoteId] = useState<string | null>(null);
  const [renameTitleInput, setRenameTitleInput] = useState('');
  const [savingRename, setSavingRename] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<UserNote | null>(null);
  const [deletingNote, setDeletingNote] = useState(false);

  // Refs for race-free debounce + unload/tab-switch flushing
  const debounceTimerRef = useRef<number | null>(null);
  const saveSeqRef = useRef(0);
  const draftStateRef = useRef<{
    noteId: string | null;
    content: string;
    lastSavedContent: string;
    userId: string | null;
    accessToken: string | null;
  }>({
    noteId: null,
    content: '',
    lastSavedContent: '',
    userId: null,
    accessToken: null,
  });

  useEffect(() => {
    draftStateRef.current.userId = isSignedInAccount ? (user?.id ?? null) : null;
    draftStateRef.current.accessToken = isSignedInAccount ? (session?.access_token ?? null) : null;
  }, [isSignedInAccount, user?.id, session?.access_token]);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? null;

  const refreshNotes = useCallback(async () => {
    if (!isSupabaseConfigured || !isSignedInAccount) {
      setNotes([]);
      setActiveNoteId(null);
      return;
    }
    setLoadingNotes(true);
    setLoadError(null);
    try {
      const list = await listUserNotes();
      setNotes(list);
      // If activeNote exists, refresh its latest saved content if user hasn't modified locally
      setActiveNoteId((prevId) => {
        if (!prevId) return null;
        const found = list.find((n) => n.id === prevId);
        if (!found) return null;
        if (draftStateRef.current.content === draftStateRef.current.lastSavedContent) {
          setDraftContent(found.content);
          draftStateRef.current.content = found.content;
          draftStateRef.current.lastSavedContent = found.content;
        }
        return prevId;
      });
    } catch (err) {
      setLoadError(formatNotesError(err));
    } finally {
      setLoadingNotes(false);
    }
  }, [isSignedInAccount]);

  useEffect(() => {
    if (!authLoading) {
      if (isSignedInAccount) {
        void refreshNotes();
      } else {
        setNotes([]);
        setActiveNoteId(null);
        setDraftContent('');
        setSaveStatus('idle');
        draftStateRef.current.noteId = null;
        draftStateRef.current.content = '';
        draftStateRef.current.lastSavedContent = '';
      }
    }
  }, [authLoading, isSignedInAccount, user?.id, refreshNotes]);

  const persistNoteContent = useCallback(async (noteId: string, contentToSave: string) => {
    const seq = ++saveSeqRef.current;
    setSaveStatus('saving');
    setSaveErrorText(null);
    try {
      const updated = await updateUserNoteContent(noteId, contentToSave);
      setNotes((prev) =>
        prev
          .map((item) => (item.id === updated.id ? updated : item))
          .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      );

      // Update saved baseline only if it matches what we persisted
      draftStateRef.current.lastSavedContent = contentToSave;

      if (seq === saveSeqRef.current) {
        setSaveStatus('saved');
        setLastSavedAtText(
          new Intl.DateTimeFormat('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }).format(new Date())
        );
      }
    } catch (err) {
      if (seq === saveSeqRef.current) {
        setSaveStatus('error');
        setSaveErrorText(formatNotesError(err));
      }
    }
  }, []);

  const flushPendingSave = useCallback(async () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const { noteId, content, lastSavedContent } = draftStateRef.current;
    if (!noteId || content === lastSavedContent) return;
    await persistNoteContent(noteId, content);
  }, [persistNoteContent]);

  useEffect(() => {
    registerFlushHandler?.(flushPendingSave);
  }, [registerFlushHandler, flushPendingSave]);

  // Flush unsaved edits cleanly on tab hide, pagehide, or unmount
  useEffect(() => {
    const flushViaKeepalive = () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      const { noteId, content, lastSavedContent, userId, accessToken } = draftStateRef.current;
      if (noteId && userId && accessToken && content !== lastSavedContent) {
        flushNoteContentKeepalive(noteId, userId, accessToken, content);
        draftStateRef.current.lastSavedContent = content;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushViaKeepalive();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', flushViaKeepalive);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', flushViaKeepalive);
      void flushPendingSave();
    };
  }, [flushPendingSave]);

  const handleOpenNote = async (note: UserNote) => {
    await flushPendingSave();
    setActionError(null);
    setSaveErrorText(null);
    setRenamingNoteId(null);

    setActiveNoteId(note.id);
    setDraftContent(note.content);
    setSaveStatus('idle');
    setLastSavedAtText(null);
    draftStateRef.current.noteId = note.id;
    draftStateRef.current.content = note.content;
    draftStateRef.current.lastSavedContent = note.content;
  };

  const handleBackToList = async () => {
    await flushPendingSave();
    setActiveNoteId(null);
    setRenamingNoteId(null);
    setSaveStatus('idle');
    draftStateRef.current.noteId = null;
    draftStateRef.current.content = '';
    draftStateRef.current.lastSavedContent = '';
  };

  const handleContentChange = (nextContent: string) => {
    if (!activeNoteId) return;
    setDraftContent(nextContent);
    draftStateRef.current.content = nextContent;

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    if (nextContent === draftStateRef.current.lastSavedContent) {
      setSaveStatus('saved');
      return;
    }

    setSaveStatus('pending');
    const targetId = activeNoteId;
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void persistNoteContent(targetId, nextContent);
    }, AUTOSAVE_DEBOUNCE_MS);
  };

  const handleCreateNote = async (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setActionError('Vui lòng nhập tên sổ ghi chú.');
      return;
    }
    setCreatingNote(true);
    try {
      const created = await createUserNote(trimmed);
      setNotes((prev) => [created, ...prev]);
      setNewTitle('');
      setShowCreateForm(false);
      await handleOpenNote(created);
    } catch (err) {
      setActionError(formatNotesError(err));
    } finally {
      setCreatingNote(false);
    }
  };

  const startRename = (note: UserNote) => {
    setActionError(null);
    setRenamingNoteId(note.id);
    setRenameTitleInput(note.title);
  };

  const handleConfirmRename = async (e: FormEvent) => {
    e.preventDefault();
    if (!renamingNoteId) return;
    const trimmed = renameTitleInput.trim();
    if (!trimmed) {
      setActionError('Tên sổ ghi chú không được để trống.');
      return;
    }
    setSavingRename(true);
    setActionError(null);
    try {
      const updated = await renameUserNote(renamingNoteId, trimmed);
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      setRenamingNoteId(null);
    } catch (err) {
      setActionError(formatNotesError(err));
    } finally {
      setSavingRename(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingNote(true);
    setActionError(null);
    try {
      if (debounceTimerRef.current !== null && activeNoteId === deleteTarget.id) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      await deleteUserNote(deleteTarget.id);
      setNotes((prev) => prev.filter((n) => n.id !== deleteTarget.id));
      if (activeNoteId === deleteTarget.id) {
        setActiveNoteId(null);
        setDraftContent('');
        draftStateRef.current.noteId = null;
        draftStateRef.current.content = '';
        draftStateRef.current.lastSavedContent = '';
      }
      setDeleteTarget(null);
    } catch (err) {
      setActionError(formatNotesError(err));
    } finally {
      setDeletingNote(false);
    }
  };

  const handleSignOut = async () => {
    await flushPendingSave();
    await signOutAccount();
  };

  // ============================================================================
  // Render States
  // ============================================================================

  if (!isSupabaseConfigured) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <CloudOff className="h-9 w-9 text-stone-400" />
        <p className="mt-3 text-sm font-bold text-stone-800">Chưa kết nối cơ sở dữ liệu</p>
        <p className="mt-1 text-xs leading-relaxed text-stone-500">
          Vui lòng cấu hình biến môi trường Supabase để lưu và đồng bộ sổ ghi chú cá nhân.
        </p>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        <p className="mt-2 text-xs font-medium text-stone-500">Đang kiểm tra tài khoản...</p>
      </div>
    );
  }

  if (!isSignedInAccount) {
    return (
      <div className="flex-1 overflow-y-auto px-5 py-5">
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-800">
            <NotebookPen className="h-4 w-4 shrink-0" />
            <span>Đồng bộ sổ ghi chú đa thiết bị</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
            Đăng nhập bằng tài khoản của bạn để tạo sổ ghi chú tiếng Nhật, tự động lưu vào database
            và giữ nguyên dữ liệu trên mọi thiết bị.
          </p>
        </div>

        <div className="mt-5">
          <AccountAuthCard compact />
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-white">
      {/* Signed-in account bar */}
      <div className="flex items-center justify-between gap-2 border-b border-stone-100 bg-stone-50/70 px-5 py-2 text-xs text-stone-600">
        <span className="truncate font-medium" title={user?.email ?? ''}>
          Tài khoản: <strong className="text-stone-800">{user?.email}</strong>
        </span>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 cursor-pointer"
        >
          <LogOut className="h-3 w-3" />
          <span>Đăng xuất</span>
        </button>
      </div>

      {/* Inline errors */}
      {(loadError || actionError) && (
        <div className="mx-5 mt-3 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          <span>{loadError ?? actionError}</span>
          {loadError && (
            <button
              type="button"
              onClick={refreshNotes}
              className="shrink-0 underline hover:text-rose-900 cursor-pointer"
            >
              Thử lại
            </button>
          )}
        </div>
      )}

      {/* Editor View vs Notebook List View */}
      {activeNote ? (
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Editor Toolbar */}
          <div className="border-b border-stone-200 px-5 py-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleBackToList}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Danh sách sổ</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startRename(activeNote)}
                  title="Đổi tên sổ"
                  className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(activeNote)}
                  title="Xóa sổ ghi chú"
                  className="rounded-lg p-1.5 text-stone-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Note Title or Inline Rename */}
            {renamingNoteId === activeNote.id ? (
              <form onSubmit={handleConfirmRename} className="mt-2.5 flex items-center gap-1.5">
                <input
                  type="text"
                  autoFocus
                  maxLength={120}
                  value={renameTitleInput}
                  onChange={(e) => setRenameTitleInput(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="submit"
                  disabled={savingRename}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                  aria-label="Lưu tên mới"
                >
                  {savingRename ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setRenamingNoteId(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-100 cursor-pointer"
                  aria-label="Hủy đổi tên"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <h3 className="mt-2.5 truncate text-base font-bold text-stone-900">{activeNote.title}</h3>
            )}

            {/* Auto-save status indicator */}
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5">
                {saveStatus === 'saving' && (
                  <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Đang lưu...</span>
                  </span>
                )}
                {saveStatus === 'pending' && (
                  <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <span>Đang chờ lưu...</span>
                  </span>
                )}
                {saveStatus === 'saved' && (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Đã lưu{lastSavedAtText ? ` (${lastSavedAtText})` : ''}</span>
                  </span>
                )}
                {saveStatus === 'error' && (
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Lưu thất bại</span>
                  </span>
                )}
                {saveStatus === 'idle' && (
                  <span className="text-stone-400">
                    Tự động lưu · Cập nhật {formatShortTime(activeNote.updated_at)}
                  </span>
                )}
              </div>

              {saveStatus === 'error' && (
                <button
                  type="button"
                  onClick={() => void persistNoteContent(activeNote.id, draftContent)}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Thử lại</span>
                </button>
              )}
            </div>

            {saveStatus === 'error' && saveErrorText && (
              <p className="mt-1 text-[11px] text-rose-600">{saveErrorText}</p>
            )}
          </div>

          {/* Note Content Editor */}
          <div className="flex flex-1 flex-col p-4">
            <textarea
              value={draftContent}
              onChange={(e) => handleContentChange(e.target.value)}
              placeholder="Ghi chú mẫu ngữ pháp, nghĩa tiếng Việt, ví dụ câu hoặc mẹo làm bài N3 của riêng bạn... Nội dung sẽ được tự động lưu."
              className="font-jp h-full w-full flex-1 resize-none rounded-2xl border border-stone-200 bg-stone-50/60 p-4 text-sm leading-relaxed text-stone-900 placeholder:font-sans placeholder:text-stone-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Notebook List Header & Create Button */}
          <div className="border-b border-stone-100 px-5 py-3.5">
            {showCreateForm ? (
              <form onSubmit={handleCreateNote} className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Tên sổ ghi chú mới
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    maxLength={120}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ví dụ: Ngữ pháp dễ nhầm Tuần 4..."
                    className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false);
                      setNewTitle('');
                      setActionError(null);
                    }}
                    className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={creatingNote || !newTitle.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    {creatingNote && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Tạo sổ</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-stone-500">
                  {notes.length} sổ ghi chú cá nhân
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(true);
                    setActionError(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tạo sổ mới</span>
                </button>
              </div>
            )}
          </div>

          {/* Notebook List Body */}
          <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
            {loadingNotes ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                <p className="mt-2 text-xs font-medium text-stone-500">Đang tải sổ ghi chú...</p>
              </div>
            ) : notes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-200 p-6 text-center">
                <NotebookPen className="mx-auto h-8 w-8 text-stone-300" />
                <p className="mt-2.5 text-sm font-semibold text-stone-700">
                  Chưa có sổ ghi chú nào
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-500">
                  Tạo sổ ghi chú đầu tiên để lưu lại mẫu câu, từ vựng hoặc lưu ý ngữ pháp JLPT N3.
                </p>
                {!showCreateForm && (
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(true)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tạo sổ ghi chú mới</span>
                  </button>
                )}
              </div>
            ) : (
              notes.map((note) => {
                const isRenaming = renamingNoteId === note.id;
                const preview = note.content.trim().split('\n')[0] ?? '';

                return (
                  <div
                    key={note.id}
                    className="group rounded-2xl border border-stone-200 bg-white p-3.5 transition-all hover:border-indigo-300 hover:shadow-2xs"
                  >
                    {isRenaming ? (
                      <form onSubmit={handleConfirmRename} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          autoFocus
                          maxLength={120}
                          value={renameTitleInput}
                          onChange={(e) => setRenameTitleInput(e.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-indigo-400 px-2.5 py-1 text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                        <button
                          type="submit"
                          disabled={savingRename}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                          aria-label="Lưu tên sổ"
                        >
                          {savingRename ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingNoteId(null)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-100 cursor-pointer"
                          aria-label="Hủy"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => void handleOpenNote(note)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <p className="truncate text-sm font-bold text-stone-900 group-hover:text-indigo-700">
                            {note.title}
                          </p>
                          <p className="font-jp mt-0.5 truncate text-xs text-stone-500">
                            {preview || 'Chưa có nội dung — nhấn để viết...'}
                          </p>
                          <p className="mt-1.5 text-[11px] text-stone-400">
                            Cập nhật: {formatShortTime(note.updated_at)}
                          </p>
                        </button>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => startRename(note)}
                            title="Đổi tên"
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(note)}
                            title="Xóa sổ"
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-5 shadow-xl">
            <h4 className="text-base font-bold text-stone-900">Xác nhận xóa sổ ghi chú</h4>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              Bạn có chắc chắn muốn xóa sổ{' '}
              <strong className="text-stone-900">«{deleteTarget.title}»</strong>? Toàn bộ nội dung
              trong sổ sẽ bị xóa vĩnh viễn.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingNote}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deletingNote}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {deletingNote && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Xóa sổ</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
