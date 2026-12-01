import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Database,
  Flag,
  Layers,
  ListChecks,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { ExplanationPanel } from '../components/practice/ExplanationPanel';
import { LessonSummaryView } from '../components/practice/LessonSummaryView';
import { MultipleChoiceQuestionCard } from '../components/practice/MultipleChoiceQuestionCard';
import { SentenceOrderingQuestionCard } from '../components/practice/SentenceOrderingQuestionCard';
import { StudySidePanel, type StudySideTab } from '../components/practice/StudySidePanel';
import {
  ALL_GRAMMAR_POINTS,
  ALL_QUESTIONS,
  GRAMMAR_BY_ID,
  LESSONS,
  selectComprehensiveQuestions,
} from '../data';
import { fetchQuestionBank, type QuestionBankSnapshot } from '../services/questionBankService';
import {
  createEmptySession,
  isAnswerReadyToCheck,
  isQuestionCorrect,
} from '../storage/progressStorage';
import type { CurriculumId, GrammarPoint, GrammarQuestion, Lesson, QuestionType } from '../types/grammar';
import type { PracticeSessionState, UserAnswer } from '../types/practice';

type SourceFilter = 'all' | 'exam25' | 'curriculum';
type CurriculumFilter = 'all' | CurriculumId;
type TypeFilter = 'all' | QuestionType;
type LimitOption = 10 | 20 | 25 | 35 | 50 | 0; // 0 = all

const LIMIT_OPTIONS: { value: LimitOption; label: string }[] = [
  { value: 10, label: '10 câu' },
  { value: 20, label: '20 câu' },
  { value: 25, label: '25 câu' },
  { value: 35, label: '35 câu' },
  { value: 50, label: '50 câu' },
  { value: 0, label: 'Tất cả' },
];

export function ComprehensivePracticePage() {
  const [bankSnapshot, setBankSnapshot] = useState<QuestionBankSnapshot>(() => ({
    questions: ALL_QUESTIONS,
    questionById: Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q])),
    lessonQuestionIdsMap: {},
    fromDatabase: false,
  }));

  useEffect(() => {
    let active = true;
    void fetchQuestionBank().then((snap) => {
      if (active) setBankSnapshot(snap);
    });
    return () => {
      active = false;
    };
  }, []);

  // Filter controls
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [curriculumFilter, setCurriculumFilter] = useState<CurriculumFilter>('all');
  const [lessonFilter, setLessonFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [limitCount, setLimitCount] = useState<LimitOption>(25);
  const [balanceByGrammar, setBalanceByGrammar] = useState(true);

  // Active session state
  const [activeQuestions, setActiveQuestions] = useState<GrammarQuestion[] | null>(null);
  const [session, setSession] = useState<PracticeSessionState>(createEmptySession);
  const [showSummary, setShowSummary] = useState(false);
  const [sideTab, setSideTab] = useState<StudySideTab | null>(null);
  const [highlightedGrammarId, setHighlightedGrammarId] = useState<string | null>(null);

  const bankStats = useMemo(() => {
    const bank = bankSnapshot.questions;
    const exam25Count = bank.filter(
      (q) => (q.sourceType ?? (q.id.startsWith('e25-') ? 'exam25' : 'curriculum')) === 'exam25'
    ).length;
    const curriculumCount = bank.length - exam25Count;
    const mcCount = bank.filter((q) => q.type === 'multiple-choice').length;
    const soCount = bank.filter((q) => q.type === 'sentence-ordering').length;
    return {
      total: bank.length,
      exam25Count,
      curriculumCount,
      mcCount,
      soCount,
    };
  }, [bankSnapshot]);

  const availableLessons = useMemo(() => {
    if (curriculumFilter === 'all') return LESSONS;
    return LESSONS.filter((l) => l.curriculum === curriculumFilter);
  }, [curriculumFilter]);

  useEffect(() => {
    if (lessonFilter !== 'all' && !availableLessons.some((l) => l.id === lessonFilter)) {
      setLessonFilter('all');
    }
  }, [availableLessons, lessonFilter]);

  const matchingPool = useMemo(() => {
    return selectComprehensiveQuestions(bankSnapshot.questions, {
      sources: sourceFilter === 'all' ? undefined : [sourceFilter],
      curriculums: curriculumFilter === 'all' ? undefined : [curriculumFilter],
      lessonIds: lessonFilter === 'all' ? undefined : [lessonFilter],
      questionTypes: typeFilter === 'all' ? undefined : [typeFilter],
    });
  }, [bankSnapshot.questions, sourceFilter, curriculumFilter, lessonFilter, typeFilter]);

  const startPracticeSession = useCallback(() => {
    const chosen = selectComprehensiveQuestions(bankSnapshot.questions, {
      sources: sourceFilter === 'all' ? undefined : [sourceFilter],
      curriculums: curriculumFilter === 'all' ? undefined : [curriculumFilter],
      lessonIds: lessonFilter === 'all' ? undefined : [lessonFilter],
      questionTypes: typeFilter === 'all' ? undefined : [typeFilter],
      questionLimit: limitCount > 0 ? limitCount : undefined,
      balanceByGrammar,
    });
    if (chosen.length === 0) return;
    setActiveQuestions(chosen);
    setSession(createEmptySession());
    setShowSummary(false);
    setSideTab(null);
    setHighlightedGrammarId(null);
  }, [
    bankSnapshot.questions,
    sourceFilter,
    curriculumFilter,
    lessonFilter,
    typeFilter,
    limitCount,
    balanceByGrammar,
  ]);

  const activeGrammarPoints = useMemo<GrammarPoint[]>(() => {
    if (!activeQuestions) return ALL_GRAMMAR_POINTS;
    const ids = new Set(activeQuestions.flatMap((q) => q.grammarIds));
    const list = [...ids]
      .map((id) => GRAMMAR_BY_ID[id])
      .filter((item): item is GrammarPoint => Boolean(item));
    return list.length > 0 ? list : ALL_GRAMMAR_POINTS;
  }, [activeQuestions]);

  const virtualLesson = useMemo<Lesson>(
    () => ({
      id: 'comprehensive-session',
      order: 0,
      curriculum: curriculumFilter === 'all' ? 'shin-kanzen' : curriculumFilter,
      curriculumLabel: 'Luyện tập tổng hợp JLPT N3',
      sectionGroup: 'Ngân hàng câu hỏi tổng hợp',
      title: 'Phiên luyện tập tổng hợp',
      description: 'Tổng hợp ngẫu nhiên từ ngân hàng câu hỏi JLPT N3 đã xác minh.',
      grammarIds: activeGrammarPoints.map((g) => g.id),
      questionIds: (activeQuestions ?? []).map((q) => q.id),
      isReviewLesson: true,
    }),
    [curriculumFilter, activeGrammarPoints, activeQuestions]
  );

  // ============================================================================
  // Render Active Comprehensive Practice Session
  // ============================================================================
  if (activeQuestions && activeQuestions.length > 0) {
    const safeIndex = Math.min(Math.max(session.currentIndex, 0), activeQuestions.length - 1);
    const currentQuestion = activeQuestions[safeIndex];
    const currentAnswer = session.answers[currentQuestion.id];
    const isCurrentChecked = Boolean(session.checkedMap[currentQuestion.id]);
    const isCurrentFlagged = Boolean(session.flaggedMap[currentQuestion.id]);
    const isCurrentReady = isAnswerReadyToCheck(currentQuestion, currentAnswer);
    const isCurrentCorrect =
      isCurrentChecked && isQuestionCorrect(currentQuestion, currentAnswer);

    const checkedCount = activeQuestions.filter((q) => session.checkedMap[q.id]).length;
    const correctCount = activeQuestions.filter(
      (q) => session.checkedMap[q.id] && isQuestionCorrect(q, session.answers[q.id])
    ).length;
    const progressPct = Math.round((checkedCount / activeQuestions.length) * 100);

    const handleSelectChoice = (choiceId: string) => {
      if (isCurrentChecked) return;
      const nextAnswer: UserAnswer = { type: 'multiple-choice', selectedChoiceId: choiceId };
      setSession((prev) => ({
        ...prev,
        answers: { ...prev.answers, [currentQuestion.id]: nextAnswer },
      }));
    };

    const handleChangeOrder = (
      slotOrder: [string | null, string | null, string | null, string | null]
    ) => {
      if (isCurrentChecked) return;
      const nextAnswer: UserAnswer = { type: 'sentence-ordering', slotOrder };
      setSession((prev) => ({
        ...prev,
        answers: { ...prev.answers, [currentQuestion.id]: nextAnswer },
      }));
    };

    const handleCheckCurrent = () => {
      if (!isCurrentReady || isCurrentChecked) return;
      setSession((prev) => ({
        ...prev,
        checkedMap: { ...prev.checkedMap, [currentQuestion.id]: true },
      }));
    };

    const handleToggleFlag = () => {
      setSession((prev) => ({
        ...prev,
        flaggedMap: {
          ...prev.flaggedMap,
          [currentQuestion.id]: !prev.flaggedMap[currentQuestion.id],
        },
      }));
    };

    const handleGoToQuestion = (idx: number) => {
      const clamped = Math.min(Math.max(idx, 0), activeQuestions.length - 1);
      setShowSummary(false);
      setSession((prev) => ({ ...prev, currentIndex: clamped }));
    };

    const handleOpenTheory = (grammarId?: string) => {
      setSideTab('theory');
      if (grammarId) {
        setHighlightedGrammarId(grammarId);
      } else if (currentQuestion.grammarIds.length > 0) {
        setHighlightedGrammarId(currentQuestion.grammarIds[0]);
      }
    };

    return (
      <div className="min-h-screen bg-stone-50 pb-12">
        {/* Session Sub-Header */}
        <header className="sticky top-14 z-20 border-b border-stone-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveQuestions(null)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 cursor-pointer"
                title="Quay lại bộ lọc"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-indigo-600">
                  Luyện tập tổng hợp · {activeQuestions.length} câu ngẫu nhiên
                </p>
                <p className="truncate text-sm font-bold text-stone-900">
                  Đã kiểm tra {checkedCount}/{activeQuestions.length} · Đúng {correctCount}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {checkedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSummary((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                    showSummary
                      ? 'bg-stone-900 text-white'
                      : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <Award className="h-4 w-4" />
                  <span className="hidden md:inline">
                    {showSummary ? 'Quay lại làm bài' : 'Tổng kết'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={startPracticeSession}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer sm:text-sm"
                title="Sinh lượt câu hỏi ngẫu nhiên mới"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Đổi bộ câu mới</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (sideTab === 'theory') setSideTab(null);
                  else handleOpenTheory();
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  sideTab === 'theory'
                    ? 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
                    : 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                <span>Lý thuyết</span>
                <span className="hidden lg:inline">
                  {sideTab === 'theory' ? (
                    <PanelRightClose className="h-4 w-4" />
                  ) : (
                    <PanelRightOpen className="h-4 w-4" />
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSideTab((prev) => (prev === 'notes' ? null : 'notes'))}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  sideTab === 'notes'
                    ? 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
                    : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                }`}
              >
                <NotebookPen className="h-4 w-4" />
                <span>Ghi chú</span>
              </button>
            </div>
          </div>

          <div className="h-1 w-full bg-stone-100">
            <div
              className="h-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </header>

        <div
          className={`mx-auto max-w-[1440px] ${
            sideTab !== null
              ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_430px] xl:grid-cols-[minmax(0,1fr)_460px]'
              : ''
          }`}
        >
          <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
            {showSummary ? (
              <LessonSummaryView
                lesson={virtualLesson}
                questions={activeQuestions}
                session={session}
                onReviewQuestion={handleGoToQuestion}
                onRetry={startPracticeSession}
                onOpenTheory={handleOpenTheory}
              />
            ) : (
              <div className="space-y-6">
                {/* Question Navigator Pills */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-2xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeQuestions.map((q, idx) => {
                      const checked = Boolean(session.checkedMap[q.id]);
                      const correct = checked && isQuestionCorrect(q, session.answers[q.id]);
                      const answered = isAnswerReadyToCheck(q, session.answers[q.id]);
                      const flagged = Boolean(session.flaggedMap[q.id]);
                      const isActive = idx === safeIndex;

                      let pillClass =
                        'relative flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer ';
                      if (checked) {
                        pillClass += correct
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-rose-100 text-rose-800 hover:bg-rose-200';
                      } else if (answered) {
                        pillClass += 'bg-amber-100 text-amber-800 hover:bg-amber-200';
                      } else {
                        pillClass += 'bg-stone-100 text-stone-600 hover:bg-stone-200';
                      }
                      if (isActive) {
                        pillClass += ' ring-2 ring-indigo-600 ring-offset-1';
                      }

                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => handleGoToQuestion(idx)}
                          className={pillClass}
                        >
                          {idx + 1}
                          {flagged && (
                            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleFlag}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      isCurrentFlagged
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    <Flag className={`h-3.5 w-3.5 ${isCurrentFlagged ? 'fill-amber-500' : ''}`} />
                    <span>{isCurrentFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
                  </button>
                </div>

                {/* Question Card */}
                <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs sm:p-8">
                  <div className="mb-4 flex items-center justify-between text-xs font-semibold text-stone-400">
                    <span>
                      Câu {safeIndex + 1} / {activeQuestions.length}
                    </span>
                    <span className="font-mono text-[11px]">{currentQuestion.id}</span>
                  </div>

                  {currentQuestion.type === 'multiple-choice' ? (
                    <MultipleChoiceQuestionCard
                      question={currentQuestion}
                      selectedChoiceId={
                        currentAnswer?.type === 'multiple-choice'
                          ? currentAnswer.selectedChoiceId
                          : null
                      }
                      isChecked={isCurrentChecked}
                      onSelectChoice={handleSelectChoice}
                    />
                  ) : (
                    <SentenceOrderingQuestionCard
                      question={currentQuestion}
                      slotOrder={
                        currentAnswer?.type === 'sentence-ordering'
                          ? currentAnswer.slotOrder
                          : [null, null, null, null]
                      }
                      isChecked={isCurrentChecked}
                      onChangeOrder={handleChangeOrder}
                    />
                  )}

                  {/* Footer Controls */}
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-5">
                    <button
                      type="button"
                      disabled={safeIndex === 0}
                      onClick={() => handleGoToQuestion(safeIndex - 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Câu trước</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {!isCurrentChecked && (
                        <button
                          type="button"
                          disabled={!isCurrentReady}
                          onClick={handleCheckCurrent}
                          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Kiểm tra đáp án</span>
                        </button>
                      )}

                      {safeIndex < activeQuestions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => handleGoToQuestion(safeIndex + 1)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 cursor-pointer"
                        >
                          <span>Câu tiếp theo</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowSummary(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <Award className="h-4 w-4" />
                          <span>Xem tổng kết</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {isCurrentChecked && (
                  <ExplanationPanel
                    question={currentQuestion}
                    isCorrect={isCurrentCorrect}
                    onOpenTheory={handleOpenTheory}
                  />
                )}
              </div>
            )}
          </main>

          {sideTab !== null && (
            <aside className="hidden border-l border-stone-200 bg-white lg:sticky lg:top-[116px] lg:block lg:h-[calc(100vh-116px)]">
              <StudySidePanel
                activeTab={sideTab}
                onTabChange={setSideTab}
                onClose={() => setSideTab(null)}
                lessonTitle={virtualLesson.title}
                grammarPoints={activeGrammarPoints}
                highlightedGrammarId={highlightedGrammarId}
                activeQuestionGrammarIds={currentQuestion.grammarIds}
              />
            </aside>
          )}
        </div>

        {sideTab !== null && (
          <div className="fixed inset-0 z-50 flex justify-end bg-stone-900/40 backdrop-blur-xs lg:hidden">
            <div className="h-full w-full max-w-md bg-white shadow-2xl">
              <StudySidePanel
                activeTab={sideTab}
                onTabChange={setSideTab}
                onClose={() => setSideTab(null)}
                lessonTitle={virtualLesson.title}
                grammarPoints={activeGrammarPoints}
                highlightedGrammarId={highlightedGrammarId}
                activeQuestionGrammarIds={currentQuestion.grammarIds}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // Render Configuration & Filter Lobby
  // ============================================================================
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ngân hàng câu hỏi hợp nhất · Trộn ngẫu nhiên không lặp</span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600">
            <Database className="h-3.5 w-3.5 text-emerald-600" />
            {bankSnapshot.fromDatabase ? 'Đã đồng bộ từ Supabase DB' : 'Kho câu hỏi chuẩn hóa cục bộ'}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          Luyện tập tổng hợp JLPT N3
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
          Tùy chọn luyện tập từ toàn bộ{' '}
          <strong className="text-stone-900">{bankStats.total} câu hỏi đã xác minh</strong> (gồm{' '}
          {bankStats.curriculumCount} câu theo bài học và {bankStats.exam25Count} câu từ bộ 25 đề
          JLPT N3), hỗ trợ cả <span className="font-jp font-semibold">文の文法1</span> và{' '}
          <span className="font-jp font-semibold">文の文法2 (★)</span> kèm giải thích chi tiết.
        </p>

        {/* Stats strip */}
        <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
              <ListChecks className="h-4 w-4 text-indigo-600" />
              <span>Tổng câu hỏi xác minh</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-stone-900">{bankStats.total} câu</p>
            <p className="mt-0.5 text-xs text-stone-500">
              {bankStats.mcCount} trắc nghiệm · {bankStats.soCount} sắp xếp sao (★)
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
              <Layers className="h-4 w-4 text-indigo-600" />
              <span>Hệ thống bài học</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-stone-900">{LESSONS.length} bài học</p>
            <p className="mt-0.5 text-xs text-stone-500">
              {ALL_GRAMMAR_POINTS.length} mẫu ngữ pháp N3 (Shinkanzen & Soumatome)
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
              <SlidersHorizontal className="h-4 w-4 text-emerald-600" />
              <span>Khớp bộ lọc hiện tại</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-indigo-700">{matchingPool.length} câu</p>
            <p className="mt-0.5 text-xs text-stone-500">
              Lấy tối đa {limitCount > 0 ? Math.min(limitCount, matchingPool.length) : matchingPool.length} câu mỗi lượt
            </p>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="mt-8 space-y-6 rounded-2xl border border-stone-200 bg-stone-50/50 p-5 sm:p-6">
          {/* 1. Source */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
              1. Nguồn câu hỏi
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: `Toàn bộ ngân hàng (${bankStats.total})` },
                  { id: 'exam25', label: `Bộ 25 đề JLPT N3 (${bankStats.exam25Count})` },
                  { id: 'curriculum', label: `Câu theo bài giáo trình (${bankStats.curriculumCount})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSourceFilter(item.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                    sourceFilter === item.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Curriculum & Lesson */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                2. Giáo trình ngữ pháp
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'shin-kanzen', label: 'Shin Kanzen Master' },
                    { id: 'sou-matome', label: 'Sou Matome' },
                  ] as const
                ).map((cur) => (
                  <button
                    key={cur.id}
                    type="button"
                    onClick={() => setCurriculumFilter(cur.id)}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      curriculumFilter === cur.id
                        ? 'bg-stone-900 text-white'
                        : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {cur.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="comprehensive-lesson-select"
                className="text-xs font-bold uppercase tracking-wider text-stone-500"
              >
                3. Lọc theo bài học (tùy chọn)
              </label>
              <select
                id="comprehensive-lesson-select"
                value={lessonFilter}
                onChange={(e) => setLessonFilter(e.target.value)}
                className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm text-stone-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="all">Tất cả bài học trong phạm vi</option>
                {availableLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    Bài {String(l.order).padStart(2, '0')} · {l.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. Question Type & Count */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                4. Dạng câu hỏi
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: 'Cả hai dạng' },
                    { id: 'multiple-choice', label: '文の文法1 (Trắc nghiệm)' },
                    { id: 'sentence-ordering', label: '文の文法2 (Sắp xếp ★)' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTypeFilter(t.id)}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      typeFilter === t.id
                        ? 'bg-stone-900 text-white'
                        : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                5. Số câu mỗi lượt
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {LIMIT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setLimitCount(opt.value)}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      limitCount === opt.value
                        ? 'bg-indigo-600 text-white'
                        : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={balanceByGrammar}
              onChange={(e) => setBalanceByGrammar(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Ưu tiên phân bổ đều giữa các nhóm ngữ pháp khác nhau</span>
          </label>
        </div>

        {/* Action */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-stone-500 sm:text-sm">
            {matchingPool.length === 0
              ? 'Không có câu hỏi nào khớp bộ lọc hiện tại. Hãy nới rộng bộ lọc.'
              : 'Mỗi lượt sẽ trộn ngẫu nhiên không trùng lặp từ ngân hàng dữ liệu chung.'}
          </p>

          <button
            type="button"
            disabled={matchingPool.length === 0}
            onClick={startPracticeSession}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              Bắt đầu luyện tập ({limitCount > 0 ? Math.min(limitCount, matchingPool.length) : matchingPool.length} câu)
            </span>
          </button>
        </div>
      </div>
    </main>
  );
}
