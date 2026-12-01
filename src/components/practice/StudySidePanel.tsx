import { useRef } from 'react';
import { BookOpen, NotebookPen, X } from 'lucide-react';
import type { GrammarPoint } from '../../types/grammar';
import { NotesPanel } from './NotesPanel';
import { TheoryPanel } from './TheoryPanel';

export type StudySideTab = 'theory' | 'notes';

interface StudySidePanelProps {
  activeTab: StudySideTab;
  onTabChange: (tab: StudySideTab) => void;
  onClose: () => void;
  lessonTitle: string;
  grammarPoints: GrammarPoint[];
  highlightedGrammarId: string | null;
  activeQuestionGrammarIds: string[];
}

export function StudySidePanel({
  activeTab,
  onTabChange,
  onClose,
  lessonTitle,
  grammarPoints,
  highlightedGrammarId,
  activeQuestionGrammarIds,
}: StudySidePanelProps) {
  const flushNotesRef = useRef<(() => Promise<void>) | null>(null);

  const handleSelectTab = async (nextTab: StudySideTab) => {
    if (nextTab === activeTab) return;
    if (activeTab === 'notes' && flushNotesRef.current) {
      await flushNotesRef.current();
    }
    onTabChange(nextTab);
  };

  const handleClosePanel = async () => {
    if (flushNotesRef.current) {
      await flushNotesRef.current();
    }
    onClose();
  };

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Shared Side-Panel Tab Header */}
      <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-stone-50/70 px-3 py-2">
        <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-stone-200/70 p-1">
          <button
            type="button"
            onClick={() => void handleSelectTab('theory')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
              activeTab === 'theory'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Lý thuyết</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSelectTab('notes')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
              activeTab === 'notes'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <NotebookPen className="h-4 w-4" />
            <span>Ghi chú (Notes)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => void handleClosePanel()}
          aria-label="Thu gọn bảng phụ"
          className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-700 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tab Content (keep mounted or flush before switching so Theory & Notes stay completely isolated & responsive) */}
      <div className={activeTab === 'theory' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
        <TheoryPanel
          lessonTitle={lessonTitle}
          grammarPoints={grammarPoints}
          highlightedGrammarId={highlightedGrammarId}
          activeQuestionGrammarIds={activeQuestionGrammarIds}
          onClose={() => void handleClosePanel()}
        />
      </div>

      <div className={activeTab === 'notes' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
        <NotesPanel
          registerFlushHandler={(fn) => {
            flushNotesRef.current = fn;
          }}
        />
      </div>
    </div>
  );
}
