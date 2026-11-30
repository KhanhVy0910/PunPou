import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { GRAMMAR_BY_ID } from '../../data';
import type { GrammarQuestion } from '../../types/grammar';

interface ExplanationPanelProps {
  question: GrammarQuestion;
  isCorrect: boolean;
  onOpenTheory: (grammarId?: string) => void;
}

export function ExplanationPanel({
  question,
  isCorrect,
  onOpenTheory,
}: ExplanationPanelProps) {
  const { explanation } = question;
  const linkedGrammar = question.grammarIds
    .map((id) => GRAMMAR_BY_ID[id])
    .filter(Boolean);

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs">
      {/* Status Banner */}
      <div
        className={`flex flex-col gap-2 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
          isCorrect
            ? 'border-emerald-200 bg-emerald-50/90'
            : 'border-rose-200 bg-rose-50/90'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {isCorrect ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
          )}
          <div>
            <p
              className={`text-sm font-bold ${
                isCorrect ? 'text-emerald-900' : 'text-rose-900'
              }`}
            >
              {isCorrect ? 'Chính xác!' : 'Chưa chính xác'}
            </p>
            <p className="text-xs font-medium text-stone-700 sm:text-sm">
              Đáp án đúng:{' '}
              <span className="font-jp font-bold text-stone-950">
                {explanation.correctAnswerSummary}
              </span>
            </p>
          </div>
        </div>

        {linkedGrammar.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {linkedGrammar.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onOpenTheory(g.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 transition-colors hover:bg-indigo-50 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span className="font-jp">{g.pattern}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {/* 2, 3, 4: Full Japanese sentence, Furigana & Vietnamese translation */}
        <div className="rounded-xl border border-stone-200/90 bg-stone-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Câu hoàn chỉnh & Nghĩa tiếng Việt
          </p>
          <p className="font-jp mt-1.5 text-lg font-semibold leading-relaxed text-stone-900">
            {explanation.fullSentenceJp}
          </p>
          {explanation.fullSentenceFurigana && (
            <p className="font-jp mt-1 text-xs leading-relaxed text-stone-500">
              {explanation.fullSentenceFurigana}
            </p>
          )}
          <p className="mt-2.5 border-t border-stone-200/80 pt-2.5 text-sm font-medium text-stone-700">
            {explanation.translationVi}
          </p>
        </div>

        {/* 5: Grammar Structure Analysis */}
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Phân tích cấu trúc ngữ pháp
          </h4>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-800">
            {explanation.grammarAnalysis}
          </p>
        </div>

        {/* 6: Why Correct */}
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Tại sao đáp án này đúng
          </h4>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-800">
            {explanation.whyCorrect}
          </p>
        </div>

        {/* 7: Distractor Analysis */}
        {explanation.distractorAnalysis.length > 0 && (
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700">
              <AlertCircle className="h-3.5 w-3.5" />
              Phân tích các phương án sai / lỗi dễ mắc
            </h4>
            <ul className="mt-2 space-y-2">
              {explanation.distractorAnalysis.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-stone-100 bg-stone-50/70 px-3.5 py-2.5 text-sm text-stone-700"
                >
                  <span className="font-jp font-semibold text-stone-900">{item.label}: </span>
                  <span>{item.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 8: JLPT Tip */}
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
            <Lightbulb className="h-3.5 w-3.5" />
            Mẹo nhận biết & Lưu ý khi thi JLPT N3
          </h4>
          <p className="mt-1.5 text-sm leading-relaxed text-amber-950">
            {explanation.jlptTip}
          </p>
        </div>
      </div>
    </section>
  );
}
