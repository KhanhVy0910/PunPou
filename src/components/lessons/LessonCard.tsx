import { ArrowRight, BookOpen, CheckCircle2, Circle, Clock, HelpCircle, Layers, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Lesson } from '../../types/grammar';
import type { LessonProgress, LessonStatus } from '../../types/practice';

interface LessonCardProps {
  lesson: Lesson;
  progress?: LessonProgress;
  /** Optional dynamically linked question count (curriculum + mapped 25-exam bank) */
  totalQuestionsCount?: number;
}

const STATUS_META: Record<
  LessonStatus,
  { label: string; badgeClass: string; Icon: typeof Circle }
> = {
  not_started: {
    label: 'Chưa học',
    badgeClass: 'bg-stone-100 text-stone-600 ring-stone-200',
    Icon: Circle,
  },
  in_progress: {
    label: 'Đang học',
    badgeClass: 'bg-amber-50 text-amber-700 ring-amber-200',
    Icon: Clock,
  },
  completed: {
    label: 'Đã hoàn thành',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    Icon: CheckCircle2,
  },
};

export function LessonCard({ lesson, progress, totalQuestionsCount }: LessonCardProps) {
  const status: LessonStatus = progress?.status ?? 'not_started';
  const totalQuestions = totalQuestionsCount ?? lesson.questionIds.length;
  const checkedCount = progress?.checkedCount ?? 0;
  const progressPct = totalQuestions > 0 ? Math.round((checkedCount / totalQuestions) * 100) : 0;
  const accuracy = progress?.lastAccuracy ?? progress?.bestAccuracy ?? null;

  const { label: statusLabel, badgeClass, Icon: StatusIcon } = STATUS_META[status];

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition-all hover:border-indigo-300 hover:shadow-md">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">
              Bài {String(lesson.order).padStart(2, '0')}
            </span>
            {lesson.isReviewLesson && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200">
                <Layers className="h-3 w-3" />
                Thực chiến
              </span>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeClass}`}
          >
            <StatusIcon className="h-3.5 w-3.5" />
            {statusLabel}
          </span>
        </div>

        <h3 className="text-base font-semibold leading-snug text-stone-900 group-hover:text-indigo-700 transition-colors">
          {lesson.title}
        </h3>
        {lesson.japaneseTitle && (
          <p className="font-jp mt-1 text-xs font-medium text-stone-500">{lesson.japaneseTitle}</p>
        )}
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-stone-600">
          {lesson.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-stone-400" />
            {lesson.grammarIds.length} mẫu ngữ pháp
          </span>
          <span className="inline-flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5 text-stone-400" />
            {totalQuestions} câu hỏi
          </span>
        </div>
      </div>

      <div className="mt-5 border-t border-stone-100 pt-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-stone-600">
            Tiến độ: {checkedCount}/{totalQuestions} câu ({progressPct}%)
          </span>
          {accuracy !== null ? (
            <span
              className={`font-semibold ${
                accuracy >= 80
                  ? 'text-emerald-600'
                  : accuracy >= 50
                    ? 'text-amber-600'
                    : 'text-rose-600'
              }`}
            >
              Đúng {accuracy}%
            </span>
          ) : (
            <span className="text-stone-400">Chưa có điểm</span>
          )}
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              status === 'completed'
                ? 'bg-emerald-500'
                : status === 'in_progress'
                  ? 'bg-indigo-500'
                  : 'bg-stone-300'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-stone-400">{lesson.curriculumLabel}</span>
          <Link
            to={`/lessons/${lesson.id}`}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              status === 'in_progress'
                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                : status === 'completed'
                  ? 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            }`}
          >
            {status === 'in_progress' ? (
              <>
                <span>Tiếp tục học</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            ) : status === 'completed' ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Xem lại / Làm lại</span>
              </>
            ) : (
              <>
                <span>Bắt đầu học</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Link>
        </div>
      </div>
    </div>
  );
}
