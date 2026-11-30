import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Search,
  X,
} from 'lucide-react';
import type { GrammarPoint } from '../../types/grammar';

interface TheoryPanelProps {
  lessonTitle: string;
  grammarPoints: GrammarPoint[];
  highlightedGrammarId: string | null;
  activeQuestionGrammarIds: string[];
  onClose: () => void;
}

export function TheoryPanel({
  lessonTitle,
  grammarPoints,
  highlightedGrammarId,
  activeQuestionGrammarIds,
  onClose,
}: TheoryPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (highlightedGrammarId) {
      init[highlightedGrammarId] = true;
    } else if (activeQuestionGrammarIds[0]) {
      init[activeQuestionGrammarIds[0]] = true;
    } else if (grammarPoints[0]) {
      init[grammarPoints[0].id] = true;
    }
    return init;
  });

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!highlightedGrammarId) return;
    setSearchQuery('');
    setExpandedIds((prev) => ({ ...prev, [highlightedGrammarId]: true }));
    const timer = setTimeout(() => {
      cardRefs.current[highlightedGrammarId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 60);
    return () => clearTimeout(timer);
  }, [highlightedGrammarId]);

  const filteredPoints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return grammarPoints;
    return grammarPoints.filter(
      (g) =>
        g.pattern.toLowerCase().includes(q) ||
        g.meaning.toLowerCase().includes(q) ||
        g.usage.toLowerCase().includes(q) ||
        g.connections.some((c) => c.toLowerCase().includes(q))
    );
  }, [grammarPoints, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Lý thuyết tích hợp</span>
          </div>
          <h2 className="mt-0.5 truncate text-sm font-bold text-stone-900">{lessonTitle}</h2>
          <p className="text-xs text-stone-500">{grammarPoints.length} mẫu ngữ pháp trong bài</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng phần lý thuyết"
          className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Search */}
      <div className="border-b border-stone-100 px-5 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mẫu ngữ pháp, nghĩa, cách chia..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {/* Grammar Accordion List */}
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {filteredPoints.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 p-6 text-center text-sm text-stone-500">
            Không tìm thấy mẫu ngữ pháp phù hợp.
          </div>
        ) : (
          filteredPoints.map((g) => {
            const isExpanded = Boolean(expandedIds[g.id]);
            const isRelatedToCurrent = activeQuestionGrammarIds.includes(g.id);
            const isHighlighted = highlightedGrammarId === g.id;

            return (
              <div
                key={g.id}
                ref={(el) => {
                  cardRefs.current[g.id] = el;
                }}
                className={`overflow-hidden rounded-2xl border transition-all ${
                  isHighlighted
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20'
                    : isRelatedToCurrent
                      ? 'border-indigo-200 bg-white'
                      : 'border-stone-200 bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(g.id)}
                  className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-stone-50/80 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-jp text-base font-bold text-stone-900">
                        {g.pattern}
                      </span>
                      {isRelatedToCurrent && (
                        <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                          Liên quan câu đang làm
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">{g.meaning}</p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="mt-1 h-4 w-4 shrink-0 text-stone-400" />
                  ) : (
                    <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-stone-400" />
                  )}
                </button>

                {isExpanded && (
                  <div className="space-y-3.5 border-t border-stone-100 px-4 py-4 text-sm">
                    {/* Connections */}
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                        Cách kết hợp (接続)
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {g.connections.map((conn, idx) => (
                          <span
                            key={idx}
                            className="font-jp rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-800"
                          >
                            {conn}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Usage */}
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                        Cách sử dụng
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-stone-700 sm:text-sm">
                        {g.usage}
                      </p>
                    </div>

                    {/* Examples */}
                    {g.examples.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                          Ví dụ
                        </p>
                        <ul className="mt-1.5 space-y-2">
                          {g.examples.map((ex, idx) => (
                            <li
                              key={idx}
                              className="rounded-xl border border-stone-100 bg-stone-50/70 p-2.5"
                            >
                              <p className="font-jp text-sm font-medium text-stone-900">
                                {ex.jp}
                              </p>
                              {ex.furigana && (
                                <p className="font-jp mt-0.5 text-[11px] text-stone-500">
                                  {ex.furigana}
                                </p>
                              )}
                              <p className="mt-1 text-xs text-stone-600">{ex.vi}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Notes */}
                    {g.notes.length > 0 && (
                      <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Lưu ý & Dễ nhầm lẫn
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-amber-950">
                          {g.notes.map((note, idx) => (
                            <li key={idx}>• {note}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
