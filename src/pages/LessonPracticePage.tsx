import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Flag,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import {
  getGrammarForLesson,
  getLessonById,
  getQuestionsForLesson,
} from '../data';
import { fetchQuestionsForLesson } from '../services/questionBankService';
import type { GrammarQuestion } from '../types/grammar';
import {
  computeLessonProgress,
  createEmptySession,
  isAnswerReadyToCheck,
  isQuestionCorrect,
  loadAllProgress,
  resetLessonProgress,
  saveLessonProgress,
} from '../storage/progressStorage';
import type { PracticeSessionState, UserAnswer } from '../types/practice';
import { ExplanationPanel } from '../components/practice/ExplanationPanel';
import { LessonSummaryView } from '../components/practice/LessonSummaryView';
import { MultipleChoiceQuestionCard } from '../components/practice/MultipleChoiceQuestionCard';
import { SentenceOrderingQuestionCard } from '../components/practice/SentenceOrderingQuestionCard';
import { StudySidePanel, type StudySideTab } from '../components/practice/StudySidePanel';

export function LessonPracticePage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { openSettings } = useTheme();
  const lesson = lessonId ? getLessonById(lessonId) : undefined;

  const [questions, setQuestions] = useState<GrammarQuestion[]>(() =>
    lesson ? getQuestionsForLesson(lesson) : []
  );
  const grammarPoints = useMemo(
    () => (lesson ? getGrammarForLesson(lesson) : []),
    [lesson]
  );

  useEffect(() => {
    if (!lesson) {
      setQuestions([]);
      return;
    }
    setQuestions(getQuestionsForLesson(lesson));
    let active = true;
    void fetchQuestionsForLesson(lesson).then((res) => {
      if (!active || !res.fromDatabase || res.questions.length === 0) return;
      setQuestions(res.questions);
    });
    return () => {
      active = false;
    };
  }, [lesson]);

  const [session, setSession] = useState<PracticeSessionState>(() => {
    if (!lessonId) return createEmptySession();
    const all = loadAllProgress();
    return all[lessonId]?.session ?? createEmptySession();
  });

  const [showSummary, setShowSummary] = useState(false);
  const [sideTab, setSideTab] = useState<StudySideTab | null>(null);
  const [highlightedGrammarId, setHighlightedGrammarId] = useState<string | null>(null);

  // Sync session when lessonId changes
  useEffect(() => {
    if (!lessonId) return;
    const all = loadAllProgress();
    setSession(all[lessonId]?.session ?? createEmptySession());
    setShowSummary(false);
    setHighlightedGrammarId(null);
  }, [lessonId]);

  // Persist session changes without resetting anything
  const persistSession = useCallback(
    (nextSession: PracticeSessionState) => {
      if (!lesson) return;
      const all = loadAllProgress();
      const computed = computeLessonProgress(
        lesson.id,
        questions,
        nextSession,
        all[lesson.id]
      );
      saveLessonProgress(computed);
    },
    [lesson, questions]
  );

  const updateSession = useCallback(
    (updater: (prev: PracticeSessionState) => PracticeSessionState) => {
      setSession((prev) => {
        const next = updater(prev);
        persistSession(next);
        return next;
      });
    },
    [persistSession]
  );

  if (!lesson || questions.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-stone-50 px-4 text-center">
        <h1 className="text-xl font-bold text-stone-900">Không tìm thấy bài học</h1>
        <p className="mt-2 text-sm text-stone-600">
          Bài học bạn yêu cầu không tồn tại hoặc chưa có câu hỏi.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại danh sách bài học</span>
        </Link>
      </div>
    );
  }

  const safeIndex = Math.min(Math.max(session.currentIndex, 0), questions.length - 1);
  const currentQuestion = questions[safeIndex];
  const currentAnswer = session.answers[currentQuestion.id];
  const isCurrentChecked = Boolean(session.checkedMap[currentQuestion.id]);
  const isCurrentFlagged = Boolean(session.flaggedMap[currentQuestion.id]);
  const isCurrentReady = isAnswerReadyToCheck(currentQuestion, currentAnswer);
  const isCurrentCorrect =
    isCurrentChecked && isQuestionCorrect(currentQuestion, currentAnswer);

  const checkedCount = questions.filter((q) => session.checkedMap[q.id]).length;
  const correctCount = questions.filter(
    (q) => session.checkedMap[q.id] && isQuestionCorrect(q, session.answers[q.id])
  ).length;
  const allCompleted = checkedCount === questions.length;
  const progressPct = Math.round((checkedCount / questions.length) * 100);

  const handleSelectChoice = (choiceId: string) => {
    if (isCurrentChecked) return;
    const nextAnswer: UserAnswer = {
      type: 'multiple-choice',
      selectedChoiceId: choiceId,
    };
    updateSession((prev) => ({
      ...prev,
      answers: { ...prev.answers, [currentQuestion.id]: nextAnswer },
    }));
  };

  const handleChangeOrder = (
    slotOrder: [string | null, string | null, string | null, string | null]
  ) => {
    if (isCurrentChecked) return;
    const nextAnswer: UserAnswer = {
      type: 'sentence-ordering',
      slotOrder,
    };
    updateSession((prev) => ({
      ...prev,
      answers: { ...prev.answers, [currentQuestion.id]: nextAnswer },
    }));
  };

  const handleCheckAnswer = () => {
    if (!isCurrentReady || isCurrentChecked) return;
    updateSession((prev) => ({
      ...prev,
      checkedMap: { ...prev.checkedMap, [currentQuestion.id]: true },
    }));
  };

  const handleToggleFlag = () => {
    updateSession((prev) => ({
      ...prev,
      flaggedMap: {
        ...prev.flaggedMap,
        [currentQuestion.id]: !prev.flaggedMap[currentQuestion.id],
      },
    }));
  };

  const handleGoToQuestion = (idx: number) => {
    setShowSummary(false);
    updateSession((prev) => ({
      ...prev,
      currentIndex: idx,
    }));
  };

  const handleOpenTheory = (grammarId?: string) => {
    if (grammarId) {
      setHighlightedGrammarId(grammarId);
    } else if (currentQuestion.grammarIds[0]) {
      setHighlightedGrammarId(currentQuestion.grammarIds[0]);
    }
    setSideTab('theory');
  };

  const handleRetryLesson = () => {
    resetLessonProgress(lesson.id);
    const fresh = createEmptySession();
    setSession(fresh);
    setShowSummary(false);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Focused Distraction-Free Study Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Back & Title */}
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Danh sách bài</span>
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="hidden rounded-md bg-stone-100 px-1.5 py-0.5 text-[11px] font-semibold text-stone-600 md:inline-block">
                  {lesson.curriculumLabel}
                </span>
                <h1 className="truncate text-sm font-bold text-stone-900 sm:text-base">
                  {lesson.title}
                </h1>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500">
                <span className="whitespace-nowrap">
                  Câu {safeIndex + 1}/{questions.length}
                </span>
                <span>•</span>
                <span className="whitespace-nowrap">
                  Đã kiểm tra {checkedCount}/{questions.length}
                </span>
                {checkedCount > 0 && (
                  <>
                    <span className="hidden sm:inline">•</span>
                    <span className="hidden font-medium text-emerald-700 sm:inline">
                      Đúng {correctCount}/{checkedCount}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: Actions & Integrated Theory Toggle */}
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
              onClick={() => {
                if (sideTab === 'theory') {
                  setSideTab(null);
                } else {
                  handleOpenTheory();
                }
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

            <button
              type="button"
              onClick={openSettings}
              aria-label="Mở cài đặt (Settings)"
              title="Cài đặt giao diện"
              className="inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white p-2 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Thin Progress Bar */}
        <div className="h-1 w-full bg-stone-100">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Split Workspace (Desktop side panel, Mobile keeps question intact under overlay) */}
      <div
        className={`mx-auto max-w-[1440px] ${
          sideTab !== null ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_430px] xl:grid-cols-[minmax(0,1fr)_460px]' : ''
        }`}
      >
        {/* Left: Practice Area */}
        <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
          {showSummary ? (
            <LessonSummaryView
              lesson={lesson}
              questions={questions}
              session={session}
              onReviewQuestion={handleGoToQuestion}
              onRetry={handleRetryLesson}
              onOpenTheory={handleOpenTheory}
            />
          ) : (
            <div className="space-y-6">
              {/* Question Navigator Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-2xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  {questions.map((q, idx) => {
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
                        title={`Câu ${idx + 1}${flagged ? ' (Đã đánh dấu)' : ''}`}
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

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleFlag}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isCurrentFlagged
                        ? 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300'
                        : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    <Flag className={`h-3.5 w-3.5 ${isCurrentFlagged ? 'fill-amber-500' : ''}`} />
                    <span>{isCurrentFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
                  </button>
                </div>
              </div>

              {/* Active Question Card */}
              <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs sm:p-7">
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

                {/* Action Footer inside Question Card */}
                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-5">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => handleGoToQuestion(safeIndex - 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Câu trước</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {!isCurrentChecked ? (
                      <button
                        type="button"
                        disabled={!isCurrentReady}
                        onClick={handleCheckAnswer}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Kiểm tra đáp án</span>
                      </button>
                    ) : safeIndex < questions.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => handleGoToQuestion(safeIndex + 1)}
                        className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-stone-800 cursor-pointer"
                      >
                        <span>Câu tiếp theo</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowSummary(true)}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 cursor-pointer"
                      >
                        <Award className="h-4 w-4" />
                        <span>Xem tổng kết bài học</span>
                      </button>
                    )}

                    {isCurrentChecked && safeIndex < questions.length - 1 && allCompleted && (
                      <button
                        type="button"
                        onClick={() => setShowSummary(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        <Award className="h-4 w-4" />
                        <span>Tổng kết</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Detailed Explanation Area */}
              {isCurrentChecked && (
                <ExplanationPanel
                  question={currentQuestion}
                  isCorrect={isCurrentCorrect}
                  onOpenTheory={handleOpenTheory}
                />
              )}

              {/* Bottom quick retry */}
              {checkedCount > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleRetryLesson}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Đặt lại tiến độ bài này</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Desktop Split-View Side Panel */}
        {sideTab !== null && (
          <aside className="hidden border-l border-stone-200 bg-white lg:sticky lg:top-[68px] lg:block lg:h-[calc(100vh-68px)]">
            <StudySidePanel
              activeTab={sideTab}
              onTabChange={setSideTab}
              onClose={() => setSideTab(null)}
              lessonTitle={lesson.title}
              grammarPoints={grammarPoints}
              highlightedGrammarId={highlightedGrammarId}
              activeQuestionGrammarIds={currentQuestion.grammarIds}
            />
          </aside>
        )}
      </div>

      {/* Mobile / Tablet Overlay Bottom-Sheet / Drawer (keeps question state completely intact) */}
      {sideTab !== null && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-stone-900/40 backdrop-blur-[2px] lg:hidden">
          <div className="flex-1" onClick={() => setSideTab(null)} />
          <div className="h-[85vh] w-full overflow-hidden rounded-t-3xl border-t border-stone-200 bg-white shadow-2xl">
            <StudySidePanel
              activeTab={sideTab}
              onTabChange={setSideTab}
              onClose={() => setSideTab(null)}
              lessonTitle={lesson.title}
              grammarPoints={grammarPoints}
              highlightedGrammarId={highlightedGrammarId}
              activeQuestionGrammarIds={currentQuestion.grammarIds}
            />
          </div>
        </div>
      )}
    </div>
  );
}
