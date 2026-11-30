import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Eye,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { isQuestionCorrect } from '../../storage/progressStorage';
import type { GrammarQuestion, Lesson } from '../../types/grammar';
import type { PracticeSessionState } from '../../types/practice';
import { ExplanationPanel } from './ExplanationPanel';

interface LessonSummaryViewProps {
  lesson: Lesson;
  questions: GrammarQuestion[];
  session: PracticeSessionState;
  onReviewQuestion: (index: number) => void;
  onRetry: () => void;
  onOpenTheory: (grammarId?: string) => void;
}

export function LessonSummaryView({
  lesson,
  questions,
  session,
  onReviewQuestion,
  onRetry,
  onOpenTheory,
}: LessonSummaryViewProps) {
  const [filterMode, setFilterMode] = useState<'wrong' | 'all'>('wrong');

  const evaluated = questions.map((q, idx) => {
    const isChecked = Boolean(session.checkedMap[q.id]);
    const isCorrect = isChecked && isQuestionCorrect(q, session.answers[q.id]);
    return { question: q, index: idx, isChecked, isCorrect };
  });

  const checkedItems = evaluated.filter((item) => item.isChecked);
  const correctCount = checkedItems.filter((item) => item.isCorrect).length;
  const wrongItems = evaluated.filter((item) => item.isChecked && !item.isCorrect);
  const accuracy =
    checkedItems.length > 0 ? Math.round((correctCount / checkedItems.length) * 100) : 0;

  const mcQuestions = evaluated.filter((e) => e.question.type === 'multiple-choice');
  const orderQuestions = evaluated.filter((e) => e.question.type === 'sentence-ordering');

  const visibleItems = filterMode === 'wrong' ? wrongItems : evaluated;

  return (
    <div className="space-y-6">
      {/* Result Hero Card */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <Award className="h-3.5 w-3.5" />
              <span>Tổng kết bài luyện tập</span>
            </div>
            <h2 className="mt-3 text-xl font-bold text-stone-900 sm:text-2xl">{lesson.title}</h2>
            {lesson.japaneseTitle && (
              <p className="font-jp mt-0.5 text-sm text-stone-500">{lesson.japaneseTitle}</p>
            )}
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-stone-100 bg-stone-50 px-5 py-4">
            <div className="text-center">
              <p className="text-xs font-medium text-stone-500">Tỷ lệ đúng</p>
              <p
                className={`mt-0.5 text-3xl font-extrabold ${
                  accuracy >= 80
                    ? 'text-emerald-600'
                    : accuracy >= 50
                      ? 'text-amber-600'
                      : 'text-rose-600'
                }`}
              >
                {accuracy}%
              </p>
            </div>
            <div className="h-10 w-px bg-stone-200" />
            <div className="space-y-1 text-xs font-medium">
              <div className="flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>Đúng: {correctCount} câu</span>
              </div>
              <div className="flex items-center gap-1.5 text-rose-700">
                <XCircle className="h-4 w-4" />
                <span>Sai: {wrongItems.length} câu</span>
              </div>
            </div>
          </div>
        </div>

        {/* Breakdown by type */}
        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-stone-100 pt-5 sm:grid-cols-2">
          <div className="rounded-xl bg-stone-50/80 px-4 py-3 text-sm">
            <span className="font-jp font-semibold text-stone-800">文の文法1</span>
            <span className="text-stone-500"> (Trắc nghiệm): </span>
            <span className="font-bold text-stone-900">
              {mcQuestions.filter((i) => i.isCorrect).length}/{mcQuestions.length} câu đúng
            </span>
          </div>
          <div className="rounded-xl bg-stone-50/80 px-4 py-3 text-sm">
            <span className="font-jp font-semibold text-stone-800">文の文法2</span>
            <span className="text-stone-500"> (Sắp xếp ★): </span>
            <span className="font-bold text-stone-900">
              {orderQuestions.filter((i) => i.isCorrect).length}/{orderQuestions.length} câu đúng
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Luyện tập lại bài này</span>
          </button>

          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về danh sách bài học</span>
          </Link>
        </div>
      </div>

      {/* Review List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-stone-900">
            Xem lại đáp án & giải thích chi tiết
          </h3>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterMode('wrong')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filterMode === 'wrong'
                  ? 'bg-rose-600 text-white'
                  : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
              }`}
            >
              Câu làm sai ({wrongItems.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-stone-900 text-white'
                  : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
              }`}
            >
              Tất cả ({questions.length})
            </button>
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
            <p className="mt-2 text-base font-bold text-emerald-900">
              Xuất sắc! Bạn không sai câu nào trong bài này.
            </p>
            <p className="mt-1 text-sm text-emerald-700">
              Bạn có thể chuyển sang tab «Tất cả» để ôn lại giải thích từng câu.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {visibleItems.map(({ question, index, isCorrect }) => (
              <div
                key={question.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-700">
                      Câu {index + 1}
                    </span>
                    <span className="font-jp text-xs font-medium text-stone-500">
                      {question.type === 'multiple-choice' ? '文の文法1' : '文の文法2 (★)'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onReviewQuestion(index)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50 hover:text-stone-900 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Mở lại câu này</span>
                  </button>
                </div>

                <p className="font-jp rounded-xl bg-stone-50 p-3.5 text-base font-medium text-stone-900">
                  {question.type === 'multiple-choice'
                    ? question.promptParts.before + question.promptParts.after
                    : `${question.promptParts.before} ____ ____ ★ ____ ${question.promptParts.after}`}
                </p>

                <ExplanationPanel
                  question={question}
                  isCorrect={isCorrect}
                  onOpenTheory={onOpenTheory}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
