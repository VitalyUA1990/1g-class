import { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Plus, RotateCcw, Sparkles, Trash2, Volume2 } from 'lucide-react';
import {
  ENGLISH_WORDS,
  NATURE_TOPICS,
  UKRAINIAN_ALPHABET,
  UKRAINIAN_DICTATIONS,
  UKRAINIAN_SPELLING_RULES,
} from '../data/curriculum';
import {
  GEOMETRY_SHAPES,
  GeometryShapeItem,
  MATH_PRACTICE_DRILLS,
  SYLLABLE_READING_DRILLS,
} from '../data/subjectsExtra5x';
import { CustomTask, LetterItem, SubjectId } from '../types';
import { playGentleRetryChime, playSoftTap, playSuccessChime } from '../utils/soundEffects';
import { speakText } from '../utils/speech';
import { HuntrixHeroAvatar } from './HuntrixTeam';

interface SubjectsViewProps {
  activeSubject: SubjectId;
  completedLessons: string[];
  customTasks: CustomTask[];
  chimesEnabled: boolean;
  onSelectSubject: (subject: SubjectId) => void;
  onCompleteLesson: (lessonId: string) => void;
  onSaveCustomTasks: (tasks: CustomTask[]) => void;
}

const SUBJECT_TABS: { id: SubjectId; label: string }[] = [
  { id: 'ukrainian', label: 'Українська мова' },
  { id: 'math', label: 'Математика' },
  { id: 'nature', label: 'Я досліджую світ' },
  { id: 'english', label: 'Англійська мова' },
];

const VOWEL_LETTERS = ['А', 'О', 'У', 'Е', 'И', 'І', 'Я', 'Ю', 'Є', 'Ї'];
const CONSONANT_STARTERS = [
  'М', 'Н', 'Л', 'С', 'К', 'П', 'Р', 'Т', 'В', 'Б',
  'Д', 'З', 'Ж', 'Ш', 'Ч', 'Г', 'Х', 'Й', 'Ф', 'Ц',
];

function PaginationBar({
  page,
  totalPages,
  onChange,
  compact = false,
}: {
  page: number;
  totalPages: number;
  onChange: (nextPage: number) => void;
  compact?: boolean;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className={`flex items-center justify-between gap-2 ${compact ? 'pt-2' : 'pt-3'}`}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(Math.max(1, page - 1))}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Назад
      </button>
      <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
        Стор. {page} / {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
      >
        Далі
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function renderGeometrySvg(svg: GeometryShapeItem['svg']) {
  switch (svg) {
    case 'triangle':
      return <polygon points="18,4 32,31 4,31" fill="#0057B7" />;
    case 'square':
      return <rect x="6" y="6" width="24" height="24" fill="#F59E0B" rx="2" />;
    case 'rect':
      return <rect x="3" y="9" width="30" height="18" fill="#10B981" rx="2" />;
    case 'circle':
      return <circle cx="18" cy="18" r="13" fill="#6366F1" />;
    case 'oval':
      return <ellipse cx="18" cy="18" rx="15" ry="9" fill="#EC4899" />;
    case 'rhombus':
      return <polygon points="18,3 32,18 18,33 4,18" fill="#0EA5E9" />;
    case 'trapezoid':
      return <polygon points="10,8 26,8 33,29 3,29" fill="#14B8A6" />;
    case 'pentagon':
      return <polygon points="18,4 32,14 27,31 9,31 4,14" fill="#8B5CF6" />;
    case 'hexagon':
      return <polygon points="10,5 26,5 33,18 26,31 10,31 3,18" fill="#F97316" />;
    case 'star':
      return (
        <polygon
          points="18,3 22,13 33,13 24,20 27,31 18,24 9,31 12,20 3,13 14,13"
          fill="#EAB308"
        />
      );
    case 'semicircle':
      return <path d="M 4 24 A 14 14 0 0 1 32 24 Z" fill="#0057B7" />;
    case 'segment':
      return (
        <g stroke="#0F172A" strokeWidth="3" strokeLinecap="round">
          <line x1="6" y1="18" x2="30" y2="18" />
          <circle cx="6" cy="18" r="3" fill="#0057B7" stroke="none" />
          <circle cx="30" cy="18" r="3" fill="#0057B7" stroke="none" />
        </g>
      );
    case 'ray':
      return (
        <g stroke="#0057B7" strokeWidth="3" strokeLinecap="round">
          <line x1="6" y1="22" x2="30" y2="12" />
          <polygon points="33,11 25,10 28,17" fill="#0057B7" stroke="none" />
          <circle cx="6" cy="22" r="3.5" fill="#F59E0B" stroke="none" />
        </g>
      );
    case 'line':
      return (
        <g stroke="#059669" strokeWidth="3" strokeLinecap="round">
          <line x1="3" y1="18" x2="33" y2="18" />
          <polygon points="2,18 8,14 8,22" fill="#059669" stroke="none" />
          <polygon points="34,18 28,14 28,22" fill="#059669" stroke="none" />
        </g>
      );
    case 'polyline':
      return (
        <polyline
          points="4,27 12,10 22,25 32,9"
          fill="none"
          stroke="#7C3AED"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'angle':
      return (
        <g>
          <polyline
            points="30,27 8,27 25,8"
            fill="none"
            stroke="#0057B7"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="27" r="3" fill="#F59E0B" />
        </g>
      );
    case 'cube':
      return (
        <g stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round">
          <polygon points="18,4 31,10 18,16 5,10" fill="#93C5FD" />
          <polygon points="5,10 18,16 18,32 5,26" fill="#3B82F6" />
          <polygon points="31,10 18,16 18,32 31,26" fill="#1D4ED8" />
        </g>
      );
    case 'sphere':
      return (
        <g>
          <circle cx="18" cy="18" r="13" fill="#6366F1" />
          <ellipse cx="18" cy="18" rx="13" ry="5" fill="none" stroke="#E0E7FF" strokeWidth="1.8" />
          <circle cx="13" cy="13" r="3" fill="#C7D2FE" opacity="0.7" />
        </g>
      );
    case 'cylinder':
      return (
        <g stroke="#0F172A" strokeWidth="1.6">
          <path d="M8,10 L8,26 A10,4 0 0 0 28,26 L28,10 Z" fill="#10B981" />
          <ellipse cx="18" cy="10" rx="10" ry="4" fill="#6EE7B7" />
        </g>
      );
    case 'cone':
      return (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="18,4 29,27 7,27" fill="#F97316" />
          <ellipse cx="18" cy="27" rx="11" ry="4" fill="#FDBA74" />
        </g>
      );
  }
}

export function SubjectsView({
  activeSubject,
  completedLessons,
  customTasks,
  chimesEnabled,
  onSelectSubject,
  onCompleteLesson,
  onSaveCustomTasks,
}: SubjectsViewProps) {
  // Ukrainian state
  const [selectedLetter, setSelectedLetter] = useState<LetterItem>(UKRAINIAN_ALPHABET[0]);
  const [consonantPick, setConsonantPick] = useState('М');
  const [vowelPick, setVowelPick] = useState('А');
  const [syllableAnswers, setSyllableAnswers] = useState<Record<string, number>>({});
  const [syllablePage, setSyllablePage] = useState(1);
  const [spellingAnswers, setSpellingAnswers] = useState<Record<string, number>>({});
  const [spellingPage, setSpellingPage] = useState(1);
  const [dictationInputs, setDictationInputs] = useState<Record<string, string>>({});
  const [dictationPage, setDictationPage] = useState(1);

  // Math state
  const [abacusValue, setAbacusValue] = useState(7);
  const [houseNumber, setHouseNumber] = useState(6);
  const [clockHour, setClockHour] = useState(8);
  const [coinTotal, setCoinTotal] = useState(0);
  const [geometryPage, setGeometryPage] = useState(1);
  const [mathDrillAnswers, setMathDrillAnswers] = useState<Record<string, number>>({});
  const [mathDrillPage, setMathDrillPage] = useState(1);

  // Nature state
  const [natureCategory, setNatureCategory] = useState<string>('Усі');
  const [naturePage, setNaturePage] = useState(1);
  const [natureAnswers, setNatureAnswers] = useState<Record<string, number>>({});

  // English state
  const [englishUnit, setEnglishUnit] = useState<string>('Усі');
  const [englishPage, setEnglishPage] = useState(1);

  // Custom Task builder state
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskQuestion, setNewTaskQuestion] = useState('');
  const [newTaskAnswer, setNewTaskAnswer] = useState('');
  const [revealedCustomIds, setRevealedCustomIds] = useState<Record<string, boolean>>({});

  const combinedSyllable = `${consonantPick}${vowelPick.toLowerCase()}`;
  const numberPairs: Array<[number, number]> = [];
  for (let i = 1; i < houseNumber; i++) {
    numberPairs.push([i, houseNumber - i]);
  }

  // Paginated slices
  const SYLLABLE_PAGE_SIZE = 5;
  const syllableTotalPages = Math.ceil(SYLLABLE_READING_DRILLS.length / SYLLABLE_PAGE_SIZE);
  const pagedSyllables = SYLLABLE_READING_DRILLS.slice(
    (syllablePage - 1) * SYLLABLE_PAGE_SIZE,
    syllablePage * SYLLABLE_PAGE_SIZE
  );

  const SPELLING_PAGE_SIZE = 5;
  const spellingTotalPages = Math.ceil(UKRAINIAN_SPELLING_RULES.length / SPELLING_PAGE_SIZE);
  const pagedSpellingRules = UKRAINIAN_SPELLING_RULES.slice(
    (spellingPage - 1) * SPELLING_PAGE_SIZE,
    spellingPage * SPELLING_PAGE_SIZE
  );

  const DICTATION_PAGE_SIZE = 5;
  const dictationTotalPages = Math.ceil(UKRAINIAN_DICTATIONS.length / DICTATION_PAGE_SIZE);
  const pagedDictations = UKRAINIAN_DICTATIONS.slice(
    (dictationPage - 1) * DICTATION_PAGE_SIZE,
    dictationPage * DICTATION_PAGE_SIZE
  );

  const GEOMETRY_PAGE_SIZE = 5;
  const geometryTotalPages = Math.ceil(GEOMETRY_SHAPES.length / GEOMETRY_PAGE_SIZE);
  const pagedGeometry = GEOMETRY_SHAPES.slice(
    (geometryPage - 1) * GEOMETRY_PAGE_SIZE,
    geometryPage * GEOMETRY_PAGE_SIZE
  );

  const MATH_DRILL_PAGE_SIZE = 4;
  const mathDrillTotalPages = Math.ceil(MATH_PRACTICE_DRILLS.length / MATH_DRILL_PAGE_SIZE);
  const pagedMathDrills = MATH_PRACTICE_DRILLS.slice(
    (mathDrillPage - 1) * MATH_DRILL_PAGE_SIZE,
    mathDrillPage * MATH_DRILL_PAGE_SIZE
  );

  const natureCategories = ['Усі', ...Array.from(new Set(NATURE_TOPICS.map((t) => t.category)))];
  const filteredNature =
    natureCategory === 'Усі'
      ? NATURE_TOPICS
      : NATURE_TOPICS.filter((t) => t.category === natureCategory);
  const NATURE_PAGE_SIZE = 6;
  const natureTotalPages = Math.max(1, Math.ceil(filteredNature.length / NATURE_PAGE_SIZE));
  const pagedNature = filteredNature.slice(
    (naturePage - 1) * NATURE_PAGE_SIZE,
    naturePage * NATURE_PAGE_SIZE
  );

  const unitsList = ['Усі', ...Array.from(new Set(ENGLISH_WORDS.map((w) => w.unit)))];
  const filteredEnglish =
    englishUnit === 'Усі' ? ENGLISH_WORDS : ENGLISH_WORDS.filter((w) => w.unit === englishUnit);
  const ENGLISH_PAGE_SIZE = 12;
  const englishTotalPages = Math.max(1, Math.ceil(filteredEnglish.length / ENGLISH_PAGE_SIZE));
  const pagedEnglish = filteredEnglish.slice(
    (englishPage - 1) * ENGLISH_PAGE_SIZE,
    englishPage * ENGLISH_PAGE_SIZE
  );

  const subjectCustomTasks = customTasks.filter((t) => t.subject === activeSubject);

  const handleAddCustomTask = () => {
    if (!newTaskTitle.trim() || !newTaskQuestion.trim()) return;
    const item: CustomTask = {
      id: `task-${Date.now()}`,
      subject: activeSubject,
      title: newTaskTitle.trim(),
      question: newTaskQuestion.trim(),
      answer: newTaskAnswer.trim() || 'Перевірено вчителем / батьками',
    };
    onSaveCustomTasks([...customTasks, item]);
    setNewTaskTitle('');
    setNewTaskQuestion('');
    setNewTaskAnswer('');
    setShowAddTask(false);
  };

  const renderSoundLabel = (soundType: LetterItem['soundType']) => {
    if (soundType === 'vowel') return 'Голосний звук';
    if (soundType === 'sign') return 'Знак м’якшення (без окремого звука)';
    return 'Приголосний звук';
  };

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-[#121633] via-[#1C2352] to-[#2B1B4A] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <HuntrixHeroAvatar heroId="zoey" sizeClass="h-16 w-16 sm:h-20 sm:w-20" />
            <div>
              <div className="text-xs font-bold text-teal-300">
                HUNTR/X Академія · Зої, Румі та Міра допомагають вчитись
              </div>
              <h1 className="mt-0.5 font-display text-2xl font-bold text-white sm:text-3xl">
                Інтерактивні предмети Ніки
              </h1>
              <p className="mt-1 text-sm text-indigo-200">
                Навчальні матеріали для Ніки (1-Г): 33 літери з озвученням, 15 правил, 15 диктантів, 20 задач, 25 тем природи й 85 англійських слів
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-white/10 p-1">
            {SUBJECT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectSubject(tab.id)}
                className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  activeSubject === tab.id
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-indigo-100 hover:bg-white/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* UKRAINIAN */}
      {activeSubject === 'ukrainian' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Alphabet Grid */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Українська абетка (33 літери)
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  Натисни літеру для вимови
                </span>
              </div>
              <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-11">
                {UKRAINIAN_ALPHABET.map((item) => {
                  const isActive = selectedLetter.upper === item.upper;
                  const isVowel = item.soundType === 'vowel';
                  return (
                    <button
                      key={item.upper}
                      type="button"
                      onClick={() => {
                        setSelectedLetter(item);
                        playSoftTap(chimesEnabled);
                        speakText(`${item.upper}. ${item.exampleWord}`, 'uk-UA');
                      }}
                      className={`flex min-h-[46px] items-center justify-center rounded-xl border text-base font-bold transition-colors ${
                        isActive
                          ? 'border-[#0057B7] bg-[#0057B7] text-white'
                          : isVowel
                            ? 'border-amber-200 bg-amber-50 text-amber-900 hover:border-amber-400'
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-300'
                      }`}
                    >
                      {item.upper}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Letter Detail (Enriched with extraWords, funFact, tongueTwister) */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-6xl font-bold text-[#0057B7]">
                      {selectedLetter.upper}
                      {selectedLetter.lower}
                    </span>
                    <span className="text-4xl" aria-hidden="true">
                      {selectedLetter.emoji}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(`${selectedLetter.upper}. ${selectedLetter.exampleWord}`, 'uk-UA')
                    }
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Volume2 className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
                    Вимовити
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-medium text-slate-500">
                    {renderSoundLabel(selectedLetter.soundType)}
                  </div>
                  <div className="text-2xl font-bold text-slate-900">
                    {selectedLetter.exampleWord}
                  </div>
                  <div className="font-mono text-sm text-slate-600">
                    По складах: {selectedLetter.syllables}
                  </div>
                </div>

                {selectedLetter.extraWords && selectedLetter.extraWords.length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-100 pt-3">
                    <div className="text-xs font-bold text-slate-500">Ще слова на цю літеру:</div>
                    <div className="flex flex-wrap gap-2">
                      {selectedLetter.extraWords.map((ew) => (
                        <button
                          key={ew.word}
                          type="button"
                          onClick={() => speakText(ew.word, 'uk-UA')}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 hover:border-blue-300 hover:bg-blue-50"
                        >
                          <span aria-hidden="true">{ew.emoji}</span>
                          <span>{ew.word}</span>
                          <span className="font-mono text-[11px] font-normal text-slate-500">
                            ({ew.syllables})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedLetter.funFact && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-900">
                      <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                      Цікавинка:
                    </span>{' '}
                    {selectedLetter.funFact}
                  </div>
                )}

                {selectedLetter.tongueTwister && (
                  <div className="flex items-start justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/60 p-3 text-xs leading-relaxed text-slate-800">
                    <div>
                      <span className="font-bold text-[#0057B7]">Скоромовка: </span>
                      {selectedLetter.tongueTwister}
                    </div>
                    <button
                      type="button"
                      onClick={() => speakText(selectedLetter.tongueTwister!, 'uk-UA')}
                      aria-label="Озвучити скоромовку"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-white text-[#0057B7] hover:bg-blue-50"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  playSuccessChime(chimesEnabled);
                  onCompleteLesson('ukr-alphabet');
                }}
                className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <CheckCircle2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
                {completedLessons.includes('ukr-alphabet')
                  ? 'Абетку закріплено'
                  : 'Позначити урок виконаним'}
              </button>
            </div>
          </div>

          {/* Expanded Syllable Builder (20 consonants x 10 vowels) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Складовий тренажер (20 приголосних × 10 голосних)
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                200 комбінацій для читання
              </span>
            </div>
            <div className="mt-4 grid grid-cols-1 items-center gap-6 md:grid-cols-3">
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-500">1. Приголосна</div>
                <div className="flex flex-wrap gap-1.5">
                  {CONSONANT_STARTERS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setConsonantPick(c)}
                      className={`min-h-[40px] min-w-[40px] rounded-lg border text-sm font-bold ${
                        consonantPick === c
                          ? 'border-[#0057B7] bg-[#0057B7] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-800'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold text-slate-500">2. Голосна</div>
                <div className="flex flex-wrap gap-1.5">
                  {VOWEL_LETTERS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVowelPick(v)}
                      className={`min-h-[40px] min-w-[40px] rounded-lg border text-sm font-bold ${
                        vowelPick === v
                          ? 'border-amber-500 bg-amber-400 text-slate-900'
                          : 'border-amber-200 bg-amber-50 text-amber-900'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
                <div className="font-display text-5xl font-bold text-[#0057B7]">
                  {combinedSyllable}
                </div>
                <button
                  type="button"
                  onClick={() => speakText(combinedSyllable, 'uk-UA')}
                  className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800"
                >
                  <Volume2 className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
                  Прочитати склад
                </button>
              </div>
            </div>
          </div>

          {/* 15 Syllable Reading Drills (5x) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Читання по складах ({SYLLABLE_READING_DRILLS.length} тренувань)
                </h2>
                <p className="text-xs text-slate-600">
                  Натискай на склади для прослуховування й розв’язуй мовне завдання
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {pagedSyllables.map((drill) => {
                const chosen = syllableAnswers[drill.id];
                const isRight = chosen === drill.correctIndex;
                return (
                  <div
                    key={drill.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0057B7]">{drill.title}</span>
                      <button
                        type="button"
                        onClick={() => speakText(drill.chain.join(', '), 'uk-UA')}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#0057B7]" aria-hidden="true" />
                        Ланцюжок
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {drill.chain.map((syll) => (
                        <button
                          key={syll}
                          type="button"
                          onClick={() => speakText(syll.replace(/-/g, ''), 'uk-UA')}
                          className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 font-mono text-xs font-bold text-slate-800 hover:bg-blue-50"
                        >
                          {syll}
                        </button>
                      ))}
                    </div>
                    <div className="text-xs font-bold text-slate-900">{drill.question}</div>
                    <div className="flex flex-wrap gap-2">
                      {drill.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSyllableAnswers((prev) => ({ ...prev, [drill.id]: idx }));
                            if (idx === drill.correctIndex) {
                              playSuccessChime(chimesEnabled);
                              onCompleteLesson(`ukr-${drill.id}`);
                            } else {
                              playGentleRetryChime(chimesEnabled);
                            }
                          }}
                          className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            chosen === idx
                              ? idx === drill.correctIndex
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-rose-400 bg-rose-50 text-rose-800'
                              : 'border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {typeof chosen === 'number' && (
                      <div className={`text-xs font-semibold ${isRight ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {isRight ? `Чудово! ${drill.funFact}` : 'Послухай склади ще раз і спробуй інший варіант!'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <PaginationBar page={syllablePage} totalPages={syllableTotalPages} onChange={setSyllablePage} />
          </div>

          {/* Spelling Rules (15) + Audio Dictations (15) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Правила правопису ({UKRAINIAN_SPELLING_RULES.length})
                </h2>
                <span className="font-mono text-xs font-bold text-slate-500">
                  Стор. {spellingPage}/{spellingTotalPages}
                </span>
              </div>
              {pagedSpellingRules.map((rule) => {
                const chosen = spellingAnswers[rule.id];
                const isRight = chosen === rule.correctIndex;
                return (
                  <div key={rule.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                    <div className="text-sm font-bold text-[#0057B7]">{rule.title}</div>
                    <p className="text-xs leading-relaxed text-slate-700">{rule.rule}</p>
                    <div className="text-xs font-mono text-slate-600">
                      Приклади: {rule.examples.join(' · ')}
                    </div>
                    <div className="pt-1 text-xs font-bold text-slate-900">{rule.question}</div>
                    <div className="flex flex-wrap gap-2">
                      {rule.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSpellingAnswers((prev) => ({ ...prev, [rule.id]: idx }));
                            if (idx === rule.correctIndex) {
                              playSuccessChime(chimesEnabled);
                              onCompleteLesson(`ukr-rule-${rule.id}`);
                            } else {
                              playGentleRetryChime(chimesEnabled);
                            }
                          }}
                          className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            chosen === idx
                              ? idx === rule.correctIndex
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-rose-400 bg-rose-50 text-rose-800'
                              : 'border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {typeof chosen === 'number' && (
                      <div className={`text-xs font-bold ${isRight ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {isRight ? 'Правильно!' : 'Спробуй ще раз!'}
                      </div>
                    )}
                  </div>
                );
              })}
              <PaginationBar
                page={spellingPage}
                totalPages={spellingTotalPages}
                onChange={setSpellingPage}
                compact
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Аудіодиктанти ({UKRAINIAN_DICTATIONS.length})
                </h2>
                <span className="font-mono text-xs font-bold text-slate-500">
                  Стор. {dictationPage}/{dictationTotalPages}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Натисни «Продиктувати», запиши у зошит або надрукуй нижче та перевір себе
              </p>
              {pagedDictations.map((dict) => {
                const typed = (dictationInputs[dict.id] ?? '').trim();
                const matches =
                  typed.length > 0 &&
                  typed.toLowerCase().replace(/\s+/g, ' ') ===
                    dict.text.toLowerCase().replace(/\s+/g, ' ');
                return (
                  <div key={dict.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-bold text-slate-900">{dict.title}</div>
                      <button
                        type="button"
                        onClick={() => speakText(dict.text, 'uk-UA')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0057B7] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Продиктувати
                      </button>
                    </div>
                    <div className="text-xs text-slate-600">Підказка: {dict.hint}</div>
                    <textarea
                      rows={2}
                      value={dictationInputs[dict.id] ?? ''}
                      onChange={(e) =>
                        setDictationInputs((prev) => ({ ...prev, [dict.id]: e.target.value }))
                      }
                      placeholder="Спробуй записати диктант тут або в зошиті..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900"
                    />
                    {typed.length > 0 && (
                      <div
                        className={`text-xs font-semibold ${
                          matches ? 'text-emerald-700' : 'text-amber-800'
                        }`}
                      >
                        {matches
                          ? 'Бездоганно! Диктант написано без жодної помилки!'
                          : `Зразок для перевірки: «${dict.text}»`}
                      </div>
                    )}
                  </div>
                );
              })}
              <PaginationBar
                page={dictationPage}
                totalPages={dictationTotalPages}
                onChange={setDictationPage}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* MATH */}
      {activeSubject === 'math' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Abacus 1-20 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Інтерактивна рахівничка (1–20)
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">Додавання і віднімання на намистинках</p>
                </div>
                <span className="font-mono text-3xl font-bold tabular-nums text-[#0057B7]">
                  {abacusValue}
                </span>
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {Array.from({ length: 10 }, (_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        playSoftTap(chimesEnabled);
                        setAbacusValue(idx + 1);
                      }}
                      className={`h-9 w-9 rounded-full border font-mono text-xs font-bold tabular-nums ${
                        idx < Math.min(abacusValue, 10)
                          ? 'border-blue-700 bg-[#0057B7] text-white'
                          : 'border-slate-300 bg-white text-slate-500'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {Array.from({ length: 10 }, (_, idx) => {
                    const num = idx + 11;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          playSoftTap(chimesEnabled);
                          setAbacusValue(num);
                        }}
                        className={`h-9 w-9 rounded-full border font-mono text-xs font-bold tabular-nums ${
                          num <= abacusValue
                            ? 'border-amber-600 bg-amber-400 text-slate-900'
                            : 'border-slate-300 bg-white text-slate-500'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAbacusValue((v) => Math.max(1, v - 1))}
                      className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-sm font-bold"
                    >
                      − 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setAbacusValue((v) => Math.min(20, v + 1))}
                      className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-sm font-bold"
                    >
                      + 1
                    </button>
                  </div>
                  <div className="font-mono text-sm font-bold text-slate-700 tabular-nums">
                    {abacusValue > 10
                      ? `10 + ${abacusValue - 10} = ${abacusValue}`
                      : `0 дес. + ${abacusValue} од.`}
                  </div>
                </div>
              </div>
            </div>

            {/* Number House (Expanded 2..20) */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Будиночок складу числа (2–20)
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {Array.from({ length: 19 }, (_, idx) => idx + 2).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setHouseNumber(num)}
                      className={`min-h-[36px] min-w-[36px] rounded-lg border font-mono text-xs font-bold ${
                        houseNumber === num
                          ? 'border-[#0057B7] bg-[#0057B7] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-800'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <div className="mt-4 grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                  {numberPairs.map(([l, r]) => (
                    <div
                      key={`${l}-${r}`}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-bold tabular-nums"
                    >
                      <span>
                        {l} + {r}
                      </span>
                      <span className="text-[#0057B7]">= {houseNumber}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSuccessChime(chimesEnabled);
                  onCompleteLesson('math-composition');
                }}
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
              >
                <CheckCircle2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
                {completedLessons.includes('math-composition')
                  ? 'Склад числа вивчено'
                  : 'Позначити урок виконаним'}
              </button>
            </div>
          </div>

          {/* Clock + Ukrainian Money + Expanded Geometry (20 shapes) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Interactive Clock */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">Годинник</h2>
              <p className="mt-1 text-xs text-slate-600">
                Повертай годинникову стрілку, щоб навчитися визначати рівну годину
              </p>
              <div className="my-4 flex flex-col items-center">
                <svg viewBox="0 0 120 120" className="h-36 w-36" aria-label={`Годинник показує ${clockHour} годину`}>
                  <circle cx="60" cy="60" r="54" fill="#F8FAFC" stroke="#0057B7" strokeWidth="4" />
                  {[12, 3, 6, 9].map((num, idx) => {
                    const coords = [
                      { x: 60, y: 18 },
                      { x: 102, y: 64 },
                      { x: 60, y: 108 },
                      { x: 18, y: 64 },
                    ][idx];
                    return (
                      <text
                        key={num}
                        x={coords.x}
                        y={coords.y}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#0F172A"
                      >
                        {num}
                      </text>
                    );
                  })}
                  {/* Minute hand fixed at 12 */}
                  <line x1="60" y1="60" x2="60" y2="24" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
                  {/* Hour hand */}
                  <line
                    x1="60"
                    y1="60"
                    x2={60 + Math.sin((clockHour * Math.PI) / 6) * 28}
                    y2={60 - Math.cos((clockHour * Math.PI) / 6) * 28}
                    stroke="#0057B7"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <circle cx="60" cy="60" r="4" fill="#F59E0B" />
                </svg>
                <div className="mt-2 font-mono text-lg font-bold text-[#0057B7] tabular-nums">
                  {clockHour}:00 год
                </div>
              </div>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setClockHour((h) => (h === 1 ? 12 : h - 1))}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-bold"
                >
                  − 1 год
                </button>
                <button
                  type="button"
                  onClick={() => speakText(`Зараз рівно ${clockHour} година`, 'uk-UA')}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-amber-400 px-3 text-xs font-bold text-slate-900"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Назвати
                </button>
                <button
                  type="button"
                  onClick={() => setClockHour((h) => (h === 12 ? 1 : h + 1))}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-bold"
                >
                  + 1 год
                </button>
              </div>
            </div>

            {/* Ukrainian Money / Coins */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Гроші та монети</h2>
                <p className="mt-1 text-xs text-slate-600">
                  Додавай монети України, щоб зібрати потрібну суму в гривнях
                </p>
                <div className="my-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
                  <div className="text-xs font-semibold text-amber-900">У скарбничці</div>
                  <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-slate-900">
                    {coinTotal} грн
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 5, 10].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        playSoftTap(chimesEnabled);
                        setCoinTotal((t) => t + val);
                      }}
                      className="min-h-[44px] rounded-xl border border-amber-300 bg-white font-mono text-sm font-bold text-amber-900 hover:bg-amber-50"
                    >
                      + {val} грн
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCoinTotal(0)}
                className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Очистити скарбничку
              </button>
            </div>

            {/* Geometry (20 shapes, 5 per page) */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Геометрія ({GEOMETRY_SHAPES.length})
                  </h2>
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {geometryPage}/{geometryTotalPages}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Плоскі фігури, лінії та об’ємні тіла
                </p>
                <div className="mt-3 space-y-2">
                  {pagedGeometry.map((shape) => (
                    <button
                      key={shape.name}
                      type="button"
                      onClick={() => speakText(`${shape.name}. ${shape.sides}. ${shape.hint}`, 'uk-UA')}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left hover:border-blue-300"
                    >
                      <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
                        {renderGeometrySvg(shape.svg)}
                      </svg>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">{shape.name}</span>
                          <span className="text-[10px] font-bold text-[#0057B7]">{shape.group}</span>
                        </div>
                        <div className="text-xs text-slate-600">{shape.sides}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <PaginationBar
                page={geometryPage}
                totalPages={geometryTotalPages}
                onChange={setGeometryPage}
                compact
              />
            </div>
          </div>

          {/* 20 Interactive Math Drills (5x) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Тренажер задач і обчислень ({MATH_PRACTICE_DRILLS.length} завдань)
                </h2>
                <p className="text-xs text-slate-600">
                  Усна лічба, перехід через десяток, вимірювання довжини та задачі 1 класу
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pagedMathDrills.map((drill) => {
                const chosen = mathDrillAnswers[drill.id];
                const isRight = chosen === drill.correctIndex;
                return (
                  <div
                    key={drill.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0057B7]">{drill.topic}</span>
                      <button
                        type="button"
                        onClick={() => speakText(drill.prompt, 'uk-UA')}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#0057B7]" aria-hidden="true" />
                        Слухати
                      </button>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{drill.prompt}</div>
                    <div className="flex flex-wrap gap-2">
                      {drill.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setMathDrillAnswers((prev) => ({ ...prev, [drill.id]: idx }));
                            if (idx === drill.correctIndex) {
                              playSuccessChime(chimesEnabled);
                              onCompleteLesson(`math-drill-${drill.id}`);
                            } else {
                              playGentleRetryChime(chimesEnabled);
                            }
                          }}
                          className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            chosen === idx
                              ? idx === drill.correctIndex
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-rose-400 bg-rose-50 text-rose-800'
                              : 'border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {typeof chosen === 'number' && (
                      <div className={`text-xs font-semibold ${isRight ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {isRight ? `Правильно! ${drill.explanation}` : 'Поміркуй і спробуй ще раз!'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <PaginationBar page={mathDrillPage} totalPages={mathDrillTotalPages} onChange={setMathDrillPage} />
          </div>
        </div>
      )}

      {/* NATURE (25 topics with category filter + pagination) */}
      {activeSubject === 'nature' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {natureCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setNatureCategory(cat);
                    setNaturePage(1);
                  }}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                    natureCategory === cat
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs font-bold text-slate-600">
              Досліджень: {filteredNature.length}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {pagedNature.map((topic) => {
              const chosen = natureAnswers[topic.id];
              const isCorrect = chosen === topic.correctIndex;
              const isDone = completedLessons.includes(`nature-${topic.id}`);
              return (
                <article
                  key={topic.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-700">{topic.category}</span>
                      <button
                        type="button"
                        onClick={() => speakText(`${topic.title}. ${topic.summary}`, 'uk-UA')}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#0057B7]" aria-hidden="true" />
                        Слухати
                      </button>
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900">{topic.title}</h2>
                    <p className="text-sm leading-relaxed text-slate-600">{topic.summary}</p>
                    <ul className="space-y-1.5 border-t border-slate-100 pt-3 text-sm text-slate-700">
                      {topic.facts.map((fact) => (
                        <li key={fact} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                          <span>{fact}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-sm font-bold text-slate-900">{topic.question}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {topic.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setNatureAnswers((prev) => ({ ...prev, [topic.id]: idx }));
                            if (idx === topic.correctIndex) {
                              playSuccessChime(chimesEnabled);
                              onCompleteLesson(`nature-${topic.id}`);
                            } else {
                              playGentleRetryChime(chimesEnabled);
                            }
                          }}
                          className={`min-h-[40px] rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                            chosen === idx
                              ? idx === topic.correctIndex
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-rose-500 bg-rose-50 text-rose-800'
                              : 'border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {typeof chosen === 'number' && (
                      <div
                        className={`mt-2 text-xs font-bold ${
                          isCorrect || isDone ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isCorrect || isDone
                          ? 'Правильно! Тему зараховано.'
                          : 'Спробуй інший варіант.'}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <PaginationBar page={naturePage} totalPages={natureTotalPages} onChange={setNaturePage} />
        </div>
      )}

      {/* ENGLISH (85 words across Units 1–10 with pagination) */}
      {activeSubject === 'english' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={englishUnit}
                onChange={(e) => {
                  setEnglishUnit(e.target.value);
                  setEnglishPage(1);
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-900"
              >
                {unitsList.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <span className="font-mono text-xs font-bold text-slate-600">
                Слів: {filteredEnglish.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                playSuccessChime(chimesEnabled);
                onCompleteLesson('english-starter');
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
            >
              <CheckCircle2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
              {completedLessons.includes('english-starter')
                ? 'Урок пройдено'
                : 'Зарахувати урок'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pagedEnglish.map((item) => (
              <div
                key={`${item.unit}-${item.word}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="text-[11px] font-medium text-slate-500">{item.unit}</div>
                  <div className="mt-1 font-display text-2xl font-bold text-[#0057B7]">
                    {item.word}
                  </div>
                  <div className="font-mono text-xs text-slate-500">{item.transcription}</div>
                  <div className="mt-2 text-base font-bold text-slate-900">{item.ukrainian}</div>
                  <p className="mt-2 text-xs italic text-slate-600">{item.example}</p>
                </div>

                <button
                  type="button"
                  onClick={() => speakText(item.word, 'en-US')}
                  className="mt-4 inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <Volume2 className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
                  Вимовити англійською
                </button>
              </div>
            ))}
          </div>
          <PaginationBar page={englishPage} totalPages={englishTotalPages} onChange={setEnglishPage} />
        </div>
      )}

      {/* Custom Teacher / Parent Tasks for Current Subject */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Додаткові завдання класу
            </h2>
            <p className="text-xs text-slate-600">
              Батьки або вчитель можуть додавати власні завдання без перероблення застосунку
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddTask((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0057B7] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Додати завдання
          </button>
        </div>

        {showAddTask && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 sm:grid-cols-3">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Назва завдання"
              className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
            />
            <input
              type="text"
              value={newTaskQuestion}
              onChange={(e) => setNewTaskQuestion(e.target.value)}
              placeholder="Умова завдання"
              className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={newTaskAnswer}
                onChange={(e) => setNewTaskAnswer(e.target.value)}
                placeholder="Відповідь / підказка"
                className="min-h-[42px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleAddCustomTask}
                className="min-h-[42px] rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white"
              >
                Зберегти
              </button>
            </div>
          </div>
        )}

        {subjectCustomTasks.length > 0 && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {subjectCustomTasks.map((task) => (
              <div key={task.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900">{task.title}</div>
                  <button
                    type="button"
                    onClick={() => onSaveCustomTasks(customTasks.filter((t) => t.id !== task.id))}
                    aria-label="Видалити завдання"
                    className="text-rose-600 hover:text-rose-800"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-sm text-slate-700">{task.question}</p>
                <button
                  type="button"
                  onClick={() =>
                    setRevealedCustomIds((p) => ({ ...p, [task.id]: !p[task.id] }))
                  }
                  className="text-xs font-bold text-[#0057B7] hover:underline"
                >
                  {revealedCustomIds[task.id] ? `Відповідь: ${task.answer}` : 'Показати відповідь'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
