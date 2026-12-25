import {
  BellSlot,
  BirthdayEntry,
  CustomTask,
  DictionaryEntry,
  FairyTalesState,
  HomeworkSettings,
  HomeworkTask,
  StudentProgress,
  TextbookItem,
  TopicTestDefinition,
  VoiceSettings,
  WeeklySchedule,
} from '../types';
import { DEFAULT_VOICE_SETTINGS } from './speech';

const PROGRESS_KEY = 'lyceum6_1g_progress_v2';
const SCHEDULE_KEY = 'lyceum6_1g_schedule_v1';
const BELLS_KEY = 'lyceum6_1g_bells_v1';
const CUSTOM_WORDS_KEY = 'lyceum6_1g_custom_words_v1';
const CUSTOM_BOOKS_KEY = 'lyceum6_1g_custom_books_v1';
const CUSTOM_TASKS_KEY = 'lyceum6_1g_custom_tasks_v1';
const CUSTOM_TESTS_KEY = 'lyceum6_1g_custom_tests_v1';
const VOICE_SETTINGS_KEY = 'lyceum6_1g_voice_v1';
const BIRTHDAYS_KEY = 'lyceum6_1g_birthdays_v2';
const HOMEWORK_TASKS_KEY = 'nika_1g_homework_tasks_v1';
const HOMEWORK_SETTINGS_KEY = 'nika_1g_homework_settings_v1';
const FAIRY_TALES_KEY = 'nika_1g_fairy_tales_v1';

export function loadBirthdays(fallback: BirthdayEntry[]): BirthdayEntry[] {
  return safeRead<BirthdayEntry[]>(BIRTHDAYS_KEY, fallback);
}

export function saveBirthdays(entries: BirthdayEntry[]): void {
  safeWrite(BIRTHDAYS_KEY, entries);
}

const DEFAULT_PROGRESS: StudentProgress = {
  completedLessons: [],
  learnedWords: [],
  gamesPlayed: 0,
  starsEarned: 0,
  points: 0,
  sentencesBuilt: 0,
  smartLessonsCompleted: 0,
  quizBestScores: {},
  quizHistory: [],
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadProgress(): StudentProgress {
  const parsed = safeRead<Partial<StudentProgress>>(PROGRESS_KEY, DEFAULT_PROGRESS);
  return {
    completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
    learnedWords: Array.isArray(parsed.learnedWords) ? parsed.learnedWords : [],
    gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
    starsEarned: typeof parsed.starsEarned === 'number' ? parsed.starsEarned : 0,
    points: typeof parsed.points === 'number' ? parsed.points : 0,
    sentencesBuilt: typeof parsed.sentencesBuilt === 'number' ? parsed.sentencesBuilt : 0,
    smartLessonsCompleted:
      typeof parsed.smartLessonsCompleted === 'number' ? parsed.smartLessonsCompleted : 0,
    quizBestScores:
      parsed.quizBestScores && typeof parsed.quizBestScores === 'object'
        ? parsed.quizBestScores
        : {},
    quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
  };
}

export function saveProgress(progress: StudentProgress): void {
  safeWrite(PROGRESS_KEY, progress);
}

export function loadWeeklySchedule(fallback: WeeklySchedule): WeeklySchedule {
  const loaded = safeRead<WeeklySchedule>(SCHEDULE_KEY, fallback);
  const migrated: WeeklySchedule = { ...loaded };
  ([1, 2, 3, 4, 5] as const).forEach((day) => {
    const items = Array.isArray(migrated[day]) ? migrated[day] : fallback[day];
    migrated[day] = items.map((item) =>
      item.subject.trim().toUpperCase() === 'ЯДС'
        ? { ...item, subject: 'Я досліджую світ', roomOrNote: item.roomOrNote || 'Підручник Гільберг' }
        : item
    );
  });
  const thu = migrated[4];
  const hasNatureThu = thu.some(
    (l) => l.subject.toLowerCase().includes('досліджу') || l.subject.toUpperCase() === 'ЯДС'
  );
  if (!hasNatureThu && thu.length === 4 && thu.some((l) => l.id === 'thu-1')) {
    migrated[4] = [
      ...thu,
      { id: 'thu-5', lessonNumber: 5, subject: 'Я досліджую світ', roomOrNote: 'Підручник Гільберг' },
    ];
  }
  return migrated;
}

export function saveWeeklySchedule(schedule: WeeklySchedule): void {
  safeWrite(SCHEDULE_KEY, schedule);
}

export function loadBells(fallback: BellSlot[]): BellSlot[] {
  return safeRead<BellSlot[]>(BELLS_KEY, fallback);
}

export function saveBells(bells: BellSlot[]): void {
  safeWrite(BELLS_KEY, bells);
}

export function loadCustomWords(): DictionaryEntry[] {
  return safeRead<DictionaryEntry[]>(CUSTOM_WORDS_KEY, []);
}

export function saveCustomWords(words: DictionaryEntry[]): void {
  safeWrite(CUSTOM_WORDS_KEY, words);
}

export function loadCustomTextbooks(): TextbookItem[] {
  return safeRead<TextbookItem[]>(CUSTOM_BOOKS_KEY, []);
}

export function saveCustomTextbooks(books: TextbookItem[]): void {
  safeWrite(CUSTOM_BOOKS_KEY, books);
}

export function loadCustomTasks(): CustomTask[] {
  return safeRead<CustomTask[]>(CUSTOM_TASKS_KEY, []);
}

export function saveCustomTasks(tasks: CustomTask[]): void {
  safeWrite(CUSTOM_TASKS_KEY, tasks);
}

export function loadCustomTests(): TopicTestDefinition[] {
  return safeRead<TopicTestDefinition[]>(CUSTOM_TESTS_KEY, []);
}

export function saveCustomTests(tests: TopicTestDefinition[]): void {
  safeWrite(CUSTOM_TESTS_KEY, tests);
}

export function loadVoiceSettings(): VoiceSettings {
  return {
    ...DEFAULT_VOICE_SETTINGS,
    ...safeRead<Partial<VoiceSettings>>(VOICE_SETTINGS_KEY, {}),
  };
}

export function saveVoiceSettings(settings: VoiceSettings): void {
  safeWrite(VOICE_SETTINGS_KEY, settings);
}

export function loadHomeworkTasks(): HomeworkTask[] {
  const raw = safeRead<HomeworkTask[]>(HOMEWORK_TASKS_KEY, []);
  return Array.isArray(raw) ? raw : [];
}

export function saveHomeworkTasks(tasks: HomeworkTask[]): void {
  safeWrite(HOMEWORK_TASKS_KEY, tasks);
}

const DEFAULT_HOMEWORK_SETTINGS: HomeworkSettings = {
  academicYearStartDate: '2026-09-01',
  academicYearEndDate: '2027-05-28',
  parentPin: '1234',
  celebratedDates: [],
};

export function loadHomeworkSettings(): HomeworkSettings {
  const parsed = safeRead<Partial<HomeworkSettings>>(
    HOMEWORK_SETTINGS_KEY,
    DEFAULT_HOMEWORK_SETTINGS
  );
  return {
    academicYearStartDate:
      typeof parsed.academicYearStartDate === 'string'
        ? parsed.academicYearStartDate
        : DEFAULT_HOMEWORK_SETTINGS.academicYearStartDate,
    academicYearEndDate:
      typeof parsed.academicYearEndDate === 'string'
        ? parsed.academicYearEndDate
        : DEFAULT_HOMEWORK_SETTINGS.academicYearEndDate,
    parentPin:
      typeof parsed.parentPin === 'string'
        ? parsed.parentPin
        : DEFAULT_HOMEWORK_SETTINGS.parentPin,
    celebratedDates: Array.isArray(parsed.celebratedDates) ? parsed.celebratedDates : [],
  };
}

export function saveHomeworkSettings(settings: HomeworkSettings): void {
  safeWrite(HOMEWORK_SETTINGS_KEY, settings);
}

const DEFAULT_FAIRY_TALES_STATE: FairyTalesState = {
  readTaleIds: [],
  favoriteTaleIds: [],
  bookmarks: {},
  fontSize: 'lg',
};

export function loadFairyTalesState(): FairyTalesState {
  const parsed = safeRead<Partial<FairyTalesState>>(FAIRY_TALES_KEY, DEFAULT_FAIRY_TALES_STATE);
  return {
    readTaleIds: Array.isArray(parsed.readTaleIds) ? parsed.readTaleIds : [],
    favoriteTaleIds: Array.isArray(parsed.favoriteTaleIds) ? parsed.favoriteTaleIds : [],
    bookmarks:
      parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
    fontSize:
      parsed.fontSize === 'md' || parsed.fontSize === 'lg' || parsed.fontSize === 'xl'
        ? parsed.fontSize
        : 'lg',
  };
}

export function saveFairyTalesState(state: FairyTalesState): void {
  safeWrite(FAIRY_TALES_KEY, state);
}

