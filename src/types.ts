export type AppSection =
  | 'home'
  | 'homework'
  | 'tales'
  | 'schedule'
  | 'subjects'
  | 'modules'
  | 'dictionary'
  | 'english-words'
  | 'textbooks'
  | 'games'
  | 'calendar'
  | 'birthdays'
  | 'quizzes'
  | 'achievements';

export type SpecialModuleTab =
  | 'teach-me'
  | 'alphabet'
  | 'build-sentence'
  | 'smart-helper'
  | 'numbers-lab'
  | 'audio-explorer';

export type SubjectId = 'ukrainian' | 'math' | 'nature' | 'english';

export type DayOfWeek = 1 | 2 | 3 | 4 | 5;

export interface BellSlot {
  lessonNumber: number;
  start: string;
  end: string;
}

export interface ScheduleLesson {
  id: string;
  lessonNumber: number;
  subject: string;
  roomOrNote?: string;
}

export type WeeklySchedule = Record<DayOfWeek, ScheduleLesson[]>;

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: 'state' | 'folk' | 'school';
  description: string;
}

export interface LetterItem {
  upper: string;
  lower: string;
  soundType: 'vowel' | 'consonant' | 'sign';
  exampleWord: string;
  syllables: string;
  emoji: string;
  extraWords?: Array<{ word: string; syllables: string; emoji: string }>;
  funFact?: string;
  tongueTwister?: string;
}

export interface DictationItem {
  id: string;
  title: string;
  text: string;
  hint: string;
}

export interface SpellingRuleItem {
  id: string;
  title: string;
  rule: string;
  examples: string[];
  question: string;
  options: string[];
  correctIndex: number;
}

export interface NatureTopic {
  id: string;
  title: string;
  category: string;
  summary: string;
  facts: string[];
  question: string;
  options: string[];
  correctIndex: number;
}

export interface EnglishWord {
  word: string;
  transcription: string;
  ukrainian: string;
  unit: string;
  example: string;
}

export type DictionaryCategory =
  | 'Школа'
  | 'Кольори'
  | 'Числа'
  | 'Тварини'
  | 'Природа'
  | 'Сім’я'
  | 'Їжа'
  | 'Україна і світ';

export interface DictionaryEntry {
  id: string;
  word: string;
  syllables: string;
  stressedWord: string;
  english: string;
  emoji: string;
  colorHex?: string;
  category: DictionaryCategory;
  example: string;
  hint: string;
}

export interface TeachMeItem {
  id: string;
  subject: SubjectId;
  category: string;
  symbol: string;
  title: string;
  subtitle: string;
  explanation: string;
  funFact: string;
  spokenText: string;
  lang?: 'uk-UA' | 'en-US';
  checkQuestion?: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface SentencePuzzle {
  id: string;
  subject: SubjectId;
  target: string;
  hint: string;
  theme: string;
  emoji: string;
  lang?: 'uk-UA' | 'en-US';
}

export interface TextbookTopic {
  id: string;
  textbookId: string;
  title: string;
  pages: string;
  startPage: number;
  summary: string;
  keyRule: string;
  illustrationEmoji: string;
  practicePrompt: string;
  practiceAnswer: string;
  miniGamePrompt: string;
  miniGamePairs: Array<{ left: string; right: string }>;
}

export interface TextbookItem {
  id: string;
  title: string;
  authors: string;
  year: number;
  subject: SubjectId;
  part?: string;
  pagesCount: number;
  pdfUrl: string;
  coverAccent: string;
  description: string;
  topics: TextbookTopic[];
}

export type QuestionType = 'choice' | 'truefalse' | 'fill';

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TopicTestDefinition {
  topicId: string;
  textbookId: string;
  subject: SubjectId;
  textbookTitle: string;
  topicTitle: string;
  questionPool: QuizQuestion[];
}

export interface QuizAttemptRecord {
  id: string;
  dateIso: string;
  topicId: string;
  topicTitle: string;
  textbookTitle: string;
  subject: SubjectId;
  correctCount: number;
  totalCount: number;
  score100: number;
}

export interface CustomTask {
  id: string;
  subject: SubjectId;
  title: string;
  question: string;
  answer: string;
}

export interface VoiceSettings {
  ukVoiceURI: string;
  enVoiceURI: string;
  rate: number;
  pitch: number;
  chimesEnabled: boolean;
}

export interface StudentProgress {
  completedLessons: string[];
  learnedWords: string[];
  gamesPlayed: number;
  starsEarned: number;
  points: number;
  sentencesBuilt: number;
  smartLessonsCompleted: number;
  quizBestScores: Record<string, number>;
  quizHistory: QuizAttemptRecord[];
}

export interface BirthdayEntry {
  id: string;
  name: string;
  role: 'student' | 'teacher';
  month: number; // 1..12
  day: number; // 1..31
  wish?: string;
}

export interface HomeworkTask {
  id: string;
  dateIso: string; // YYYY-MM-DD
  schoolDay: DayOfWeek;
  lessonNumber: number;
  subject: string;
  assignmentText: string;
  checkedDone: boolean;
  hasPhoto: boolean;
  photoUpdatedAt?: string;
  completedAt?: string;
  isCustom?: boolean;
}

export interface HomeworkSettings {
  academicYearStartDate: string; // YYYY-MM-DD
  academicYearEndDate: string; // YYYY-MM-DD (configurable by parents)
  parentPin: string;
  celebratedDates: string[];
}

export interface FairyTale {
  id: string;
  number: number;
  title: string;
  origin?: string;
  category: 'Чарівні казки' | 'Казки про тварин' | 'Побутові та мудрі казки';
  readingMinutes: number;
  sceneTheme: 'forest' | 'hut' | 'river' | 'castle' | 'meadow' | 'winter';
  mainHeroEmoji: string;
  secondaryEmoji: string;
  paragraphs: string[];
  moral: string;
  nikaQuestion: {
    prompt: string;
    options: string[];
    correctIndex: number;
  };
}

export interface FairyTalesState {
  readTaleIds: string[];
  favoriteTaleIds: string[];
  bookmarks: Record<string, number>;
  fontSize: 'md' | 'lg' | 'xl';
}

