import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Languages,
  LayoutGrid,
  Plus,
  RotateCcw,
  Sprout,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { TEXTBOOKS } from '../data/curriculum';
import {
  ALL_TOPIC_TESTS,
  buildFresh15QuestionSession,
  calculateScale100,
} from '../data/textbookTests';
import {
  QuestionType,
  QuizAttemptRecord,
  QuizQuestion,
  SubjectId,
  TopicTestDefinition,
} from '../types';
import {
  playGentleRetryChime,
  playSuccessChime,
  playVictoryFanfare,
} from '../utils/soundEffects';
import { speakText } from '../utils/speech';
import { HuntrixHeroAvatar } from './HuntrixTeam';

interface QuizViewProps {
  bestScores: Record<string, number>;
  customTests: TopicTestDefinition[];
  initialTopicId?: string | null;
  initialSubject?: SubjectId | 'all';
  chimesEnabled: boolean;
  backSignal?: number;
  onSubViewChange?: (inSubView: boolean) => void;
  onCompleteTopicTest: (record: QuizAttemptRecord) => void;
  onSaveCustomTests: (tests: TopicTestDefinition[]) => void;
}

interface MistakeEntry {
  question: QuizQuestion;
  chosenOption: string;
  correctOption: string;
}

const SUBJECT_FILTER_TABS: Array<{
  id: SubjectId | 'all';
  label: string;
  shortLabel: string;
  icon: typeof LayoutGrid;
  activeClass: string;
  badgeClass: string;
}> = [
  {
    id: 'all',
    label: 'Усі предмети',
    shortLabel: 'Усі',
    icon: LayoutGrid,
    activeClass: 'border-[#0057B7] bg-blue-50 text-[#0057B7]',
    badgeClass: 'bg-slate-100 text-slate-700',
  },
  {
    id: 'ukrainian',
    label: 'Українська мова',
    shortLabel: 'Укр. мова',
    icon: BookOpen,
    activeClass: 'border-[#0057B7] bg-blue-50 text-[#0057B7]',
    badgeClass: 'bg-blue-100 text-[#0057B7]',
  },
  {
    id: 'math',
    label: 'Математика',
    shortLabel: 'Математика',
    icon: Calculator,
    activeClass: 'border-amber-500 bg-amber-50 text-amber-900',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  {
    id: 'nature',
    label: 'Я досліджую світ',
    shortLabel: 'ЯДС',
    icon: Sprout,
    activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-900',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  {
    id: 'english',
    label: 'Англійська мова',
    shortLabel: 'Англійська',
    icon: Languages,
    activeClass: 'border-violet-600 bg-violet-50 text-violet-900',
    badgeClass: 'bg-violet-100 text-violet-800',
  },
];

function getSubjectBadgeMeta(subject: SubjectId) {
  return SUBJECT_FILTER_TABS.find((t) => t.id === subject) ?? SUBJECT_FILTER_TABS[1];
}

function getQuestionTypeLabel(type: QuestionType): string {
  if (type === 'truefalse') return 'Правда чи ні';
  if (type === 'fill') return 'Заповни пропуск';
  return 'Вибір відповіді';
}

export function QuizView({
  bestScores,
  customTests,
  initialTopicId,
  initialSubject = 'all',
  chimesEnabled,
  backSignal = 0,
  onSubViewChange,
  onCompleteTopicTest,
  onSaveCustomTests,
}: QuizViewProps) {
  const allTests = [...ALL_TOPIC_TESTS, ...customTests];

  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>(initialSubject);
  const [bookFilter, setBookFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [activeTest, setActiveTest] = useState<TopicTestDefinition | null>(null);
  const [attemptCounter, setAttemptCounter] = useState(1);
  const [sessionQuestions, setSessionQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState<MistakeEntry[]>([]);
  const [finished, setFinished] = useState(false);

  // Custom test creator state
  const [showCreator, setShowCreator] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newSubject, setNewSubject] = useState<SubjectId>('ukrainian');
  const [newQPrompt, setNewQPrompt] = useState('');
  const [newQOpt1, setNewQOpt1] = useState('');
  const [newQOpt2, setNewQOpt2] = useState('');
  const [newQOpt3, setNewQOpt3] = useState('');
  const [newQExplain, setNewQExplain] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<QuizQuestion[]>([]);

  const lastHandledBackRef = useRef(backSignal);

  useEffect(() => {
    onSubViewChange?.(activeTest !== null || showCreator);
  }, [activeTest, showCreator, onSubViewChange]);

  useEffect(() => {
    if (backSignal > lastHandledBackRef.current) {
      lastHandledBackRef.current = backSignal;
      if (activeTest) {
        setActiveTest(null);
      } else if (showCreator) {
        setShowCreator(false);
      }
    }
  }, [backSignal, activeTest, showCreator]);

  const startTopicTest = (test: TopicTestDefinition, seedOffset = attemptCounter) => {
    const fresh = buildFresh15QuestionSession(test, seedOffset * 17 + Date.now());
    setActiveTest(test);
    setSessionQuestions(fresh);
    setCurrentIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setMistakes([]);
    setFinished(false);
  };

  useEffect(() => {
    setSubjectFilter(initialSubject);
    setBookFilter('all');
    setPage(1);
  }, [initialSubject]);

  useEffect(() => {
    if (!initialTopicId) return;
    const found = [...ALL_TOPIC_TESTS, ...customTests].find((t) => t.topicId === initialTopicId);
    if (found) {
      setSubjectFilter(found.subject);
      startTopicTest(found, 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTopicId]);

  const subjectScopedTests =
    subjectFilter === 'all' ? allTests : allTests.filter((t) => t.subject === subjectFilter);

  const visibleBooks =
    subjectFilter === 'all' ? TEXTBOOKS : TEXTBOOKS.filter((b) => b.subject === subjectFilter);

  const filteredTests =
    bookFilter === 'all'
      ? subjectScopedTests
      : bookFilter === 'custom'
        ? subjectScopedTests.filter((t) => t.textbookId === 'custom')
        : subjectScopedTests.filter((t) => t.textbookId === bookFilter);

  const TESTS_PER_PAGE = 18;
  const totalPages = Math.max(1, Math.ceil(filteredTests.length / TESTS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const visibleTests = filteredTests.slice(
    (safePage - 1) * TESTS_PER_PAGE,
    safePage * TESTS_PER_PAGE
  );

  const handleChooseOption = (idx: number) => {
    if (selectedOption !== null || !sessionQuestions[currentIndex]) return;
    const q = sessionQuestions[currentIndex];
    setSelectedOption(idx);
    if (idx === q.correctIndex) {
      playSuccessChime(chimesEnabled);
      setCorrectCount((c) => c + 1);
    } else {
      playGentleRetryChime(chimesEnabled);
      setMistakes((prev) => [
        ...prev,
        {
          question: q,
          chosenOption: q.options[idx] ?? '',
          correctOption: q.options[q.correctIndex] ?? '',
        },
      ]);
    }
  };

  const handleNextQuestion = () => {
    if (!activeTest) return;
    if (currentIndex + 1 >= sessionQuestions.length) {
      const score100 = calculateScale100(correctCount, sessionQuestions.length);
      playVictoryFanfare(chimesEnabled);
      onCompleteTopicTest({
        id: `attempt-${Date.now()}`,
        dateIso: new Date().toISOString(),
        topicId: activeTest.topicId,
        topicTitle: activeTest.topicTitle,
        textbookTitle: activeTest.textbookTitle,
        subject: activeTest.subject,
        correctCount,
        totalCount: sessionQuestions.length,
        score100,
      });
      setFinished(true);
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const handleAddDraftQuestion = () => {
    if (!newQPrompt.trim() || !newQOpt1.trim() || !newQOpt2.trim()) return;
    const opts = [newQOpt1.trim(), newQOpt2.trim()];
    if (newQOpt3.trim()) opts.push(newQOpt3.trim());
    const q: QuizQuestion = {
      id: `cq-${Date.now()}-${draftQuestions.length}`,
      type: 'choice',
      prompt: newQPrompt.trim(),
      options: opts,
      correctIndex: 0,
      explanation: newQExplain.trim() || `Правильна відповідь: ${newQOpt1.trim()}.`,
    };
    setDraftQuestions((prev) => [...prev, q]);
    setNewQPrompt('');
    setNewQOpt1('');
    setNewQOpt2('');
    setNewQOpt3('');
    setNewQExplain('');
  };

  const handleSaveCustomTest = () => {
    if (!newTopicTitle.trim() || draftQuestions.length === 0) return;
    // Duplicate draft questions cleanly if fewer than 15 so session still works seamlessly
    const filledPool: QuizQuestion[] = [];
    while (filledPool.length < 15) {
      for (const dq of draftQuestions) {
        filledPool.push({ ...dq, id: `${dq.id}-copy-${filledPool.length}` });
        if (filledPool.length >= 15) break;
      }
    }
    const created: TopicTestDefinition = {
      topicId: `custom-topic-${Date.now()}`,
      textbookId: 'custom',
      subject: newSubject,
      textbookTitle: 'Власні тести класу',
      topicTitle: newTopicTitle.trim(),
      questionPool: filledPool,
    };
    onSaveCustomTests([...customTests, created]);
    setNewTopicTitle('');
    setDraftQuestions([]);
    setShowCreator(false);
  };

  // ACTIVE TEST SCREEN
  if (activeTest) {
    const currentQ = sessionQuestions[currentIndex];
    const finalScore100 = calculateScale100(correctCount, sessionQuestions.length);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveTest(null)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Усі теми тестів
          </button>

          <div className="text-right">
            <div className="text-xs font-bold text-[#0057B7]">{activeTest.textbookTitle}</div>
            <div className="font-display text-base font-bold text-slate-900">
              {activeTest.topicTitle}
            </div>
          </div>
        </div>

        {finished ? (
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
            <div className="text-center">
              <Award className="mx-auto h-14 w-14 text-amber-500" aria-hidden="true" />
              <h2 className="mt-3 font-display text-2xl font-bold text-slate-900">
                Молодець, Ніко! Тест завершено!
              </h2>
              <div className="mt-2 font-mono text-4xl font-bold tabular-nums text-[#0057B7]">
                {finalScore100} / 100 балів
              </div>
              <p className="mt-1 text-sm text-slate-600 tabular-nums">
                Ти впоралася! Правильних відповідей: {correctCount} із {sessionQuestions.length}
              </p>
            </div>

            {mistakes.length > 0 && (
              <div className="space-y-3 border-t border-slate-100 pt-5">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Розбір помилок ({mistakes.length})
                </h3>
                {mistakes.map((m, i) => (
                  <div
                    key={m.question.id + i}
                    className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5"
                  >
                    <div className="text-sm font-bold text-slate-900">{m.question.prompt}</div>
                    <div className="text-xs text-rose-700">Твоя відповідь: {m.chosenOption}</div>
                    <div className="text-xs font-bold text-emerald-700">
                      Правильно: {m.correctOption}
                    </div>
                    <div className="text-xs text-slate-700">{m.question.explanation}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const nextAttempt = attemptCounter + 1;
                  setAttemptCounter(nextAttempt);
                  startTopicTest(activeTest, nextAttempt);
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0057B7] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Пройти ще раз із новими запитаннями
              </button>
              <button
                type="button"
                onClick={() => setActiveTest(null)}
                className="min-h-[46px] rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                Обрати іншу тему
              </button>
            </div>
          </div>
        ) : (
          currentQ && (
            <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-500 tabular-nums">
                <span>
                  Запитання {currentIndex + 1} з {sessionQuestions.length} ·{' '}
                  {getQuestionTypeLabel(currentQ.type)}
                </span>
                <span>Правильно: {correctCount}</span>
              </div>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-[#0057B7] transition-all duration-200"
                  style={{
                    width: `${((currentIndex + 1) / sessionQuestions.length) * 100}%`,
                  }}
                />
              </div>

              <div className="mt-6 flex items-start justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                  {currentQ.prompt}
                </h2>
                <button
                  type="button"
                  onClick={() => speakText(currentQ.prompt, 'uk-UA')}
                  aria-label="Озвучити запитання"
                  className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#0057B7] hover:bg-slate-100"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-6 space-y-3">
                {currentQ.options.map((option, idx) => {
                  const isSelected = selectedOption === idx;
                  const isCorrect = idx === currentQ.correctIndex;
                  const showResult = selectedOption !== null;

                  let buttonStyle =
                    'border-slate-200 bg-slate-50 text-slate-900 hover:border-[#0057B7] hover:bg-blue-50';
                  if (showResult) {
                    if (isCorrect) {
                      buttonStyle = 'border-emerald-600 bg-emerald-50 text-emerald-900';
                    } else if (isSelected) {
                      buttonStyle = 'border-rose-500 bg-rose-50 text-rose-900';
                    } else {
                      buttonStyle = 'border-slate-200 bg-white text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={`${currentQ.id}-${idx}`}
                      type="button"
                      disabled={selectedOption !== null}
                      onClick={() => handleChooseOption(idx)}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-base font-semibold transition-colors ${buttonStyle}`}
                    >
                      <span>{option}</span>
                      {showResult && isCorrect && (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                      )}
                      {showResult && isSelected && !isCorrect && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="mt-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1 text-sm text-slate-700">
                    <div>
                      <span className="font-bold text-slate-900">Пояснення HUNTR/X: </span>
                      {currentQ.explanation}
                    </div>
                    <button
                      type="button"
                      onClick={() => speakText(currentQ.explanation, 'uk-UA')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0057B7] hover:underline"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Послухати пояснення
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="min-h-[44px] shrink-0 rounded-xl bg-[#0057B7] px-5 py-2 text-sm font-bold text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    {currentIndex + 1 >= sessionQuestions.length ? 'Завершити тест' : 'Далі'}
                  </button>
                </div>
              )}
            </div>
          )
        )}
      </div>
    );
  }

  // TOPIC DIRECTORY SCREEN
  return (
    <div className="space-y-7">
      <div className="rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-[#121633] via-[#1C2352] to-[#2B1B4A] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <HuntrixHeroAvatar heroId="mira" sizeClass="h-16 w-16 sm:h-20 sm:w-20" />
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                HUNTR/X Випробування Міри · По 30 тестів у кожному предметі
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Велика система тестування за підручниками
              </h1>
              <p className="mt-1 text-sm text-indigo-200 tabular-nums">
                Усього {allTests.length} тестів по всіх розділах · Шкала оцінювання 1–100 · Складено:{' '}
                <strong className="text-amber-300">{Object.keys(bestScores).length}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCreator((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Додати власний тест
          </button>
        </div>
      </div>

      {/* Subject Filter Cards with Icons */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {SUBJECT_FILTER_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = subjectFilter === tab.id;
          const count =
            tab.id === 'all'
              ? allTests.length
              : allTests.filter((t) => t.subject === tab.id).length;
          const completedInSubject =
            tab.id === 'all'
              ? allTests.filter((t) => typeof bestScores[t.topicId] === 'number').length
              : allTests.filter(
                  (t) => t.subject === tab.id && typeof bestScores[t.topicId] === 'number'
                ).length;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubjectFilter(tab.id);
                setBookFilter('all');
                setPage(1);
              }}
              className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                isSelected
                  ? `${tab.activeClass} shadow-sm`
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <span
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tab.badgeClass}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-bold sm:text-sm">{tab.shortLabel}</div>
                <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  {completedInSubject}/{count} тестів
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Test Builder */}
      {showCreator && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Створити власний тест для 1-Г класу
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
              placeholder="Назва теми тесту"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value as SubjectId)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="ukrainian">Українська мова</option>
              <option value="math">Математика</option>
              <option value="nature">Я досліджую світ</option>
              <option value="english">Англійська мова</option>
            </select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="text-xs font-bold text-slate-600">
              Додати запитання (додано до тесту: {draftQuestions.length})
            </div>
            <input
              type="text"
              value={newQPrompt}
              onChange={(e) => setNewQPrompt(e.target.value)}
              placeholder="Текст запитання..."
              className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={newQOpt1}
                onChange={(e) => setNewQOpt1(e.target.value)}
                placeholder="Правильна відповідь"
                className="min-h-[40px] rounded-lg border border-emerald-300 bg-emerald-50/40 px-3 text-sm"
              />
              <input
                type="text"
                value={newQOpt2}
                onChange={(e) => setNewQOpt2(e.target.value)}
                placeholder="Варіант 2 (неправильний)"
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-sm"
              />
              <input
                type="text"
                value={newQOpt3}
                onChange={(e) => setNewQOpt3(e.target.value)}
                placeholder="Варіант 3 (необов’язково)"
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newQExplain}
                onChange={(e) => setNewQExplain(e.target.value)}
                placeholder="Пояснення відповіді для дитини..."
                className="min-h-[40px] flex-1 rounded-lg border border-slate-200 px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleAddDraftQuestion}
                className="min-h-[40px] rounded-lg border border-[#0057B7] px-4 text-xs font-bold text-[#0057B7] hover:bg-blue-50"
              >
                + Додати запитання
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={!newTopicTitle.trim() || draftQuestions.length === 0}
            onClick={handleSaveCustomTest}
            className="min-h-[42px] rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white disabled:opacity-50"
          >
            Зберегти тест ({draftQuestions.length} зап.)
          </button>
        </div>
      )}

      {/* Textbook filter */}
      {visibleBooks.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setBookFilter('all');
              setPage(1);
            }}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
              bookFilter === 'all' ? 'bg-white text-[#0057B7] shadow-sm' : 'text-slate-600'
            }`}
          >
            Усі розділи ({subjectScopedTests.length})
          </button>
          {visibleBooks.map((book) => (
            <button
              key={book.id}
              type="button"
              onClick={() => {
                setBookFilter(book.id);
                setPage(1);
              }}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                bookFilter === book.id ? 'bg-white text-[#0057B7] shadow-sm' : 'text-slate-600'
              }`}
            >
              {book.title.replace(' (1 клас, ', ' · ').replace(')', '')}
            </button>
          ))}
          {customTests.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setBookFilter('custom');
                setPage(1);
              }}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                bookFilter === 'custom' ? 'bg-white text-[#0057B7] shadow-sm' : 'text-slate-600'
              }`}
            >
              Власні ({customTests.length})
            </button>
          )}
        </div>
      )}

      {/* Topic cards grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleTests.map((test, idx) => {
          const globalIdx = (safePage - 1) * TESTS_PER_PAGE + idx;
          const best = bestScores[test.topicId];
          const isCustom = test.textbookId === 'custom';
          const badgeMeta = getSubjectBadgeMeta(test.subject);
          const SubjectIcon = badgeMeta.icon;
          return (
            <article
              key={test.topicId}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#0057B7]"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-bold ${badgeMeta.badgeClass}`}
                  >
                    <SubjectIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    Тест {globalIdx + 1} · {badgeMeta.shortLabel}
                  </span>
                  {isCustom ? (
                    <button
                      type="button"
                      onClick={() =>
                        onSaveCustomTests(customTests.filter((t) => t.topicId !== test.topicId))
                      }
                      aria-label="Видалити власний тест"
                      className="text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="truncate text-[11px] font-medium text-slate-400">
                      {test.textbookTitle.split(' (')[0]}
                    </span>
                  )}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900">{test.topicTitle}</h2>
                <div className="text-xs text-slate-500 tabular-nums">
                  15 запитань у тесті · База: {test.questionPool.length} запитань
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="font-mono text-xs font-bold tabular-nums">
                  {typeof best === 'number' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {best} / 100
                    </span>
                  ) : (
                    <span className="text-slate-400">Ще не складено</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => startTopicTest(test, attemptCounter)}
                  className="min-h-[42px] rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-900 hover:bg-amber-300 whitespace-nowrap"
                >
                  {typeof best === 'number' ? 'Пройти ще раз' : 'Почати тест'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-600 tabular-nums">
            Сторінка {safePage} з {totalPages} (усього тестів: {filteredTests.length})
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-800 disabled:opacity-40"
            >
              Попередня
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[40px] rounded-xl bg-[#0057B7] px-4 text-xs font-bold text-white disabled:opacity-40"
            >
              Наступна
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
