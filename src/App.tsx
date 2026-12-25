import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  BookA,
  BookHeart,
  BookOpen,
  Cake,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Gamepad2,
  Globe,
  Home,
  LayoutGrid,
  Library,
  LucideIcon,
  Menu,
  NotebookPen,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { AchievementsView } from './components/AchievementsView';
import { BirthdaysView } from './components/BirthdaysView';
import { CalendarView } from './components/CalendarView';
import { DictionaryView } from './components/DictionaryView';
import { EnglishWordsView } from './components/EnglishWordsView';
import { FairyTalesView } from './components/FairyTalesView';
import { GamesView } from './components/GamesView';
import { HomeView } from './components/HomeView';
import { HomeworkView } from './components/HomeworkView';
import { HUNTRIX_POSTER_MAIN } from './components/HuntrixTeam';
import { OfflineIndicator } from './components/PWAInstallButton';
import { QuizView } from './components/QuizView';
import { ScheduleView } from './components/ScheduleView';
import { SpecialModulesView } from './components/SpecialModulesView';
import { SubjectsView } from './components/SubjectsView';
import { TextbooksView } from './components/TextbooksView';
import { VoiceSettingsModal } from './components/VoiceSettingsModal';
import { CLASS_INFO } from './data/curriculum';
import { ALL_500_GAMES } from './data/games400';
import {
  DEFAULT_BELL_SLOTS,
  DEFAULT_BIRTHDAYS,
  DEFAULT_WEEKLY_SCHEDULE,
  ZOOM_MEETING,
} from './data/scheduleAndCalendar';
import { ALL_TOPIC_TESTS } from './data/textbookTests';
import {
  AppSection,
  BellSlot,
  BirthdayEntry,
  CustomTask,
  DictionaryEntry,
  FairyTalesState,
  HomeworkSettings,
  HomeworkTask,
  QuizAttemptRecord,
  SpecialModuleTab,
  StudentProgress,
  SubjectId,
  TextbookItem,
  TopicTestDefinition,
  VoiceSettings,
  WeeklySchedule,
} from './types';
import {
  buildScheduleTasksForDate,
  getNextSchoolDateInfo,
  isHomeworkTaskCompleted,
} from './utils/homeworkHelpers';
import {
  clearSpeechError,
  setActiveVoiceSettings,
  SpeechState,
  stopSpeaking,
  subscribeSpeechState,
} from './utils/speech';
import {
  loadBells,
  loadBirthdays,
  loadCustomTasks,
  loadCustomTests,
  loadCustomTextbooks,
  loadCustomWords,
  loadFairyTalesState,
  loadHomeworkSettings,
  loadHomeworkTasks,
  loadProgress,
  loadVoiceSettings,
  loadWeeklySchedule,
  saveBells,
  saveBirthdays,
  saveCustomTasks,
  saveCustomTests,
  saveCustomTextbooks,
  saveCustomWords,
  saveFairyTalesState,
  saveHomeworkSettings,
  saveHomeworkTasks,
  saveProgress,
  saveVoiceSettings,
  saveWeeklySchedule,
} from './utils/storage';

interface NavItemConfig {
  id: AppSection;
  label: string;
  compactLabel: string;
  hint: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
}

const ALL_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'home',
    label: 'Головна',
    compactLabel: 'Головна',
    hint: 'Ніка і розклад дня',
    icon: Home,
    iconBg: 'bg-blue-100',
    iconColor: 'text-[#0057B7]',
  },
  {
    id: 'homework',
    label: 'Домашка',
    compactLabel: 'Домашка',
    hint: 'Завдання, фото і стежка',
    icon: NotebookPen,
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-700',
  },
  {
    id: 'tales',
    label: 'Казки (130)',
    compactLabel: 'Казки',
    hint: '130 народних і класичних казок',
    icon: BookHeart,
    iconBg: 'bg-purple-100',
    iconColor: 'text-purple-700',
  },
  {
    id: 'english-words',
    label: 'Англійська (600)',
    compactLabel: 'English',
    hint: '600 слів із картинками',
    icon: Globe,
    iconBg: 'bg-teal-100',
    iconColor: 'text-teal-700',
  },
  {
    id: 'schedule',
    label: 'Розклад',
    compactLabel: 'Розклад',
    hint: 'Уроки та дзвінки',
    icon: Clock,
    iconBg: 'bg-sky-100',
    iconColor: 'text-sky-700',
  },
  {
    id: 'subjects',
    label: 'Предмети',
    compactLabel: 'Предмети',
    hint: 'Усі 4 предмети',
    icon: BookOpen,
    iconBg: 'bg-indigo-100',
    iconColor: 'text-indigo-700',
  },
  {
    id: 'modules',
    label: 'Модулі',
    compactLabel: 'Модулі',
    hint: 'Абетка, речення, числа',
    icon: Sparkles,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-700',
  },
  {
    id: 'games',
    label: `Ігри (${ALL_500_GAMES.length})`,
    compactLabel: 'Ігри',
    hint: 'Веселі ігри зі звуком',
    icon: Gamepad2,
    iconBg: 'bg-rose-100',
    iconColor: 'text-rose-700',
  },
  {
    id: 'quizzes',
    label: `Тести (${ALL_TOPIC_TESTS.length})`,
    compactLabel: 'Тести',
    hint: 'По 30 тестів у предметі',
    icon: ClipboardCheck,
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-700',
  },
  {
    id: 'textbooks',
    label: 'Підручники',
    compactLabel: 'Книги',
    hint: 'PDF-підручники та теми',
    icon: Library,
    iconBg: 'bg-teal-100',
    iconColor: 'text-teal-700',
  },
  {
    id: 'dictionary',
    label: 'Словничок',
    compactLabel: 'Словник',
    hint: 'Кольори, тварини, світ',
    icon: BookA,
    iconBg: 'bg-violet-100',
    iconColor: 'text-violet-700',
  },
  {
    id: 'birthdays',
    label: 'Дні народження',
    compactLabel: 'Свята',
    hint: 'Іменинники 1-Г',
    icon: Cake,
    iconBg: 'bg-pink-100',
    iconColor: 'text-pink-700',
  },
  {
    id: 'calendar',
    label: 'Календар',
    compactLabel: 'Дати',
    hint: 'Свята 2026–2027',
    icon: CalendarDays,
    iconBg: 'bg-orange-100',
    iconColor: 'text-orange-700',
  },
  {
    id: 'achievements',
    label: 'Досягнення',
    compactLabel: 'Зірки',
    hint: 'Зірочки й нагороди',
    icon: Trophy,
    iconBg: 'bg-yellow-100',
    iconColor: 'text-yellow-700',
  },
];

interface HistorySnapshot {
  section: AppSection;
  subject: SubjectId;
  moduleTab: SpecialModuleTab;
  quizSubject: SubjectId | 'all';
}

export function App() {
  const [section, setSection] = useState<AppSection>('home');
  const [activeSubject, setActiveSubject] = useState<SubjectId>('ukrainian');
  const [activeModuleTab, setActiveModuleTab] = useState<SpecialModuleTab>('teach-me');
  const [initialTopicTestId, setInitialTopicTestId] = useState<string | null>(null);
  const [initialQuizSubject, setInitialQuizSubject] = useState<SubjectId | 'all'>('all');
  const [initialPdfUrl, setInitialPdfUrl] = useState<string | null>(null);

  // Sub-view states tracked cleanly for Android/Tablet Back button
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [quizInSubView, setQuizInSubView] = useState(false);
  const [quizBackSignal, setQuizBackSignal] = useState(0);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [textbooksBackSignal, setTextbooksBackSignal] = useState(0);
  const [taleOpen, setTaleOpen] = useState(false);
  const [talesBackSignal, setTalesBackSignal] = useState(0);
  const [englishTopicOpen, setEnglishTopicOpen] = useState(false);
  const [englishBackSignal, setEnglishBackSignal] = useState(0);

  const [navHistory, setNavHistory] = useState<HistorySnapshot[]>([
    { section: 'home', subject: 'ukrainian', moduleTab: 'teach-me', quizSubject: 'all' },
  ]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [speechState, setSpeechState] = useState<SpeechState>({
    speaking: false,
    text: '',
    error: null,
  });

  useEffect(() => subscribeSpeechState(setSpeechState), []);

  const [progress, setProgress] = useState<StudentProgress>(() => loadProgress());
  const [schedule, setSchedule] = useState<WeeklySchedule>(() =>
    loadWeeklySchedule(DEFAULT_WEEKLY_SCHEDULE)
  );
  const [bells, setBells] = useState<BellSlot[]>(() => loadBells(DEFAULT_BELL_SLOTS));
  const [birthdays, setBirthdays] = useState<BirthdayEntry[]>(() =>
    loadBirthdays(DEFAULT_BIRTHDAYS)
  );
  const [customWords, setCustomWords] = useState<DictionaryEntry[]>(() => loadCustomWords());
  const [customTextbooks, setCustomTextbooks] = useState<TextbookItem[]>(() =>
    loadCustomTextbooks()
  );
  const [customTasks, setCustomTasks] = useState<CustomTask[]>(() => loadCustomTasks());
  const [customTests, setCustomTests] = useState<TopicTestDefinition[]>(() => loadCustomTests());
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [homeworkTasks, setHomeworkTasks] = useState<HomeworkTask[]>(() => loadHomeworkTasks());
  const [homeworkSettings, setHomeworkSettings] = useState<HomeworkSettings>(() =>
    loadHomeworkSettings()
  );
  const [fairyTalesState, setFairyTalesState] = useState<FairyTalesState>(() =>
    loadFairyTalesState()
  );

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveWeeklySchedule(schedule);
  }, [schedule]);

  useEffect(() => {
    saveBells(bells);
  }, [bells]);

  useEffect(() => {
    saveBirthdays(birthdays);
  }, [birthdays]);

  useEffect(() => {
    saveCustomWords(customWords);
  }, [customWords]);

  useEffect(() => {
    saveCustomTextbooks(customTextbooks);
  }, [customTextbooks]);

  useEffect(() => {
    saveCustomTasks(customTasks);
  }, [customTasks]);

  useEffect(() => {
    saveCustomTests(customTests);
  }, [customTests]);

  useEffect(() => {
    setActiveVoiceSettings(voiceSettings);
    saveVoiceSettings(voiceSettings);
  }, [voiceSettings]);

  useEffect(() => {
    saveHomeworkTasks(homeworkTasks);
  }, [homeworkTasks]);

  useEffect(() => {
    saveHomeworkSettings(homeworkSettings);
  }, [homeworkSettings]);

  useEffect(() => {
    saveFairyTalesState(fairyTalesState);
  }, [fairyTalesState]);

  const pushBrowserGuardState = () => {
    try {
      window.history.pushState({ inApp: true }, '');
    } catch {
      // Ignore in restricted environments
    }
  };

  const handleNavigate = (
    nextSection: AppSection,
    subject?: SubjectId,
    moduleTab?: SpecialModuleTab,
    quizSubject?: SubjectId | 'all'
  ) => {
    const resolvedSubject = subject ?? activeSubject;
    const resolvedModuleTab = moduleTab ?? activeModuleTab;
    const resolvedQuizSubject = nextSection === 'quizzes' ? (quizSubject ?? 'all') : 'all';

    setNavHistory((prev) => {
      const top = prev[prev.length - 1];
      if (
        top &&
        top.section === nextSection &&
        top.subject === resolvedSubject &&
        top.moduleTab === resolvedModuleTab &&
        top.quizSubject === resolvedQuizSubject
      ) {
        return prev;
      }
      pushBrowserGuardState();
      return [
        ...prev.slice(-19),
        {
          section: nextSection,
          subject: resolvedSubject,
          moduleTab: resolvedModuleTab,
          quizSubject: resolvedQuizSubject,
        },
      ];
    });

    setSection(nextSection);
    if (subject) setActiveSubject(subject);
    if (moduleTab) setActiveModuleTab(moduleTab);
    if (nextSection === 'quizzes') {
      setInitialQuizSubject(resolvedQuizSubject);
      if (!quizSubject) setInitialTopicTestId(null);
    } else {
      setInitialTopicTestId(null);
      setInitialQuizSubject('all');
    }
    if (nextSection !== 'games') {
      setActiveGameId(null);
    }
    if (nextSection !== 'textbooks') {
      setInitialPdfUrl(null);
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGame = (gameId: string | null) => {
    if (gameId !== null && activeGameId === null) {
      pushBrowserGuardState();
    }
    setActiveGameId(gameId);
    if (gameId !== null) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const canGoBack =
    voiceModalOpen ||
    mobileMenuOpen ||
    (section === 'tales' && taleOpen) ||
    (section === 'english-words' && englishTopicOpen) ||
    (section === 'textbooks' && pdfOpen) ||
    (section === 'quizzes' && quizInSubView) ||
    (section === 'games' && activeGameId !== null) ||
    navHistory.length > 1 ||
    section !== 'home';

  const handleBackAction = useCallback(
    (fromNativeHardware: boolean) => {
      if (voiceModalOpen) {
        setVoiceModalOpen(false);
        return;
      }
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        return;
      }
      if (section === 'tales' && taleOpen) {
        setTalesBackSignal((s) => s + 1);
        return;
      }
      if (section === 'english-words' && englishTopicOpen) {
        setEnglishBackSignal((s) => s + 1);
        return;
      }
      if (section === 'textbooks' && pdfOpen) {
        setTextbooksBackSignal((s) => s + 1);
        return;
      }
      if (section === 'quizzes' && quizInSubView) {
        setQuizBackSignal((s) => s + 1);
        return;
      }
      if (section === 'games' && activeGameId !== null) {
        setActiveGameId(null);
        return;
      }
      if (navHistory.length > 1) {
        const nextHistory = navHistory.slice(0, -1);
        const prevSnap = nextHistory[nextHistory.length - 1];
        setNavHistory(nextHistory);
        setSection(prevSnap.section);
        setActiveSubject(prevSnap.subject);
        setActiveModuleTab(prevSnap.moduleTab);
        setInitialQuizSubject(prevSnap.quizSubject);
        setInitialTopicTestId(null);
        setInitialPdfUrl(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (section !== 'home') {
        setSection('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (fromNativeHardware && Capacitor.isNativePlatform()) {
        void CapacitorApp.minimizeApp().catch(() => {
          void CapacitorApp.exitApp().catch(() => {});
        });
      }
    },
    [
      voiceModalOpen,
      mobileMenuOpen,
      section,
      taleOpen,
      englishTopicOpen,
      pdfOpen,
      quizInSubView,
      activeGameId,
      navHistory,
    ]
  );

  const backActionRef = useRef(handleBackAction);
  backActionRef.current = handleBackAction;

  // Bind Android hardware Back button (triangle) & browser popstate
  useEffect(() => {
    let listenerHandle: { remove: () => Promise<void> } | null = null;

    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('backButton', () => {
        backActionRef.current(true);
      }).then((handle) => {
        listenerHandle = handle;
      });
    }

    const handlePopState = () => {
      backActionRef.current(false);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (listenerHandle) {
        void listenerHandle.remove();
      }
    };
  }, []);

  const handleCompleteLesson = (lessonId: string) => {
    setProgress((prev) => {
      if (prev.completedLessons.includes(lessonId)) return prev;
      return {
        ...prev,
        completedLessons: [...prev.completedLessons, lessonId],
        starsEarned: prev.starsEarned + 1,
        points: prev.points + 10,
      };
    });
  };

  const handleRewardStar = (stars: number, pts = 5) => {
    setProgress((prev) => ({
      ...prev,
      gamesPlayed: prev.gamesPlayed + 1,
      starsEarned: prev.starsEarned + stars,
      points: prev.points + pts,
    }));
  };

  const handleSentenceBuilt = () => {
    setProgress((prev) => ({
      ...prev,
      sentencesBuilt: prev.sentencesBuilt + 1,
      starsEarned: prev.starsEarned + 2,
      points: prev.points + 15,
    }));
  };

  const handleSmartLessonDone = () => {
    setProgress((prev) => ({
      ...prev,
      smartLessonsCompleted: prev.smartLessonsCompleted + 1,
      starsEarned: prev.starsEarned + 3,
      points: prev.points + 25,
    }));
  };

  const handleToggleLearnedWord = (wordId: string) => {
    setProgress((prev) => {
      const exists = prev.learnedWords.includes(wordId);
      return {
        ...prev,
        learnedWords: exists
          ? prev.learnedWords.filter((id) => id !== wordId)
          : [...prev.learnedWords, wordId],
        points: exists ? prev.points : prev.points + 5,
      };
    });
  };

  const handleCompleteTopicTest = (record: QuizAttemptRecord) => {
    setProgress((prev) => {
      const existing = prev.quizBestScores[record.topicId] ?? 0;
      const earnedStars = record.score100 >= 80 ? 3 : record.score100 >= 50 ? 2 : 1;
      return {
        ...prev,
        starsEarned: prev.starsEarned + earnedStars,
        points: prev.points + Math.max(5, Math.round(record.score100 / 4)),
        quizBestScores: {
          ...prev.quizBestScores,
          [record.topicId]: Math.max(existing, record.score100),
        },
        quizHistory: [record, ...prev.quizHistory].slice(0, 100),
      };
    });
  };

  const activeNavMeta = ALL_NAV_ITEMS.find((i) => i.id === section) ?? ALL_NAV_ITEMS[0];

  const nextSchoolInfo = getNextSchoolDateInfo();
  const nextSchoolCombinedTasks = buildScheduleTasksForDate(
    nextSchoolInfo.dateIso,
    nextSchoolInfo.schoolDay,
    schedule,
    homeworkTasks
  );
  const homeworkPendingCount = nextSchoolCombinedTasks.filter(
    (t) => !isHomeworkTaskCompleted(t)
  ).length;
  const talesReadCount = fairyTalesState.readTaleIds.length;

  return (
    <div className="flex min-h-screen flex-col bg-[#EEF2FF] text-slate-900">
      {/* Sticky Top App Bar + Horizontal Tablet/Desktop Navigation (HUNTR/X Stage) */}
      <header className="sticky top-0 z-30 border-b border-indigo-400/25 bg-[#121633] text-white shadow-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Zone 1: Visual Back Button + Brand Icon & HUNTR/X Class Name */}
          <div className="flex items-center gap-2 min-w-0">
            {canGoBack && (
              <button
                type="button"
                onClick={() => handleBackAction(false)}
                aria-label="Назад на попередній екран"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 text-xs font-bold text-white hover:bg-white/20 active:scale-95 shrink-0"
              >
                <ArrowLeft className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span className="hidden sm:inline">Назад</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="inline-flex min-h-[44px] items-center gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              <span className="h-9 w-9 overflow-hidden rounded-xl border border-amber-300/70 bg-[#1B224B] shadow-sm">
                <img
                  src={HUNTRIX_POSTER_MAIN}
                  alt="HUNTR/X — Ніка 1-Г"
                  className="h-full w-full object-cover object-top"
                  style={{
                    transform: 'scale(1.45)',
                    transformOrigin: '48% 18%',
                  }}
                />
              </span>
              <span>
                Ніка · <span className="text-amber-300">HUNTR/X</span> 1-Г
              </span>
            </button>

            <span className="hidden sm:inline-flex md:hidden items-center rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-indigo-100 truncate">
              {activeNavMeta.label}
            </span>
          </div>

          {/* Zone 3: Voice + Quizzes Quick Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setVoiceModalOpen(true)}
              aria-label="Налаштування голосу озвучки"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20 whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-4 w-4 text-teal-300" aria-hidden="true" />
              <span className="hidden sm:inline">Голос</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('quizzes', undefined, undefined, 'all')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 ${
                section === 'quizzes'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              }`}
            >
              <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Тести</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Закрити меню' : 'Відкрити всі розділи'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Tablet & Desktop Horizontal Top Navigation Strip */}
        <nav
          aria-label="Навігація по розділах"
          className="hidden md:block border-t border-white/10 bg-[#181E46]"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 sm:px-6 no-scrollbar">
            {ALL_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition-all active:scale-[0.98] whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-400 text-slate-950 shadow-sm'
                      : 'bg-white/10 text-indigo-100 border border-white/10 hover:border-amber-300/60 hover:bg-white/15'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                      isActive
                        ? 'bg-slate-950/15 text-slate-950'
                        : `${item.iconBg} ${item.iconColor}`
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

      </header>

      {/* Full-Width Content + Footer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-10">
            {section === 'home' && (
              <HomeView
                progress={progress}
                schedule={schedule}
                bells={bells}
                birthdays={birthdays}
                homeworkPendingCount={homeworkPendingCount}
                talesReadCount={talesReadCount}
                onNavigate={handleNavigate}
                onOpenTopicTest={(topicId) => {
                  pushBrowserGuardState();
                  setInitialTopicTestId(topicId);
                  setNavHistory((prev) => [
                    ...prev.slice(-19),
                    {
                      section: 'quizzes',
                      subject: activeSubject,
                      moduleTab: activeModuleTab,
                      quizSubject: 'all',
                    },
                  ]);
                  setSection('quizzes');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}
            {section === 'homework' && (
              <HomeworkView
                schedule={schedule}
                tasks={homeworkTasks}
                settings={homeworkSettings}
                chimesEnabled={voiceSettings.chimesEnabled}
                onSaveTasks={setHomeworkTasks}
                onSaveSettings={setHomeworkSettings}
                onRewardStar={handleRewardStar}
              />
            )}
            {section === 'tales' && (
              <FairyTalesView
                state={fairyTalesState}
                chimesEnabled={voiceSettings.chimesEnabled}
                backSignal={talesBackSignal}
                onTaleOpenChange={setTaleOpen}
                onUpdateState={setFairyTalesState}
                onRewardStar={handleRewardStar}
              />
            )}
            {section === 'schedule' && (
              <ScheduleView
                schedule={schedule}
                bells={bells}
                onSaveSchedule={setSchedule}
                onSaveBells={setBells}
                onOpenSchedulePdf={() => {
                  setInitialPdfUrl(ZOOM_MEETING.schedulePdfUrl);
                  handleNavigate('textbooks');
                }}
              />
            )}
            {section === 'subjects' && (
              <SubjectsView
                activeSubject={activeSubject}
                completedLessons={progress.completedLessons}
                customTasks={customTasks}
                chimesEnabled={voiceSettings.chimesEnabled}
                onSelectSubject={setActiveSubject}
                onCompleteLesson={handleCompleteLesson}
                onSaveCustomTasks={setCustomTasks}
              />
            )}
            {section === 'modules' && (
              <SpecialModulesView
                activeTab={activeModuleTab}
                chimesEnabled={voiceSettings.chimesEnabled}
                onSelectTab={setActiveModuleTab}
                onSentenceBuilt={handleSentenceBuilt}
                onSmartLessonDone={handleSmartLessonDone}
              />
            )}
            {section === 'dictionary' && (
              <DictionaryView
                learnedWords={progress.learnedWords}
                customWords={customWords}
                chimesEnabled={voiceSettings.chimesEnabled}
                onToggleLearned={handleToggleLearnedWord}
                onSaveCustomWords={setCustomWords}
              />
            )}
            {section === 'english-words' && (
              <EnglishWordsView
                chimesEnabled={voiceSettings.chimesEnabled}
                backSignal={englishBackSignal}
                onTopicOpenChange={setEnglishTopicOpen}
                onRewardStar={handleRewardStar}
              />
            )}
            {section === 'textbooks' && (
              <TextbooksView
                customTextbooks={customTextbooks}
                initialPdfUrl={initialPdfUrl}
                backSignal={textbooksBackSignal}
                onPdfOpenChange={setPdfOpen}
                onSaveCustomTextbooks={setCustomTextbooks}
                onOpenTopicTest={(topicId) => {
                  setInitialTopicTestId(topicId);
                  handleNavigate('quizzes', undefined, undefined, 'all');
                }}
              />
            )}
            {section === 'games' && (
              <GamesView
                starsEarned={progress.starsEarned}
                gamesPlayed={progress.gamesPlayed}
                chimesEnabled={voiceSettings.chimesEnabled}
                activeGameId={activeGameId}
                onSelectGame={handleSelectGame}
                onRewardStar={handleRewardStar}
              />
            )}
            {section === 'calendar' && <CalendarView />}
            {section === 'birthdays' && (
              <BirthdaysView
                birthdays={birthdays}
                chimesEnabled={voiceSettings.chimesEnabled}
                onSaveBirthdays={setBirthdays}
              />
            )}
            {section === 'quizzes' && (
              <QuizView
                bestScores={progress.quizBestScores}
                customTests={customTests}
                initialTopicId={initialTopicTestId}
                initialSubject={initialQuizSubject}
                chimesEnabled={voiceSettings.chimesEnabled}
                backSignal={quizBackSignal}
                onSubViewChange={setQuizInSubView}
                onCompleteTopicTest={handleCompleteTopicTest}
                onSaveCustomTests={setCustomTests}
              />
            )}
            {section === 'achievements' && (
              <AchievementsView
                progress={progress}
                totalTopicsCount={ALL_TOPIC_TESTS.length + customTests.length}
              />
            )}
          </main>

          {/* Footer with Mandatory Disclaimer */}
          <footer className="border-t border-indigo-400/20 bg-[#121633] text-indigo-100 pb-20 md:pb-0">
            <div className="mx-auto max-w-6xl space-y-3 px-4 py-6 text-xs sm:px-6">
              <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
                <div className="font-bold text-amber-300">
                  HUNTR/X · {CLASS_INFO.className} · {CLASS_INFO.school} · {CLASS_INFO.academicYear}{' '}
                  навчальний рік
                </div>
                <div className="text-indigo-200">
                  Наставниці: Румі, Міра, Зої · Керівник: {CLASS_INFO.teacher}
                </div>
              </div>
              <p className="border-t border-white/10 pt-3 leading-relaxed text-indigo-200/80">
                Персональний 100% офлайн-простір у стилі HUNTR/X створено спеціально для Ніки (6 років,
                1-Г клас). Усі фото домашніх завдань, закладки та прогрес зберігаються виключно на цьому
                пристрої без доступу до інтернету. Авторські права на підручники належать відповідним
                правовласникам.
              </p>
            </div>
          </footer>
      </div>

      {/* Phone Full Sections Bottom Sheet (opened by Header Menu or Bottom "Ще") */}
      {mobileMenuOpen && (
        <>
          <button
            type="button"
            aria-label="Закрити меню"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs md:hidden"
          />
          <nav
            aria-label="Усі розділи застосунку"
            className="fixed inset-x-0 bottom-16 z-40 rounded-t-3xl border-t border-indigo-400/30 bg-[#141A3B] px-4 py-4 text-white shadow-2xl md:hidden max-h-[72dvh] overflow-y-auto"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-sm font-bold text-amber-300">
                HUNTR/X · Усі розділи 1-Г класу
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Закрити розділи"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ALL_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex min-h-[54px] items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-colors ${
                      isActive
                        ? 'border-amber-300 bg-amber-400 font-bold text-slate-950'
                        : 'border-white/10 bg-white/5 text-white hover:bg-white/10'
                    }`}
                  >
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isActive ? 'bg-slate-950/15 text-slate-950' : item.iconBg
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${isActive ? 'text-slate-950' : item.iconColor}`}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-bold leading-tight">
                        {item.label}
                      </span>
                      <span
                        className={`block truncate text-[10px] font-medium ${
                          isActive ? 'text-slate-900' : 'text-indigo-200'
                        }`}
                      >
                        {item.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </>
      )}

      {/* Phone Sticky Bottom Quick-Dock: Головна, Розклад, Підручники, Ігри, Ще */}
      <nav
        aria-label="Нижнє меню навігації"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-5 items-center border-t border-indigo-400/25 bg-[#121633]/95 backdrop-blur-md md:hidden"
      >
        {[
          { id: 'home' as const, label: 'Головна', icon: Home },
          { id: 'schedule' as const, label: 'Розклад', icon: Clock },
          { id: 'textbooks' as const, label: 'Підручники', icon: Library },
          { id: 'games' as const, label: 'Ігри', icon: Gamepad2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id && !mobileMenuOpen;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigate(tab.id)}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                active ? 'text-amber-300' : 'text-indigo-200 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate max-w-full px-1">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
            mobileMenuOpen ||
            !(['home', 'schedule', 'textbooks', 'games'] as AppSection[]).includes(section)
              ? 'text-amber-300'
              : 'text-indigo-200 hover:text-white'
          }`}
        >
          <LayoutGrid className="h-5 w-5" aria-hidden="true" />
          <span>Ще</span>
        </button>
      </nav>

      <VoiceSettingsModal
        open={voiceModalOpen}
        settings={voiceSettings}
        onChange={setVoiceSettings}
        onClose={() => setVoiceModalOpen(false)}
      />

      {(speechState.speaking || speechState.error) && (
        <div className="fixed right-4 bottom-20 md:bottom-4 z-40 flex max-w-sm items-center gap-3 rounded-2xl border border-amber-300/60 bg-[#141A3B] px-4 py-3 text-white shadow-xl">
          <Volume2 className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
          <div className="min-w-0 flex-1 text-xs">
            {speechState.error ? (
              <p className="font-semibold text-amber-200">{speechState.error}</p>
            ) : (
              <p className="truncate font-semibold text-white">
                HUNTR/X читає: {speechState.text}
              </p>
            )}
          </div>
          {speechState.speaking ? (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-rose-500 px-2.5 text-xs font-bold text-white"
            >
              <Square className="h-3 w-3 fill-white" aria-hidden="true" />
              Стоп
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  clearSpeechError();
                  setVoiceModalOpen(true);
                }}
                className="min-h-[36px] rounded-lg bg-amber-400 px-2.5 text-xs font-bold text-slate-950"
              >
                Голос
              </button>
              <button
                type="button"
                onClick={clearSpeechError}
                aria-label="Закрити сповіщення"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-indigo-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}

export default App;
