import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Gamepad2,
  Globe,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  ENGLISH_600_TOPICS,
  ENGLISH_600_WORDS,
  EnglishPicTopic,
  EnglishPicWord,
} from '../data/english600';
import { playGentleRetryChime, playSuccessChime } from '../utils/soundEffects';
import { speakText } from '../utils/speech';
import { HuntrixHeroAvatar } from './HuntrixTeam';

const LEARNED_STORAGE_KEY = 'nika_english600_learned';

function loadLearnedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(LEARNED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveLearnedIds(ids: string[]): void {
  try {
    window.localStorage.setItem(LEARNED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface EnglishWordsViewProps {
  chimesEnabled: boolean;
  backSignal?: number;
  onTopicOpenChange?: (open: boolean) => void;
  onRewardStar: (stars: number, pts?: number) => void;
}

interface QuizRound {
  target: EnglishPicWord;
  options: EnglishPicWord[];
}

function WordIllustration({
  word,
  size = 'md',
}: {
  word: EnglishPicWord;
  size?: 'md' | 'lg';
}) {
  const boxClass = size === 'lg' ? 'h-28 sm:h-32' : 'h-28';
  const emojiClass = size === 'lg' ? 'text-6xl' : 'text-5xl';
  const isPureDigits = /^\d+$/.test(word.emoji);

  return (
    <div
      className={`relative flex w-full ${boxClass} items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-indigo-50 via-white to-amber-50/70`}
    >
      {/* Decorative offline subtle geometric backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 160 100"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
      >
        <circle cx="24" cy="22" r="18" fill="#A5B4FC" />
        <circle cx="142" cy="82" r="24" fill="#FDE68A" />
        <circle cx="132" cy="18" r="10" fill="#99F6E4" />
      </svg>

      {word.colorHex ? (
        <div className="relative flex flex-col items-center gap-1.5">
          <span
            className="h-16 w-24 rounded-2xl border-2 border-slate-900/15 shadow-inner"
            style={{ backgroundColor: word.colorHex }}
          />
          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
            {word.en}
          </span>
        </div>
      ) : isPureDigits ? (
        <div className="relative flex h-16 min-w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0057B7] to-indigo-600 px-4 font-display text-4xl font-extrabold text-amber-300 shadow-md tabular-nums">
          {word.emoji}
        </div>
      ) : (
        <span
          role="img"
          aria-label={word.uk}
          className={`relative select-none leading-none drop-shadow-sm ${emojiClass}`}
        >
          {word.emoji}
        </span>
      )}
    </div>
  );
}

export function EnglishWordsView({
  chimesEnabled,
  backSignal = 0,
  onTopicOpenChange,
  onRewardStar,
}: EnglishWordsViewProps) {
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [learnedIds, setLearnedIds] = useState<string[]>(() => loadLearnedIds());
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  // Quiz mode state inside a topic
  const [quizActive, setQuizActive] = useState(false);
  const [quizRounds, setQuizRounds] = useState<QuizRound[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizPickedId, setQuizPickedId] = useState<string | null>(null);
  const [quizDone, setQuizDone] = useState(false);

  const activeTopic: EnglishPicTopic | null = useMemo(
    () => ENGLISH_600_TOPICS.find((t) => t.id === selectedTopicId) ?? null,
    [selectedTopicId]
  );

  useEffect(() => {
    saveLearnedIds(learnedIds);
  }, [learnedIds]);

  useEffect(() => {
    onTopicOpenChange?.(selectedTopicId !== null || quizActive);
  }, [selectedTopicId, quizActive, onTopicOpenChange]);

  useEffect(() => {
    if (backSignal === 0) return;
    if (quizActive) {
      setQuizActive(false);
    } else if (selectedTopicId !== null) {
      setSelectedTopicId(null);
    }
  }, [backSignal]);

  const learnedSet = useMemo(() => new Set(learnedIds), [learnedIds]);

  const speakWord = (text: string, lang: 'en-US' | 'ru-RU' | 'uk-UA', key: string) => {
    setSpeakingKey(key);
    speakText(text, lang);
    window.setTimeout(() => {
      setSpeakingKey((prev) => (prev === key ? null : prev));
    }, 900);
  };

  const toggleLearned = (word: EnglishPicWord) => {
    setLearnedIds((prev) => {
      if (prev.includes(word.id)) {
        return prev.filter((id) => id !== word.id);
      }
      playSuccessChime(chimesEnabled);
      onRewardStar(1, 2);
      return [...prev, word.id];
    });
  };

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ENGLISH_600_TOPICS;
    return ENGLISH_600_TOPICS.filter(
      (t) =>
        t.titleUk.toLowerCase().includes(q) ||
        t.titleRu.toLowerCase().includes(q) ||
        t.titleEn.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const searchWordMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || selectedTopicId !== null) return [];
    return ENGLISH_600_WORDS.filter(
      (w) =>
        w.en.toLowerCase().includes(q) ||
        w.uk.toLowerCase().includes(q) ||
        w.ru.toLowerCase().includes(q) ||
        w.topicTitleUk.toLowerCase().includes(q) ||
        w.topicTitleRu.toLowerCase().includes(q)
    ).slice(0, 60);
  }, [searchQuery, selectedTopicId]);

  const startTopicQuiz = (topic: EnglishPicTopic) => {
    const targets = shuffleArray(topic.words).slice(0, Math.min(8, topic.words.length));
    const rounds: QuizRound[] = targets.map((target) => {
      const others = shuffleArray(topic.words.filter((w) => w.id !== target.id)).slice(0, 3);
      return {
        target,
        options: shuffleArray([target, ...others]),
      };
    });
    setQuizRounds(rounds);
    setQuizIdx(0);
    setQuizScore(0);
    setQuizPickedId(null);
    setQuizDone(false);
    setQuizActive(true);
    if (rounds[0]) {
      window.setTimeout(() => speakText(rounds[0].target.en, 'en-US'), 220);
    }
  };

  const handleQuizAnswer = (picked: EnglishPicWord) => {
    if (quizPickedId !== null || quizDone) return;
    const round = quizRounds[quizIdx];
    if (!round) return;

    setQuizPickedId(picked.id);
    const isCorrect = picked.id === round.target.id;
    if (isCorrect) {
      setQuizScore((s) => s + 1);
      playSuccessChime(chimesEnabled);
      speakText(`Good job, Nika! ${round.target.en}`, 'en-US');
    } else {
      playGentleRetryChime(chimesEnabled);
      speakText(round.target.en, 'en-US');
    }

    window.setTimeout(() => {
      if (quizIdx + 1 >= quizRounds.length) {
        setQuizDone(true);
        onRewardStar(isCorrect ? 3 : 2, 15);
      } else {
        const nextIdx = quizIdx + 1;
        setQuizIdx(nextIdx);
        setQuizPickedId(null);
        const nextRound = quizRounds[nextIdx];
        if (nextRound) {
          speakText(nextRound.target.en, 'en-US');
        }
      }
    }, 1150);
  };

  const totalLearned = learnedIds.length;
  const totalWords = ENGLISH_600_WORDS.length;
  const totalPct = totalWords > 0 ? Math.round((totalLearned / totalWords) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* HUNTR/X Header featuring Zoey */}
      <section className="overflow-hidden rounded-3xl border border-teal-300/60 bg-gradient-to-br from-[#121633] via-[#17284B] to-[#114B53] p-5 text-white shadow-xl sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <HuntrixHeroAvatar heroId="zoey" sizeClass="h-16 w-16 sm:h-20 sm:w-20" />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-300">
                <Globe className="h-4 w-4" aria-hidden="true" />
                Зої · Ілюстрований словник · {ENGLISH_600_TOPICS.length} тем
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Англійська для Ніки ({totalWords} слів)
              </h1>
              <p className="text-xs sm:text-sm text-indigo-100">
                Натискай на англійське слово — почуєш English, на російське — русский, на українське — українською!
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-center">
            <div className="font-mono text-2xl font-extrabold text-amber-300 tabular-nums">
              {totalLearned}/{totalWords}
            </div>
            <div className="text-[11px] font-bold text-teal-200">вивчено ({totalPct}%)</div>
            <div className="mt-1.5 h-2 w-28 overflow-hidden rounded-full bg-slate-900/40">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-300 to-amber-300 transition-all"
                style={{ width: `${totalPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Topic Quiz Mode */}
      {activeTopic && quizActive ? (
        <section className="rounded-3xl border border-indigo-200 bg-white p-5 shadow-sm sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setQuizActive(false)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
              До карток теми
            </button>

            <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
              <span>{activeTopic.emoji}</span>
              <span>{activeTopic.titleUk}</span>
              {!quizDone && (
                <span className="rounded-lg bg-indigo-100 px-2 py-1 font-mono text-indigo-800 tabular-nums">
                  {quizIdx + 1}/{quizRounds.length}
                </span>
              )}
            </div>
          </div>

          {quizDone ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-2xl bg-gradient-to-br from-amber-50 to-teal-50 p-8 text-center">
              <Sparkles className="h-12 w-12 text-amber-500" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Молодець, Ніко!
              </h2>
              <p className="text-sm font-semibold text-slate-700">
                Ти вгадала <span className="font-mono font-extrabold text-[#0057B7]">{quizScore}</span>{' '}
                із <span className="font-mono font-extrabold">{quizRounds.length}</span> слів!
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startTopicQuiz(activeTopic)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Зіграти ще раз
                </button>
                <button
                  type="button"
                  onClick={() => setQuizActive(false)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0057B7] px-5 text-sm font-bold text-white hover:bg-blue-800"
                >
                  Назад до слів
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const round = quizRounds[quizIdx];
              if (!round) return null;
              return (
                <div className="space-y-5">
                  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-gradient-to-br from-[#121633] to-[#1D2D5E] p-5 text-center text-white">
                    <p className="text-xs font-bold text-teal-300">
                      Послухай слово й обери правильну картинку, Ніко:
                    </p>
                    <button
                      type="button"
                      onClick={() => speakText(round.target.en, 'en-US')}
                      className="inline-flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-amber-400 px-6 text-lg font-extrabold text-slate-950 hover:bg-amber-300 active:scale-95"
                    >
                      <Volume2 className="h-5 w-5" aria-hidden="true" />
                      {round.target.en}
                    </button>
                    <span className="font-mono text-xs text-indigo-200">
                      {round.target.transcription}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {round.options.map((opt) => {
                      const picked = quizPickedId === opt.id;
                      const isTarget = opt.id === round.target.id;
                      let borderClass = 'border-slate-200 bg-white hover:border-[#0057B7]';
                      if (quizPickedId !== null) {
                        if (isTarget) borderClass = 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-400';
                        else if (picked) borderClass = 'border-rose-500 bg-rose-50 ring-2 ring-rose-400';
                        else borderClass = 'border-slate-200 bg-white opacity-60';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleQuizAnswer(opt)}
                          className={`flex flex-col items-center gap-2 rounded-2xl border p-3 transition-all active:scale-95 ${borderClass}`}
                        >
                          <WordIllustration word={opt} size="lg" />
                          <div className="text-sm font-bold text-slate-900">{opt.uk}</div>
                          <div className="text-xs font-medium text-slate-500">{opt.ru}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()
          )}
        </section>
      ) : activeTopic ? (
        /* Active Topic Picture Cards */
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedTopicId(null)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                <ArrowLeft className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
                Усі теми
              </button>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
                  {activeTopic.emoji} {activeTopic.titleUk}
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  {activeTopic.titleRu} · {activeTopic.titleEn} ·{' '}
                  {activeTopic.words.filter((w) => learnedSet.has(w.id)).length}/{activeTopic.words.length}{' '}
                  вивчено
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startTopicQuiz(activeTopic)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
            >
              <Gamepad2 className="h-4 w-4" aria-hidden="true" />
              Перевір себе (гра)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {activeTopic.words.map((word) => {
              const isLearned = learnedSet.has(word.id);
              const enKey = `${word.id}-en`;
              const ruKey = `${word.id}-ru`;
              const ukKey = `${word.id}-uk`;
              return (
                <article
                  key={word.id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 shadow-sm transition-colors ${
                    isLearned
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : 'border-slate-200 bg-white hover:border-indigo-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => speakWord(word.en, 'en-US', enKey)}
                    aria-label={`Озвучити англійською: ${word.en}`}
                    className="w-full text-left transition-transform active:scale-[0.98]"
                  >
                    <WordIllustration word={word} />
                  </button>

                  <div className="space-y-1.5">
                    {/* English (EN) Click-to-Speak */}
                    <button
                      type="button"
                      onClick={() => speakWord(word.en, 'en-US', enKey)}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
                        speakingKey === enKey
                          ? 'bg-indigo-600 text-white'
                          : 'bg-indigo-50 text-indigo-950 hover:bg-indigo-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-indigo-200/80 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-indigo-900">
                            EN
                          </span>
                          <span className="truncate font-display text-base font-extrabold">
                            {word.en}
                          </span>
                        </div>
                        <div
                          className={`font-mono text-[11px] ${
                            speakingKey === enKey ? 'text-indigo-100' : 'text-slate-500'
                          }`}
                        >
                          {word.transcription}
                        </div>
                      </div>
                      <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>

                    {/* Russian (RU) Click-to-Speak */}
                    <button
                      type="button"
                      onClick={() => speakWord(word.ru, 'ru-RU', ruKey)}
                      className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold transition-colors ${
                        speakingKey === ruKey
                          ? 'bg-rose-600 text-white'
                          : 'bg-rose-50 text-rose-950 hover:bg-rose-100'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="rounded bg-rose-200/80 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-900">
                          RU
                        </span>
                        <span className="truncate">{word.ru}</span>
                      </span>
                      <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>

                    {/* Ukrainian (UK) Click-to-Speak */}
                    <button
                      type="button"
                      onClick={() => speakWord(word.uk, 'uk-UA', ukKey)}
                      className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold transition-colors ${
                        speakingKey === ukKey
                          ? 'bg-[#0057B7] text-white'
                          : 'bg-blue-50 text-blue-950 hover:bg-blue-100'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="rounded bg-blue-200/80 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-blue-900">
                          UA
                        </span>
                        <span className="truncate">{word.uk}</span>
                      </span>
                      <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleLearned(word)}
                    className={`inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors ${
                      isLearned
                        ? 'border-emerald-400 bg-emerald-500 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50 hover:border-amber-300'
                    }`}
                  >
                    {isLearned ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Вивчено!
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Позначити вивченим
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        /* Search + 25 Topic Cards Grid */
        <div className="space-y-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук слова або теми (напр. cat, кіт, собака, привет, школа)..."
              className="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-10 text-sm font-medium text-slate-900 shadow-sm outline-none focus:border-[#0057B7] focus:ring-2 focus:ring-blue-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Очистити пошук"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {searchWordMatches.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Знайдені слова ({searchWordMatches.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {searchWordMatches.map((word) => {
                  const enKey = `s-${word.id}-en`;
                  const ruKey = `s-${word.id}-ru`;
                  const ukKey = `s-${word.id}-uk`;
                  return (
                    <div
                      key={word.id}
                      className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
                    >
                      <WordIllustration word={word} />
                      <div className="text-[11px] font-bold text-slate-400">
                        {word.topicTitleUk}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakWord(word.en, 'en-US', enKey)}
                        className="flex min-h-[38px] items-center justify-between rounded-xl bg-indigo-50 px-3 text-sm font-extrabold text-indigo-950 hover:bg-indigo-100"
                      >
                        <span>{word.en}</span>
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => speakWord(word.ru, 'ru-RU', ruKey)}
                        className="flex min-h-[34px] items-center justify-between rounded-xl bg-rose-50 px-3 text-xs font-bold text-rose-950 hover:bg-rose-100"
                      >
                        <span>RU: {word.ru}</span>
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => speakWord(word.uk, 'uk-UA', ukKey)}
                        className="flex min-h-[34px] items-center justify-between rounded-xl bg-blue-50 px-3 text-xs font-bold text-blue-950 hover:bg-blue-100"
                      >
                        <span>UA: {word.uk}</span>
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Теми словника ({filteredTopics.length})
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTopics.map((topic) => {
                const doneCount = topic.words.filter((w) => learnedSet.has(w.id)).length;
                const pct = Math.round((doneCount / topic.words.length) * 100);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopicId(topic.id)}
                    className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 text-left shadow-sm transition-transform hover:-translate-y-0.5 ${topic.accentBg} ${topic.accentBorder}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl shadow-sm">
                          {topic.emoji}
                        </span>
                        <div className="min-w-0">
                          <div className={`font-display text-base font-bold ${topic.accentText}`}>
                            {topic.titleUk}
                          </div>
                          <div className="truncate text-xs font-medium text-slate-600">
                            {topic.titleRu}
                          </div>
                          <div className="truncate text-[11px] font-bold text-slate-500">
                            {topic.titleEn}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-lg bg-white px-2 py-1 font-mono text-xs font-bold text-slate-700 tabular-nums shadow-xs">
                        {doneCount}/{topic.words.length}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/80">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                        <span>{topic.words.length} слів із картинками</span>
                        <span>{pct}%</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
