import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FolderKanban,
  PenTool,
  RotateCcw,
  Scale,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  playGentleRetryChime,
  playSoftTap,
  playSuccessChime,
  playVictoryFanfare,
} from '../../utils/soundEffects';
import { speakText } from '../../utils/speech';

export interface EngineLabProps {
  title: string;
  chimesEnabled: boolean;
  payload: Record<string, unknown>;
  onDone: (stars?: number, pts?: number) => void;
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ============================================================================
// 1. ВЕЛИКЕ СОРТУВАННЯ (BigSorterEngine — 10..20 карток у 2..4 кошики)
// ============================================================================
export interface BigSorterBucket {
  id: string;
  label: string;
  emoji: string;
  tone?: string;
}

export interface BigSorterItem {
  label: string;
  emoji?: string;
  bucketId: string;
  speak?: string;
}

export interface BigSorterPayload {
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  buckets: BigSorterBucket[]; // 2..4 bins
  items: BigSorterItem[]; // 10..20 items!
}

export function BigSorterEngine({ title, chimesEnabled, payload, onDone }: EngineLabProps) {
  const cfg = payload as unknown as BigSorterPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const buckets = cfg.buckets || [];
  const [deck, setDeck] = useState(() => shuffleArr(cfg.items || []));
  const [cursor, setCursor] = useState(0);
  const [placed, setPlaced] = useState<Record<string, string[]>>({});
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Розкладай картки по відповідних контейнерах або кошиках!');

  const current = deck[cursor];
  const total = deck.length;

  const reset = () => {
    setDeck(shuffleArr(cfg.items || []));
    setCursor(0);
    setPlaced({});
    setWon(false);
    setFeedback('Починаємо сортування спочатку!');
  };

  const dropInto = (bucketId: string) => {
    if (won || !current) return;
    if (current.bucketId === bucketId) {
      playSuccessChime(chimesEnabled);
      if (current.speak) speakText(current.speak, lang);
      const bName = buckets.find((b) => b.id === bucketId)?.label || '';
      setPlaced((prev) => ({
        ...prev,
        [bucketId]: [...(prev[bucketId] ?? []), `${current.emoji ? current.emoji + ' ' : ''}${current.label}`],
      }));
      const nextIdx = cursor + 1;
      setCursor(nextIdx);
      if (nextIdx >= total) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback(`Фантастика! Усі ${total} карток посортовано безпомилково!`);
        onDone(3, 25);
      } else {
        setFeedback(`Точно у «${bName}»! Залишилось ще ${total - nextIdx}.`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`Подумай уважно: куди насправді належить «${current.label}»?`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-[#0057B7]">
            <FolderKanban className="mr-1 inline h-4 w-4" />
            Велике сортування · {title}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-blue-50 px-3 py-1 text-xs font-bold text-[#0057B7] tabular-nums">
            {Math.min(cursor, total)} / {total}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Active Card Conveyor */}
      {!won && current && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-center space-y-2">
          <div className="text-xs font-bold text-amber-800">Картка #{cursor + 1} з {total} — куди покласти?</div>
          <div className="mx-auto inline-flex items-center gap-2.5 rounded-2xl border-2 border-white bg-white px-6 py-3 shadow-sm">
            {current.emoji && <span className="text-3xl leading-none">{current.emoji}</span>}
            <span className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              {current.label}
            </span>
            <button
              type="button"
              onClick={() => speakText(current.speak || current.label, lang)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#0057B7]"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bins Grid */}
      <div className={`grid gap-3 ${buckets.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {buckets.map((b) => {
          const itemsInBin = placed[b.id] ?? [];
          return (
            <button
              key={b.id}
              type="button"
              disabled={won}
              onClick={() => dropInto(b.id)}
              className="flex min-h-[126px] flex-col items-center justify-between rounded-2xl border-2 border-slate-200 bg-slate-50 p-3 text-center transition-all hover:border-[#0057B7] hover:bg-blue-50/40 active:scale-[0.98]"
            >
              <div className="space-y-1">
                <span className="text-3xl leading-none block">{b.emoji}</span>
                <span className="font-display text-sm font-extrabold text-slate-900 block">
                  {b.label}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-1 max-h-16 overflow-hidden">
                {itemsInBin.slice(-4).map((txt, idx) => (
                  <span key={idx} className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
                    {txt}
                  </span>
                ))}
                {itemsInBin.length === 0 && (
                  <span className="text-[11px] text-slate-400">Натисни, щоб покласти</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 2. МАЙСТЕРНЯ РЕЧЕНЬ (SentenceBuilderEngine)
// ============================================================================
export interface SentenceTask {
  before: string;
  missingWord: string;
  after: string;
  options: string[];
  emoji?: string;
}

export interface SentenceBuilderPayload {
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  tasks: SentenceTask[]; // 3..5 sentences
}

export function SentenceBuilderEngine({ title, chimesEnabled, payload, onDone }: EngineLabProps) {
  const cfg = payload as unknown as SentenceBuilderPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const tasks = cfg.tasks || [];
  const [idx, setIdx] = useState(0);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Добери правильне слово, щоб вийшло гарне речення!');

  const current = tasks[Math.min(idx, Math.max(0, tasks.length - 1))];
  const shuffledOpts = useMemo(
    () => (current ? shuffleArr(current.options) : []),
    [current]
  );

  const pickWord = (word: string) => {
    if (won || !current) return;
    if (word === current.missingWord) {
      playSuccessChime(chimesEnabled);
      const fullSentence = `${current.before} ${current.missingWord} ${current.after}`.trim();
      speakText(fullSentence, lang);
      const next = idx + 1;
      if (next >= tasks.length) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Усі речення доповнено ідеально!');
        onDone(3, 20);
      } else {
        setIdx(next);
        setFeedback(`Молодець! «${fullSentence}» — читаємо наступне!`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`Слово «${word}» тут не пасує за змістом — спробуй інше!`);
    }
  };

  if (!current) return null;

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-indigo-700">
            <PenTool className="mr-1 inline h-4 w-4" />
            Майстерня речень · {title}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <span className="rounded-xl bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800 tabular-nums">
          Речення {Math.min(idx + 1, tasks.length)} / {tasks.length}
        </span>
      </div>

      <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 p-5 text-center space-y-3">
        {current.emoji && <div className="text-4xl">{current.emoji}</div>}
        <p className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-relaxed">
          {current.before}{' '}
          <span className="inline-block min-w-[90px] rounded-xl border-2 border-dashed border-[#0057B7] bg-white px-3 py-0.5 text-[#0057B7]">
            {won ? current.missingWord : '_____'}
          </span>{' '}
          {current.after}
        </p>
      </div>

      {!won && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {shuffledOpts.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => pickWord(opt)}
              className="min-h-[48px] rounded-2xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-extrabold text-slate-900 hover:border-[#0057B7] hover:bg-blue-50 active:scale-95"
            >
              {opt}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 3. СКЛАДИ ТА ЗВУКОВІ СХЕМИ (SyllableSoundEngine)
// ============================================================================
export interface SyllableSoundWord {
  word: string;
  emoji: string;
  syllablesCount: number; // 1..4
  hyphenated: string;
  soundTypeQuestion?: string; // e.g. 'Перший звук у слові «МАК»:'
  soundAnswer?: 'Голосний ●' | 'Приголосний —';
}

export interface SyllableSoundPayload {
  instruction: string;
  mode: 'syllables' | 'sound-type';
  words: SyllableSoundWord[]; // 4..6 words
}

export function SyllableSoundEngine({ title, chimesEnabled, payload, onDone }: EngineLabProps) {
  const cfg = payload as unknown as SyllableSoundPayload;
  const words = cfg.words || [];
  const [idx, setIdx] = useState(0);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Слухай слово і плескай склади або визначай звук!');

  const current = words[Math.min(idx, Math.max(0, words.length - 1))];

  const checkSyllable = (count: number) => {
    if (won || !current) return;
    if (count === current.syllablesCount) {
      playSuccessChime(chimesEnabled);
      const next = idx + 1;
      if (next >= words.length) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback(`Браво! «${current.hyphenated}» — всі слова розібрано!`);
        onDone(3, 20);
      } else {
        setIdx(next);
        setFeedback(`Точно: ${current.hyphenated} (${count} скл.)! Наступне слово:`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`Проплескай по складах: скільки разів відкривається ротик у слові «${current.word}»?`);
    }
  };

  const checkSoundType = (ans: 'Голосний ●' | 'Приголосний —') => {
    if (won || !current) return;
    if (ans === current.soundAnswer) {
      playSuccessChime(chimesEnabled);
      const next = idx + 1;
      if (next >= words.length) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Усі звуки визначено безпомилково!');
        onDone(3, 20);
      } else {
        setIdx(next);
        setFeedback('Правильно! Переходимо до наступного слова.');
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback('Спробуй проспівати перший звук! Якщо співається легко — це голосний ●.');
    }
  };

  if (!current) return null;

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-rose-600">🥁 Звуко-буквена майстерня · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <span className="rounded-xl bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 tabular-nums">
          Слово {Math.min(idx + 1, words.length)} / {words.length}
        </span>
      </div>

      <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/50 p-5 text-center space-y-3">
        <div className="text-5xl">{current.emoji}</div>
        <div className="flex items-center justify-center gap-2">
          <span className="font-display text-2xl font-extrabold text-slate-900">{current.word}</span>
          <button
            type="button"
            onClick={() => speakText(current.word, 'uk-UA')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0057B7]"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>
        {cfg.mode === 'sound-type' && current.soundTypeQuestion && (
          <p className="text-sm font-bold text-slate-700">{current.soundTypeQuestion}</p>
        )}
      </div>

      {!won && cfg.mode === 'syllables' && (
        <div className="grid grid-cols-4 gap-2.5">
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => checkSyllable(n)}
              className="min-h-[54px] flex flex-col items-center justify-center rounded-2xl border-2 border-slate-200 bg-white p-2 font-extrabold text-slate-900 hover:border-[#0057B7] hover:bg-blue-50 active:scale-95"
            >
              <span className="text-lg">{n}</span>
              <span className="text-[11px] text-slate-500">{'👏'.repeat(n)}</span>
            </button>
          ))}
        </div>
      )}

      {!won && cfg.mode === 'sound-type' && (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => checkSoundType('Голосний ●')}
            className="min-h-[54px] rounded-2xl border-2 border-rose-300 bg-rose-50 text-sm font-extrabold text-rose-900 hover:bg-rose-100"
          >
            🔴 Голосний звук (●)
          </button>
          <button
            type="button"
            onClick={() => checkSoundType('Приголосний —')}
            className="min-h-[54px] rounded-2xl border-2 border-blue-300 bg-blue-50 text-sm font-extrabold text-blue-900 hover:bg-blue-100"
          >
            🔵 Приголосний звук (—)
          </button>
        </div>
      )}

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 4. ПОРАХУЙ НА СЦЕНІ (CountSpotterEngine)
// ============================================================================
export interface CountSpotterPayload {
  instruction: string;
  targetEmoji: string;
  targetLabel: string;
  targetCount: number;
  distractorEmojis: string[];
  totalSceneItems: number; // 10..20
}

export function CountSpotterEngine({ title, chimesEnabled, payload, onDone }: EngineLabProps) {
  const cfg = payload as unknown as CountSpotterPayload;
  const targetCount = Math.max(2, cfg.targetCount || 5);
  const totalItems = Math.max(targetCount + 4, cfg.totalSceneItems || 12);

  const scene = useMemo(() => {
    const arr: Array<{ uid: number; emoji: string; isTarget: boolean }> = [];
    for (let i = 0; i < targetCount; i++) {
      arr.push({ uid: i, emoji: cfg.targetEmoji, isTarget: true });
    }
    const dist = cfg.distractorEmojis?.length ? cfg.distractorEmojis : ['🍀', '⭐'];
    for (let i = targetCount; i < totalItems; i++) {
      arr.push({ uid: i, emoji: dist[i % dist.length], isTarget: false });
    }
    return shuffleArr(arr);
  }, [cfg.targetEmoji, cfg.distractorEmojis, targetCount, totalItems]);

  const choices = useMemo(() => {
    const set = new Set<number>([targetCount]);
    while (set.size < 4) {
      const cand = Math.max(1, targetCount + Math.floor(Math.random() * 5) - 2);
      set.add(cand);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [targetCount]);

  const [tappedIds, setTappedIds] = useState<number[]>([]);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState(
    `Торкайся предметів «${cfg.targetLabel}», щоб рахувати, а потім обери правильну цифру знизу!`
  );

  const toggleTap = (uid: number) => {
    if (won) return;
    playSoftTap(chimesEnabled);
    setTappedIds((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]));
  };

  const answerCount = (val: number) => {
    if (won) return;
    if (val === targetCount) {
      setWon(true);
      playVictoryFanfare(chimesEnabled);
      setFeedback(`Молодець! На картинці рівно ${targetCount} (${cfg.targetEmoji})!`);
      onDone(3, 20);
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`Не зовсім ${val}! Натисни на кожен «${cfg.targetEmoji}» по черзі, щоб не збитися.`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-emerald-700">🔎 Пошук і рахунок · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <span className="rounded-xl bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 tabular-nums">
          Позначено: {tappedIds.length}
        </span>
      </div>

      {/* Visual Object Field */}
      <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 via-sky-50 to-amber-50 p-4">
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
          {scene.map((item) => {
            const marked = tappedIds.includes(item.uid);
            return (
              <button
                key={item.uid}
                type="button"
                onClick={() => toggleTap(item.uid)}
                className={`min-h-[54px] flex items-center justify-center rounded-2xl border-2 text-2xl transition-all ${
                  marked
                    ? 'border-[#0057B7] bg-blue-100 scale-95 shadow-inner'
                    : 'border-white/80 bg-white/85 hover:border-amber-300'
                }`}
              >
                {item.emoji}
              </button>
            );
          })}
        </div>
      </div>

      {/* Number Selection */}
      <div className="grid grid-cols-4 gap-2.5">
        {choices.map((n) => (
          <button
            key={n}
            type="button"
            disabled={won}
            onClick={() => answerCount(n)}
            className="min-h-[52px] rounded-2xl border-2 border-slate-200 bg-slate-50 font-display text-xl font-extrabold text-slate-900 hover:border-[#0057B7] hover:bg-blue-50 active:scale-95"
          >
            {n}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 5. СКЛАДАННЯ СЛІВ ПЕРЕТЯГУВАННЯМ / ДОТИКОМ (WordDragEngine)
// ============================================================================
export interface WordDragItem {
  word: string;
  hint: string;
  emoji: string;
}

export interface WordDragPayload {
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  words: WordDragItem[]; // 1..3 words in sequence
}

export function WordDragEngine({ title, chimesEnabled, payload, onDone }: EngineLabProps) {
  const cfg = payload as unknown as WordDragPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const words = cfg.words || [{ word: 'МАМА', hint: 'Найрідніша людина', emoji: '👩' }];
  const [wordIdx, setWordIdx] = useState(0);
  const current = words[Math.min(wordIdx, words.length - 1)];

  const makeTiles = (w: string) =>
    shuffleArr(w.split('').map((ch, i) => ({ uid: i, ch, used: false })));

  const [tiles, setTiles] = useState(() => makeTiles(current.word));
  const [slots, setSlots] = useState<Array<string | null>>(() =>
    Array(current.word.length).fill(null)
  );
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Перетягни або натисни букву, щоб поставити у клітинку!');

  const resetCurrent = (idxToLoad = wordIdx) => {
    const w = words[idxToLoad];
    setTiles(makeTiles(w.word));
    setSlots(Array(w.word.length).fill(null));
  };

  const placeTile = (tileUid: number, targetSlotIdx?: number) => {
    if (won) return;
    const tile = tiles.find((t) => t.uid === tileUid);
    if (!tile || tile.used) return;
    const nextSlotIdx =
      targetSlotIdx !== undefined && slots[targetSlotIdx] === null
        ? targetSlotIdx
        : slots.findIndex((s) => s === null);
    if (nextSlotIdx < 0) return;

    const expectedChar = current.word[nextSlotIdx];
    if (tile.ch === expectedChar) {
      playSuccessChime(chimesEnabled);
      speakText(tile.ch, lang);
      const nextSlots = [...slots];
      nextSlots[nextSlotIdx] = tile.ch;
      setSlots(nextSlots);
      setTiles((prev) => prev.map((t) => (t.uid === tileUid ? { ...t, used: true } : t)));

      if (nextSlots.every((s) => s !== null)) {
        speakText(current.word, lang);
        if (wordIdx + 1 < words.length) {
          setFeedback(`Слово «${current.word}» складено! Наступне слово...`);
          window.setTimeout(() => {
            const nextIdx = wordIdx + 1;
            setWordIdx(nextIdx);
            resetCurrent(nextIdx);
            setFeedback('Склади нове слово з розсипаних букв!');
          }, 750);
        } else {
          setWon(true);
          playVictoryFanfare(chimesEnabled);
          setFeedback(`Браво! Усі слова складено правильно!`);
          onDone(3, 20);
        }
      } else {
        setFeedback(`Буква «${tile.ch}» на своєму місці!`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`У клітинці №${nextSlotIdx + 1} має бути інша буква, а не «${tile.ch}»!`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-violet-700">🔤 Складання слів · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-violet-100 px-3 py-1 text-xs font-bold text-violet-950 tabular-nums">
            Слово {Math.min(wordIdx + 1, words.length)} / {words.length}
          </span>
          <button
            type="button"
            onClick={() => {
              setWon(false);
              setWordIdx(0);
              resetCurrent(0);
            }}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-violet-200 bg-violet-50/40 p-5 text-center space-y-4">
        <div className="flex items-center justify-center gap-3">
          <span className="text-5xl">{current.emoji}</span>
          <div className="text-left">
            <div className="text-sm font-bold text-slate-700">{current.hint}</div>
            <button
              type="button"
              onClick={() => speakText(current.word, lang)}
              className="mt-1 inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#0057B7]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Підказка голосом
            </button>
          </div>
        </div>

        {/* Letter Drop Slots */}
        <div className="flex flex-wrap justify-center gap-2">
          {slots.map((ch, sIdx) => (
            <div
              key={sIdx}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const uid = Number(e.dataTransfer.getData('text/plain'));
                if (!Number.isNaN(uid)) placeTile(uid, sIdx);
              }}
              className={`flex h-14 w-12 sm:w-14 items-center justify-center rounded-2xl border-2 font-display text-xl font-extrabold transition-all ${
                ch
                  ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm'
                  : 'border-dashed border-violet-400 bg-white text-slate-300'
              }`}
            >
              {ch ?? sIdx + 1}
            </div>
          ))}
        </div>

        {/* Draggable / Tappable Scrambled Letters */}
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          {tiles.map((t) => (
            <button
              key={t.uid}
              type="button"
              draggable={!t.used}
              disabled={t.used}
              onDragStart={(e) => e.dataTransfer.setData('text/plain', String(t.uid))}
              onClick={() => placeTile(t.uid)}
              className={`min-h-[48px] min-w-[48px] rounded-2xl border-2 px-3 text-lg font-extrabold transition-all ${
                t.used
                  ? 'border-slate-200 bg-slate-100 text-slate-300 opacity-35'
                  : 'border-amber-400 bg-amber-100 text-slate-950 shadow-sm hover:bg-amber-200 active:scale-95 cursor-grab'
              }`}
            >
              {t.ch}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 6. ТЕРЕЗИ РІВНОВАГИ (ScaleBalanceEngine)
// ============================================================================
export interface ScaleRound {
  leftExpr: string;
  leftVal: number;
  rightExpr: string;
  rightVal: number;
}

export interface ScaleBalancePayload {
  instruction: string;
  rounds: ScaleRound[]; // 3..5 rounds
}

export function ScaleBalanceEngine({ title, chimesEnabled, payload, onDone }: EngineLabProps) {
  const cfg = payload as unknown as ScaleBalancePayload;
  const rounds = cfg.rounds?.length
    ? cfg.rounds
    : [{ leftExpr: '3 + 4', leftVal: 7, rightExpr: '9', rightVal: 9 }];

  const [idx, setIdx] = useState(0);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Порівняй обидві чаші терезів та обери правильний знак!');

  const current = rounds[Math.min(idx, rounds.length - 1)];

  const pickSign = (sign: '<' | '=' | '>') => {
    if (won) return;
    const real =
      current.leftVal < current.rightVal ? '<' : current.leftVal > current.rightVal ? '>' : '=';
    if (sign === real) {
      playSuccessChime(chimesEnabled);
      const next = idx + 1;
      if (next >= rounds.length) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Усі терези зважено точно без помилок!');
        onDone(3, 20);
      } else {
        setIdx(next);
        setFeedback(`Вірно! ${current.leftExpr} ${real} ${current.rightExpr}! Наступні терези:`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`Обчисли зліва (${current.leftExpr}) і справа (${current.rightExpr}) уважніше!`);
    }
  };

  const tiltClass =
    current.leftVal > current.rightVal
      ? '-rotate-3'
      : current.leftVal < current.rightVal
        ? 'rotate-3'
        : 'rotate-0';

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-indigo-700">
            <Scale className="mr-1 inline h-4 w-4" />
            Терези рівноваги · {title}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <span className="rounded-xl bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800 tabular-nums">
          Завдання {Math.min(idx + 1, rounds.length)} / {rounds.length}
        </span>
      </div>

      {/* Animated Balance Scale */}
      <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 p-6 text-center space-y-4">
        <div className={`mx-auto flex items-center justify-center gap-3 sm:gap-5 transition-transform ${tiltClass}`}>
          <div className="min-w-[100px] rounded-2xl border-2 border-amber-400 bg-white px-4 py-4 font-display text-xl sm:text-2xl font-extrabold text-slate-900 shadow-sm">
            {current.leftExpr}
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#0057B7] bg-white font-display text-xl font-extrabold text-[#0057B7]">
            {won ? <CheckCircle2 className="h-6 w-6 text-emerald-600" /> : '?'}
          </div>
          <div className="min-w-[100px] rounded-2xl border-2 border-amber-400 bg-white px-4 py-4 font-display text-xl sm:text-2xl font-extrabold text-slate-900 shadow-sm">
            {current.rightExpr}
          </div>
        </div>
      </div>

      {!won && (
        <div className="grid grid-cols-3 gap-3">
          {(['<', '=', '>'] as const).map((sign) => (
            <button
              key={sign}
              type="button"
              onClick={() => pickSign(sign)}
              className="min-h-[54px] rounded-2xl border-2 border-slate-200 bg-slate-50 font-display text-2xl font-extrabold text-slate-900 hover:border-[#0057B7] hover:bg-blue-50 active:scale-95"
            >
              {sign}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        <Sparkles className="mr-1 inline h-4 w-4 text-indigo-600" />
        {feedback}
      </div>
    </div>
  );
}
