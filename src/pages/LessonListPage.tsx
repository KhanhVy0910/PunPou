import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Filter,
  Layers,
  Play,
  Search,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ALL_GRAMMAR_POINTS,
  ALL_QUESTIONS,
  GRAMMAR_BY_ID,
  LESSONS,
  getQuestionCountForLesson,
} from '../data';
import { fetchQuestionBank } from '../services/questionBankService';
import { loadAllProgress } from '../storage/progressStorage';
import type { CurriculumId, Lesson } from '../types/grammar';
import type { LessonStatus } from '../types/practice';
import { LessonCard } from '../components/lessons/LessonCard';

type CurriculumFilter = 'all' | CurriculumId;
type StatusFilter = 'all' | LessonStatus;

export function LessonListPage() {
  const [progressMap] = useState(() => loadAllProgress());
  const [curriculumFilter, setCurriculumFilter] = useState<CurriculumFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lessonQuestionCounts, setLessonQuestionCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(LESSONS.map((l) => [l.id, getQuestionCountForLesson(l)]))
  );

  useEffect(() => {
    let active = true;
    void fetchQuestionBank().then((snap) => {
      if (!active || !snap.fromDatabase) return;
      const counts: Record<string, number> = {};
      for (const l of LESSONS) {
        const unionIds = new Set([...l.questionIds, ...(snap.lessonQuestionIdsMap[l.id] ?? [])]);
        counts[l.id] = unionIds.size;
      }
      setLessonQuestionCounts(counts);
    });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let totalChecked = 0;
    let totalCorrect = 0;

    for (const lesson of LESSONS) {
      const p = progressMap[lesson.id];
      if (!p) continue;
      if (p.status === 'completed') completed += 1;
      if (p.status === 'in_progress') inProgress += 1;
      totalChecked += p.checkedCount;
      totalCorrect += p.correctCount;
    }

    const overallAccuracy =
      totalChecked > 0 ? Math.round((totalCorrect / totalChecked) * 100) : null;

    return {
      totalLessons: LESSONS.length,
      totalGrammar: ALL_GRAMMAR_POINTS.length,
      totalQuestions: ALL_QUESTIONS.length,
      completed,
      inProgress,
      overallAccuracy,
    };
  }, [progressMap]);

  const mostRecentInProgress = useMemo(() => {
    const candidates = Object.values(progressMap)
      .filter((p) => p.status === 'in_progress')
      .sort((a, b) => b.updatedAt - a.updatedAt);
    if (candidates.length === 0) return null;
    const lesson = LESSONS.find((l) => l.id === candidates[0].lessonId);
    return lesson ? { lesson, progress: candidates[0] } : null;
  }, [progressMap]);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LESSONS.filter((lesson) => {
      if (curriculumFilter !== 'all' && lesson.curriculum !== curriculumFilter) {
        return false;
      }
      const status: LessonStatus = progressMap[lesson.id]?.status ?? 'not_started';
      if (statusFilter !== 'all' && status !== statusFilter) {
        return false;
      }
      if (!q) return true;

      const grammarText = lesson.grammarIds
        .map((id) => {
          const g = GRAMMAR_BY_ID[id];
          return g ? `${g.pattern} ${g.meaning}` : '';
        })
        .join(' ')
        .toLowerCase();

      return (
        lesson.title.toLowerCase().includes(q) ||
        (lesson.japaneseTitle?.toLowerCase().includes(q) ?? false) ||
        lesson.description.toLowerCase().includes(q) ||
        lesson.sectionGroup.toLowerCase().includes(q) ||
        grammarText.includes(q)
      );
    });
  }, [curriculumFilter, statusFilter, searchQuery, progressMap]);

  const groupedLessons = useMemo(() => {
    const groups: { key: string; curriculumLabel: string; sectionGroup: string; lessons: Lesson[] }[] = [];
    const map = new Map<string, number>();

    for (const lesson of filteredLessons) {
      const key = `${lesson.curriculum}::${lesson.sectionGroup}`;
      const existingIdx = map.get(key);
      if (existingIdx !== undefined) {
        groups[existingIdx].lessons.push(lesson);
      } else {
        map.set(key, groups.length);
        groups.push({
          key,
          curriculumLabel: lesson.curriculumLabel,
          sectionGroup: lesson.sectionGroup,
          lessons: [lesson],
        });
      }
    }
    return groups;
  }, [filteredLessons]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Hero & Stats */}
      <section className="mb-8 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Luyện tập theo bài · Giáo trình N3 chuẩn hóa</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Luyện tập ngữ pháp JLPT N3
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 sm:text-base">
              Hệ thống bài học trích xuất đầy đủ từ tài liệu{' '}
              <span className="font-medium text-stone-800">Shin Kanzen Master N3</span> và{' '}
              <span className="font-medium text-stone-800">Nihongo Sou Matome N3</span>, tích hợp lý
              thuyết tra cứu ngay trong lúc làm bài với hai dạng chuẩn đề thi:{' '}
              <span className="font-jp font-medium text-stone-800">文の文法1</span> và{' '}
              <span className="font-jp font-medium text-stone-800">文の文法2 (★)</span>.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 lg:min-w-[290px]">
            <div className="rounded-2xl border border-stone-100 bg-stone-50/70 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                <span>Tổng bài học</span>
              </div>
              <p className="mt-1 text-xl font-bold text-stone-900">{stats.totalLessons} bài</p>
            </div>

            <div className="rounded-2xl border border-stone-100 bg-stone-50/70 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                <span>Mẫu ngữ pháp</span>
              </div>
              <p className="mt-1 text-xl font-bold text-stone-900">{stats.totalGrammar} mẫu</p>
            </div>

            <div className="rounded-2xl border border-stone-100 bg-stone-50/70 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Hoàn thành</span>
              </div>
              <p className="mt-1 text-xl font-bold text-stone-900">
                {stats.completed}/{stats.totalLessons}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-100 bg-stone-50/70 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Target className="h-3.5 w-3.5 text-amber-600" />
                <span>Độ chính xác</span>
              </div>
              <p className="mt-1 text-xl font-bold text-stone-900">
                {stats.overallAccuracy !== null ? `${stats.overallAccuracy}%` : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Resume in-progress lesson banner */}
        {mostRecentInProgress && (
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Play className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-700">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Bài học đang làm dở</span>
                  <span className="text-indigo-400">•</span>
                  <span>
                    Đã kiểm tra {mostRecentInProgress.progress.checkedCount}/
                    {mostRecentInProgress.progress.totalQuestions} câu
                  </span>
                </div>
                <p className="mt-0.5 text-sm font-semibold text-stone-900">
                  {mostRecentInProgress.lesson.title}
                </p>
              </div>
            </div>
            <Link
              to={`/lessons/${mostRecentInProgress.lesson.id}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <span>Tiếp tục bài đang học</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

      {/* Filter & Search Bar */}
      <section className="mb-8 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Curriculum Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Tất cả giáo trình' },
                { id: 'shin-kanzen', label: 'Shin Kanzen Master N3 (6 bài)' },
                { id: 'sou-matome', label: 'Nihongo Sou Matome N3 (32 bài)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurriculumFilter(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  curriculumFilter === tab.id
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên bài hoặc mẫu ngữ pháp..."
              className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-10 pr-4 text-sm text-stone-900 placeholder:text-stone-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 mr-1">
            <Filter className="h-3.5 w-3.5" />
            Trạng thái:
          </span>
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'not_started', label: 'Chưa học' },
              { id: 'in_progress', label: 'Đang học' },
              { id: 'completed', label: 'Đã hoàn thành' },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === pill.id
                  ? 'bg-indigo-100 text-indigo-800 ring-1 ring-inset ring-indigo-300'
                  : 'bg-white text-stone-600 ring-1 ring-inset ring-stone-200 hover:bg-stone-100'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </section>

      {/* Grouped Lessons Grid */}
      {groupedLessons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-stone-700">
            Không tìm thấy bài học phù hợp với bộ lọc hiện tại
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Hãy thử xóa từ khóa tìm kiếm hoặc chuyển sang trạng thái Tất cả.
          </p>
          <button
            type="button"
            onClick={() => {
              setCurriculumFilter('all');
              setStatusFilter('all');
              setSearchQuery('');
            }}
            className="mt-4 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedLessons.map((group) => (
            <section key={group.key}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-jp text-lg font-bold text-stone-900">{group.sectionGroup}</h2>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                    {group.curriculumLabel}
                  </span>
                </div>
                <span className="text-xs font-medium text-stone-500">
                  {group.lessons.length} bài học
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {group.lessons.map((lesson) => (
                  <LessonCard
                    key={lesson.id}
                    lesson={lesson}
                    progress={progressMap[lesson.id]}
                    totalQuestionsCount={lessonQuestionCounts[lesson.id]}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
