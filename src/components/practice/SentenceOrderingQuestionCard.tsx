import { useState, type DragEvent } from 'react';
import { Check, Eye, EyeOff, GripVertical, RotateCcw, Star, X } from 'lucide-react';
import type { SentenceOrderingQuestion } from '../../types/grammar';
import type { PublicPkQuestion } from '../../types/pk';

interface SentenceOrderingQuestionCardProps {
  question: SentenceOrderingQuestion | Extract<PublicPkQuestion, { type: 'sentence-ordering' }>;
  slotOrder: [string | null, string | null, string | null, string | null];
  isChecked: boolean;
  /** Optional server-revealed order used in PK mode */
  revealedCorrectOrder?: [string, string, string, string] | null;
  onChangeOrder: (next: [string | null, string | null, string | null, string | null]) => void;
}

type DragSource =
  | { kind: 'bank'; chunkId: string }
  | { kind: 'slot'; slotIndex: number; chunkId: string };

export function SentenceOrderingQuestionCard({
  question,
  slotOrder,
  isChecked,
  revealedCorrectOrder,
  onChangeOrder,
}: SentenceOrderingQuestionCardProps) {
  const [showFurigana, setShowFurigana] = useState(false);
  const [activeTargetSlot, setActiveTargetSlot] = useState<number | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [dragSource, setDragSource] = useState<DragSource | null>(null);

  const chunkById = Object.fromEntries(question.chunks.map((c) => [c.id, c]));
  const usedChunkIds = new Set(slotOrder.filter((id): id is string => id !== null));

  const handleBankChunkClick = (chunkId: string) => {
    if (isChecked || usedChunkIds.has(chunkId)) return;

    const next: [string | null, string | null, string | null, string | null] = [...slotOrder];
    if (activeTargetSlot !== null && next[activeTargetSlot] === null) {
      next[activeTargetSlot] = chunkId;
      setActiveTargetSlot(null);
    } else {
      const firstEmpty = next.findIndex((item) => item === null);
      if (firstEmpty !== -1) {
        next[firstEmpty] = chunkId;
      }
    }
    onChangeOrder(next);
  };

  const handleSlotClick = (slotIdx: number) => {
    if (isChecked) return;
    const current = slotOrder[slotIdx];
    if (current !== null) {
      // Remove chunk back to bank
      const next: [string | null, string | null, string | null, string | null] = [...slotOrder];
      next[slotIdx] = null;
      onChangeOrder(next);
      setActiveTargetSlot(slotIdx);
    } else {
      setActiveTargetSlot((prev) => (prev === slotIdx ? null : slotIdx));
    }
  };

  const handleClearAll = () => {
    if (isChecked) return;
    onChangeOrder([null, null, null, null]);
    setActiveTargetSlot(null);
  };

  const handleDragStartFromBank = (e: DragEvent<HTMLButtonElement>, chunkId: string) => {
    if (isChecked) return;
    setDragSource({ kind: 'bank', chunkId });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', chunkId);
  };

  const handleDragStartFromSlot = (
    e: DragEvent<HTMLButtonElement>,
    slotIndex: number,
    chunkId: string
  ) => {
    if (isChecked) return;
    setDragSource({ kind: 'slot', slotIndex, chunkId });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', chunkId);
  };

  const handleDropOnSlot = (e: DragEvent<HTMLButtonElement>, targetIdx: number) => {
    e.preventDefault();
    setDragOverSlot(null);
    if (isChecked || !dragSource) return;

    const next: [string | null, string | null, string | null, string | null] = [...slotOrder];

    if (dragSource.kind === 'bank') {
      const existingIndex = next.findIndex((id) => id === dragSource.chunkId);
      if (existingIndex !== -1) {
        next[existingIndex] = null;
      }
      next[targetIdx] = dragSource.chunkId;
    } else if (dragSource.kind === 'slot') {
      const sourceIdx = dragSource.slotIndex;
      if (sourceIdx === targetIdx) return;
      const temp = next[targetIdx];
      next[targetIdx] = next[sourceIdx];
      next[sourceIdx] = temp;
    }

    setDragSource(null);
    setActiveTargetSlot(null);
    onChangeOrder(next);
  };

  const effectiveCorrectOrder: [string, string, string, string] | null =
    revealedCorrectOrder !== undefined
      ? revealedCorrectOrder
      : 'correctOrder' in question
        ? question.correctOrder
        : null;

  const starChunkId = effectiveCorrectOrder ? effectiveCorrectOrder[question.starIndex] : null;
  const starChunk = starChunkId ? chunkById[starChunkId] : null;
  const isAllCorrect =
    effectiveCorrectOrder !== null &&
    effectiveCorrectOrder.every((id, i) => slotOrder[i] === id);

  const examNumber = 'examNumber' in question ? question.examNumber : undefined;
  const questionNumber = 'questionNumber' in question ? question.questionNumber : undefined;

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200/80">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />
            <span className="font-jp">文の文法2</span>· Sắp xếp câu
          </span>
          {examNumber !== undefined && questionNumber !== undefined && (
            <span className="inline-flex items-center rounded-lg bg-stone-100 px-2 py-1 text-[11px] font-semibold text-stone-600">
              Đề {examNumber} · Câu {questionNumber}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isChecked && usedChunkIds.size > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50 hover:text-stone-900 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Xóa thứ tự</span>
            </button>
          )}

          {question.promptParts.furiganaPrompt && (
            <button
              type="button"
              onClick={() => setShowFurigana((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50 hover:text-stone-900 cursor-pointer"
            >
              {showFurigana ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Ẩn Furigana</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Hiện Furigana</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Sentence Prompt with 4 interactive slots */}
      <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-5 sm:p-6">
        <div className="font-jp flex flex-wrap items-center gap-y-3 text-lg leading-relaxed font-medium text-stone-900 sm:text-xl">
          {question.promptParts.before && (
            <span className="mr-2">{question.promptParts.before}</span>
          )}

          <div className="inline-flex flex-wrap items-center gap-2">
            {[0, 1, 2, 3].map((slotIdx) => {
              const chunkId = slotOrder[slotIdx];
              const chunk = chunkId ? chunkById[chunkId] : null;
              const isStar = slotIdx === question.starIndex;
              const isRevealed = isChecked && effectiveCorrectOrder !== null;
              const isSlotCorrect = isRevealed && chunkId === effectiveCorrectOrder[slotIdx];
              const isSlotWrong = isRevealed && chunkId !== effectiveCorrectOrder[slotIdx];
              const isTargetActive = !isChecked && activeTargetSlot === slotIdx;
              const isDragHovered = !isChecked && dragOverSlot === slotIdx;

              let slotClass =
                'relative inline-flex min-w-[5.5rem] items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-base font-medium transition-all select-none ';

              if (isRevealed) {
                if (isSlotCorrect) {
                  slotClass += 'border-emerald-500 bg-emerald-50 text-emerald-900';
                } else {
                  slotClass += 'border-rose-400 bg-rose-50 text-rose-900';
                }
              } else if (isChecked) {
                slotClass += 'border-indigo-300 bg-indigo-50/70 text-stone-900';
              } else if (isDragHovered) {
                slotClass += 'border-indigo-500 bg-indigo-100/80 text-indigo-900 scale-[1.02]';
              } else if (chunk) {
                slotClass += isStar
                  ? 'border-amber-400 bg-amber-50/90 text-stone-900 hover:border-amber-500 cursor-pointer shadow-xs'
                  : 'border-indigo-400 bg-white text-stone-900 hover:border-indigo-500 cursor-pointer shadow-xs';
              } else if (isTargetActive) {
                slotClass += 'border-indigo-500 border-dashed bg-indigo-50/70 text-indigo-500 cursor-pointer';
              } else {
                slotClass += isStar
                  ? 'border-amber-400 border-dashed bg-amber-50/50 text-amber-700 hover:bg-amber-50 cursor-pointer'
                  : 'border-stone-300 border-dashed bg-white/80 text-stone-400 hover:border-stone-400 cursor-pointer';
              }

              return (
                <button
                  key={slotIdx}
                  type="button"
                  disabled={isChecked}
                  draggable={!isChecked && Boolean(chunk)}
                  onDragStart={(e) => chunk && handleDragStartFromSlot(e, slotIdx, chunk.id)}
                  onDragOver={(e) => {
                    if (isChecked) return;
                    e.preventDefault();
                    setDragOverSlot(slotIdx);
                  }}
                  onDragLeave={() => setDragOverSlot(null)}
                  onDrop={(e) => handleDropOnSlot(e, slotIdx)}
                  onClick={() => handleSlotClick(slotIdx)}
                  title={
                    isChecked
                      ? undefined
                      : chunk
                        ? 'Nhấn để bỏ ra hoặc kéo để đổi chỗ'
                        : 'Nhấn để chọn vị trí này rồi nhấn cụm từ bên dưới'
                  }
                  className={slotClass}
                >
                  {isStar && (
                    <span className="inline-flex items-center justify-center rounded-md bg-amber-100 px-1 py-0.5 text-[11px] font-bold text-amber-800">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-600" />
                    </span>
                  )}

                  {chunk ? (
                    <>
                      <span className="text-xs font-bold text-stone-400">{chunk.id}.</span>
                      <span>{chunk.text}</span>
                    </>
                  ) : (
                    <span className="text-xs font-medium">
                      {isStar ? 'Vị trí ★' : `Ô ${slotIdx + 1}`}
                    </span>
                  )}

                  {isRevealed && isSlotCorrect && (
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                  {isRevealed && isSlotWrong && (
                    <X className="h-4 w-4 shrink-0 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>

          {question.promptParts.after && (
            <span className="ml-2">{question.promptParts.after}</span>
          )}
        </div>

        {showFurigana && question.promptParts.furiganaPrompt && (
          <p className="font-jp mt-3 border-t border-stone-200/80 pt-2.5 text-sm leading-relaxed text-stone-500">
            {question.promptParts.furiganaPrompt}
          </p>
        )}

        {!isChecked && (
          <p className="mt-3 text-xs text-stone-500">
            Nhấn chọn các cụm từ bên dưới theo đúng thứ tự hoặc kéo thả trực tiếp vào 4 ô trống. Nhấn
            lại vào ô đã điền để tháo ra thay đổi.
          </p>
        )}
      </div>

      {/* Bank of 4 Chunks */}
      <div>
        <div className="mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
          <span>4 cụm từ cần sắp xếp (1–4)</span>
          <span className="normal-case font-normal text-stone-400">
            Nhiệm vụ: hoàn thành câu & xác định cụm ở vị trí ★
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {question.chunks.map((chunk) => {
            const isUsed = usedChunkIds.has(chunk.id);
            const isStarAnswer =
              isChecked && effectiveCorrectOrder !== null && chunk.id === starChunkId;

            let bankClass =
              'flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ';

            if (isChecked) {
              if (isStarAnswer) {
                bankClass +=
                  'border-amber-400 bg-amber-50/90 text-amber-950 ring-1 ring-amber-400';
              } else {
                bankClass += 'border-stone-200 bg-stone-50 text-stone-500';
              }
            } else if (isUsed) {
              bankClass +=
                'border-dashed border-stone-200 bg-stone-100/70 text-stone-400 cursor-not-allowed';
            } else {
              bankClass +=
                'border-stone-200 bg-white text-stone-800 hover:border-indigo-400 hover:bg-indigo-50/40 cursor-grab active:cursor-grabbing shadow-2xs';
            }

            return (
              <button
                key={chunk.id}
                type="button"
                disabled={isChecked || isUsed}
                draggable={!isChecked && !isUsed}
                onDragStart={(e) => handleDragStartFromBank(e, chunk.id)}
                onClick={() => handleBankChunkClick(chunk.id)}
                className={bankClass}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      isStarAnswer
                        ? 'bg-amber-500 text-white'
                        : isUsed
                          ? 'bg-stone-200 text-stone-400'
                          : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {chunk.id}
                  </span>
                  <span className="font-jp text-base font-medium sm:text-lg">{chunk.text}</span>
                </div>

                {!isChecked && !isUsed && (
                  <GripVertical className="h-4 w-4 text-stone-300" />
                )}
                {isStarAnswer && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-600" />
                    Đáp án ★
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Post-check Star Position & Correct Order Highlight */}
      {isChecked && effectiveCorrectOrder !== null && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            isAllCorrect
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
              : 'border-amber-200 bg-amber-50/70 text-stone-900'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 font-semibold">
            <Star className="h-4 w-4 fill-amber-500 text-amber-600" />
            <span>
              Cụm từ nằm ở vị trí ★:{' '}
              <span className="font-jp rounded bg-amber-200/70 px-2 py-0.5 text-amber-950">
                {starChunk?.id}. {starChunk?.text}
              </span>
            </span>
          </div>
          {!isAllCorrect && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
              <span className="font-semibold text-stone-700">Thứ tự đúng:</span>
              {effectiveCorrectOrder.map((cid, idx) => {
                const c = chunkById[cid];
                const isStar = idx === question.starIndex;
                return (
                  <span key={cid} className="inline-flex items-center gap-1">
                    <span
                      className={`font-jp rounded-md px-2 py-0.5 font-medium ${
                        isStar
                          ? 'bg-amber-200 text-amber-950 ring-1 ring-amber-400'
                          : 'bg-white text-stone-800 ring-1 ring-stone-200'
                      }`}
                    >
                      {isStar ? '★ ' : ''}
                      {c.id}. {c.text}
                    </span>
                    {idx < 3 && <span className="text-stone-400">→</span>}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
