import { ArrowLeft, BookOpen, Compass, Layers, ListChecks, Sparkles, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ALL_GRAMMAR_POINTS, ALL_QUESTIONS, LESSONS } from '../data';

export function ComprehensivePracticePage() {
  const mcCount = ALL_QUESTIONS.filter((q) => q.type === 'multiple-choice').length;
  const orderingCount = ALL_QUESTIONS.filter((q) => q.type === 'sentence-ordering').length;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
          <Compass className="h-3.5 w-3.5" />
          <span>Giai đoạn tiếp theo · Kiến trúc mở rộng đã sẵn sàng</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          Luyện tập tổng hợp JLPT N3 (Comprehensive Practice)
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
          Chức năng luyện tập tổng hợp đa bài học và đề thi thử theo thời gian sẽ được kích hoạt ở
          giai đoạn tiếp theo. Hiện tại hệ thống dữ liệu và giao diện làm bài dùng chung (
          <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-800">
            PracticeSessionConfig
          </code>
          ) đã được thiết kế tách biệt để tích hợp trực tiếp từ kho dữ liệu hiện có.
        </p>

        {/* Pool Stats Ready for Phase 2 */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
              <Layers className="h-4 w-4 text-indigo-600" />
              <span>Nguồn bài học</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-stone-900">{LESSONS.length} bài</p>
            <p className="mt-1 text-xs text-stone-500">
              {ALL_GRAMMAR_POINTS.length} mẫu ngữ pháp N3 đã chuẩn hóa
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
              <ListChecks className="h-4 w-4 text-indigo-600" />
              <span>Kho câu hỏi khả dụng</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-stone-900">{ALL_QUESTIONS.length} câu</p>
            <p className="mt-1 text-xs text-stone-500">
              {mcCount} câu 文の文法1 · {orderingCount} câu 文の文法2 (★)
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <span>Chế độ dự kiến</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-stone-900">
              Trộn ngẫu nhiên · Thi thử bấm giờ · Ôn câu hay sai
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Tái sử dụng trọn vẹn trình làm bài & giải thích chi tiết
            </p>
          </div>
        </div>

        {/* Planned Modules */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-dashed border-stone-300 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-stone-800">
              <Timer className="h-4 w-4 text-stone-500" />
              <span>Đề thi thử JLPT N3 theo chuẩn thời gian</span>
            </div>
            <p className="mt-1.5 text-sm text-stone-600">
              Lấy câu hỏi phân bổ theo tỷ lệ đề thi thật (文の文法1, 文の文法2) kết hợp đếm ngược và
              chấm điểm tổng hợp.
            </p>
          </div>

          <div className="rounded-2xl border border-dashed border-stone-300 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-stone-800">
              <BookOpen className="h-4 w-4 text-stone-500" />
              <span>Ôn tập tùy chọn theo nhóm ngữ pháp dễ nhầm</span>
            </div>
            <p className="mt-1.5 text-sm text-stone-600">
              Lọc theo cụm tuần hoặc các nhóm mẫu hay gây nhầm lẫn (ví dụ: ために vs ように, わけ vs
              はず, に対して vs にとって).
            </p>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-stone-100 pt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại Luyện tập theo bài</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
