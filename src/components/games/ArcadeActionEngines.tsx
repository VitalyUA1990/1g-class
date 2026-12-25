import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Compass,
  RotateCcw,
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

export interface EngineActionProps {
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
// 1. РИБОЛОВЛЯ (FishingEngine)
// ============================================================================
export interface FishingPayload {
  instruction: string;
  speakPrompt?: string;
  lang?: 'uk-UA' | 'en-US';
  goalCount: number;
  goodItems: Array<{ label: string; emoji?: string; speak?: string }>;
  badItems: Array<{ label: string; emoji?: string; hint?: string }>;
}

interface SwimmingFish {
  uid: number;
  lane: number; // 0..2
  col: number; // 0..5 (moves left/right)
  dir: 1 | -1;
  label: string;
  emoji: string;
  isGood: boolean;
  speak?: string;
  hint?: string;
  fishColor: string;
}

const FISH_COLORS = [
  'bg-amber-200 border-amber-400 text-amber-950',
  'bg-cyan-100 border-cyan-400 text-cyan-950',
  'bg-rose-100 border-rose-400 text-rose-950',
  'bg-emerald-100 border-emerald-400 text-emerald-950',
];

export function FishingEngine({ title, chimesEnabled, payload, onDone }: EngineActionProps) {
  const cfg = payload as unknown as FishingPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const goal = Math.max(4, cfg.goalCount || 6);
  const uidRef = useRef(1);

  const makePoolFish = useCallback(
    (forceGood?: boolean): SwimmingFish => {
      const goodList = cfg.goodItems?.length ? cfg.goodItems : [{ label: 'А', emoji: '🐟' }];
      const badList = cfg.badItems?.length ? cfg.badItems : [{ label: 'Б', emoji: '🥾', hint: 'Не підходить!' }];
      const isGood = forceGood !== undefined ? forceGood : Math.random() < 0.56;
      const src = isGood
        ? goodList[Math.floor(Math.random() * goodList.length)]
        : badList[Math.floor(Math.random() * badList.length)];
      const lane = Math.floor(Math.random() * 3);
      const dir: 1 | -1 = lane % 2 === 0 ? 1 : -1;
      const uid = uidRef.current++;
      return {
        uid,
        lane,
        col: dir === 1 ? 0 : 4,
        dir,
        label: src.label,
        emoji: src.emoji || (isGood ? '🐠' : '🐡'),
        isGood,
        speak: 'speak' in src ? src.speak : src.label,
        hint: 'hint' in src ? src.hint : undefined,
        fishColor: FISH_COLORS[uid % FISH_COLORS.length],
      };
    },
    [cfg]
  );

  const [fishes, setFishes] = useState<SwimmingFish[]>(() => {
    const arr: SwimmingFish[] = [];
    for (let i = 0; i < 6; i++) {
      const f = makePoolFish(i % 2 === 0);
      f.col = i % 5;
      f.lane = i % 3;
      arr.push(f);
    }
    return arr;
  });
  const [caughtList, setCaughtList] = useState<string[]>([]);
  const [hookLane, setHookLane] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Натискай на рибок у воді, щоб закинути вудку!');

  const reset = () => {
    const arr: SwimmingFish[] = [];
    for (let i = 0; i < 6; i++) {
      const f = makePoolFish(i % 2 === 0);
      f.col = i % 5;
      f.lane = i % 3;
      arr.push(f);
    }
    setFishes(arr);
    setCaughtList([]);
    setHookLane(null);
    setWon(false);
    setFeedback('Вудка готова! Лови правильних рибок.');
  };

  useEffect(() => {
    if (won) return;
    const timer = window.setInterval(() => {
      setFishes((prev) => {
        const moved = prev
          .map((f) => ({ ...f, col: f.col + f.dir }))
          .filter((f) => f.col >= 0 && f.col <= 4);
        while (moved.length < 6) {
          const goodOnBoard = moved.filter((f) => f.isGood).length;
          moved.push(makePoolFish(goodOnBoard < 3));
        }
        return moved;
      });
    }, 1050);
    return () => window.clearInterval(timer);
  }, [won, makePoolFish]);

  const catchFish = (fish: SwimmingFish) => {
    if (won) return;
    setHookLane(fish.lane);
    window.setTimeout(() => setHookLane(null), 320);

    setFishes((prev) => prev.filter((f) => f.uid !== fish.uid));

    if (fish.isGood) {
      playSuccessChime(chimesEnabled);
      if (fish.speak) speakText(fish.speak, lang);
      const next = [...caughtList, fish.label];
      setCaughtList(next);
      setFeedback(`Супер улов! Впіймано «${fish.label}» (${next.length}/${goal})`);
      if (next.length >= goal) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Браво! Відерце повне правильного улову!');
        onDone(3, 20);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(fish.hint || `«${fish.label}» не підходить — відпускаємо назад у ставок!`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-sky-700">🎣 Риболовля знань · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => speakText(cfg.speakPrompt || cfg.instruction, lang)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <Volume2 className="h-4 w-4 text-[#0057B7]" />
            Завдання
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Перезапустити гру"
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Pond header with boat & progress bucket */}
      <div className="rounded-2xl border-2 border-sky-300 bg-gradient-to-b from-sky-100 via-cyan-100 to-blue-200 p-3 space-y-2.5">
        <div className="flex items-center justify-between rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-slate-800">
          <span>⛵ Рибалка з вудкою</span>
          <span className="font-mono tabular-nums text-[#0057B7]">
            🪣 Улов: {caughtList.length} / {goal}
          </span>
        </div>

        {/* 3 Swimming Water Lanes */}
        <div className="space-y-2">
          {[0, 1, 2].map((lane) => (
            <div
              key={lane}
              className={`grid grid-cols-5 gap-1.5 rounded-xl p-1.5 transition-colors ${
                hookLane === lane ? 'bg-white/60 ring-2 ring-amber-400' : 'bg-blue-500/10'
              }`}
            >
              {[0, 1, 2, 3, 4].map((col) => {
                const fish = fishes.find((f) => f.lane === lane && f.col === col);
                return (
                  <div key={col} className="min-h-[60px] flex items-center justify-center">
                    {fish ? (
                      <button
                        type="button"
                        onClick={() => catchFish(fish)}
                        className={`w-full min-h-[56px] flex flex-col items-center justify-center rounded-2xl border-2 px-1 py-1 text-center shadow-sm transition-transform active:scale-90 hover:scale-105 ${fish.fishColor}`}
                      >
                        <span className="text-lg leading-none">{fish.emoji}</span>
                        <span className="text-xs font-extrabold leading-tight truncate max-w-full">
                          {fish.label}
                        </span>
                      </button>
                    ) : (
                      <span className="text-sky-400/50 text-xs select-none" aria-hidden="true">
                        〰️
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {caughtList.length > 0 && (
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-white/75 px-3 py-2 text-xs font-bold text-emerald-800">
            <span className="text-slate-600">У відерці:</span>
            {caughtList.map((item, i) => (
              <span key={i} className="rounded-lg bg-emerald-100 px-2 py-0.5">
                {item}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 2. ПОВІТРЯНІ КУЛЬКИ (BalloonPopEngine)
// ============================================================================
export interface BalloonPopPayload {
  instruction: string;
  speakPrompt?: string;
  lang?: 'uk-UA' | 'en-US';
  goalCount: number;
  goodItems: Array<{ label: string; speak?: string }>;
  badItems: Array<{ label: string; hint?: string }>;
}

interface BalloonEntity {
  uid: number;
  label: string;
  isGood: boolean;
  speak?: string;
  hint?: string;
  palette: string;
  popped?: boolean;
}

const BALLOON_PALETTES = [
  'bg-rose-400 border-rose-600 text-white',
  'bg-sky-400 border-sky-600 text-white',
  'bg-amber-400 border-amber-600 text-slate-900',
  'bg-emerald-400 border-emerald-600 text-slate-950',
  'bg-violet-400 border-violet-600 text-white',
];

export function BalloonPopEngine({ title, chimesEnabled, payload, onDone }: EngineActionProps) {
  const cfg = payload as unknown as BalloonPopPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const goal = Math.max(4, cfg.goalCount || 6);

  const buildBalloons = useCallback((): BalloonEntity[] => {
    const goodSrc = cfg.goodItems?.length ? cfg.goodItems : [{ label: 'А' }];
    const badSrc = cfg.badItems?.length ? cfg.badItems : [{ label: 'М', hint: 'Це інше!' }];
    const list: BalloonEntity[] = [];
    let uid = 1;
    for (let i = 0; i < goal + 2; i++) {
      const g = goodSrc[i % goodSrc.length];
      list.push({
        uid: uid++,
        label: g.label,
        isGood: true,
        speak: g.speak ?? g.label,
        palette: BALLOON_PALETTES[uid % BALLOON_PALETTES.length],
      });
    }
    for (let i = 0; i < Math.min(8, Math.max(4, goal)); i++) {
      const b = badSrc[i % badSrc.length];
      list.push({
        uid: uid++,
        label: b.label,
        isGood: false,
        hint: b.hint,
        palette: BALLOON_PALETTES[(uid + 2) % BALLOON_PALETTES.length],
      });
    }
    return shuffleArr(list).slice(0, 12);
  }, [cfg.goodItems, cfg.badItems, goal]);

  const [balloons, setBalloons] = useState<BalloonEntity[]>(buildBalloons);
  const [poppedCount, setPoppedCount] = useState(0);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Лопай тільки правильні повітряні кульки!');

  const reset = () => {
    setBalloons(buildBalloons());
    setPoppedCount(0);
    setWon(false);
    setFeedback('Полетіли! Лопай потрібні кульки.');
  };

  const popBalloon = (b: BalloonEntity) => {
    if (won || b.popped) return;
    if (b.isGood) {
      playSuccessChime(chimesEnabled);
      if (b.speak) speakText(b.speak, lang);
      setBalloons((prev) => prev.map((x) => (x.uid === b.uid ? { ...x, popped: true } : x)));
      const nextCount = poppedCount + 1;
      setPoppedCount(nextCount);
      setFeedback(`Бах! Кулька «${b.label}» лопнула правильно!`);
      if (nextCount >= goal) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Ура! Всі потрібні кульки зібрано в небі!');
        onDone(3, 20);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(b.hint || `Кулька «${b.label}» не підходить — залиш її літати!`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-rose-600">🎈 Повітряні кульки · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-amber-100 px-3 py-1.5 font-mono text-xs font-bold text-amber-950 tabular-nums">
            Лопнуто: {poppedCount} / {goal}
          </span>
          <button
            type="button"
            onClick={() => speakText(cfg.speakPrompt || cfg.instruction, lang)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700"
          >
            <Volume2 className="h-4 w-4 text-[#0057B7]" />
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-b from-sky-200 via-sky-100 to-white p-4">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {balloons.map((b, idx) => (
            <div key={b.uid} className="flex flex-col items-center">
              {b.popped ? (
                <div className="flex h-20 w-full items-center justify-center rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/70 text-xs font-bold text-emerald-700">
                  💥 Є!
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => popBalloon(b)}
                  style={{ transform: `translateY(${idx % 2 === 0 ? '-2px' : '3px'})` }}
                  className={`group flex flex-col items-center justify-center w-full min-h-[82px] rounded-[2rem] border-2 px-2 py-2 shadow-sm transition-transform hover:scale-105 active:scale-90 ${b.palette}`}
                >
                  <span className="text-sm sm:text-base font-extrabold leading-tight text-center">
                    {b.label}
                  </span>
                  <span className="mt-1 text-[10px] opacity-80" aria-hidden="true">
                    🎈
                  </span>
                </button>
              )}
            </div>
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
// 3. ЧАРІВНЕ ДЕРЕВО (MagicTreeEngine)
// ============================================================================
export interface MagicTreePayload {
  mode: 'word' | 'collect';
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  treeEmoji?: string;
  targetWord?: string; // for mode='word'
  distractorLetters?: string[];
  goodFruits?: Array<{ label: string; emoji?: string; speak?: string }>; // for mode='collect'
  badFruits?: Array<{ label: string; emoji?: string; hint?: string }>;
  goalCount?: number;
}

interface TreeDropItem {
  uid: number;
  label: string;
  emoji: string;
  isGood: boolean;
  used?: boolean;
  hint?: string;
}

export function MagicTreeEngine({ title, chimesEnabled, payload, onDone }: EngineActionProps) {
  const cfg = payload as unknown as MagicTreePayload;
  const lang = cfg.lang ?? 'uk-UA';
  const [shaken, setShaken] = useState(false);
  const [shakingNow, setShakingNow] = useState(false);

  const initialDrops = useMemo((): TreeDropItem[] => {
    let uid = 1;
    if (cfg.mode === 'word' && cfg.targetWord) {
      const letters = cfg.targetWord.split('');
      const extras = (cfg.distractorLetters ?? ['К', 'М', 'Т', 'А']).slice(0, 4);
      return shuffleArr([
        ...letters.map((ch) => ({ uid: uid++, label: ch, emoji: '🍎', isGood: true })),
        ...extras.map((ch) => ({ uid: uid++, label: ch, emoji: '🍏', isGood: false })),
      ]);
    }
    const goods = cfg.goodFruits ?? [{ label: 'А', emoji: '🍎' }];
    const bads = cfg.badFruits ?? [{ label: 'Б', emoji: '🍂', hint: 'Не підходить!' }];
    return shuffleArr([
      ...goods.map((g) => ({ uid: uid++, label: g.label, emoji: g.emoji || '🍎', isGood: true })),
      ...bads.map((b) => ({
        uid: uid++,
        label: b.label,
        emoji: b.emoji || '🍂',
        isGood: false,
        hint: b.hint,
      })),
    ]);
  }, [cfg]);

  const [drops, setDrops] = useState<TreeDropItem[]>(initialDrops);
  const [builtWord, setBuiltWord] = useState<string[]>([]);
  const [collected, setCollected] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Спочатку натисни «Струсити дерево», щоб посипались плоди!');

  const wordGoal = cfg.targetWord ? cfg.targetWord.length : 0;
  const collectGoal = cfg.goalCount ?? (cfg.goodFruits?.length || 5);

  const shakeTree = () => {
    playSoftTap(chimesEnabled);
    setShakingNow(true);
    window.setTimeout(() => {
      setShakingNow(false);
      setShaken(true);
      setFeedback(
        cfg.mode === 'word'
          ? `Плоди впали! Збери по порядку слово: ${cfg.targetWord}`
          : 'Листочки й плоди на траві! Збирай тільки правильні!'
      );
    }, 360);
  };

  const reset = () => {
    setShaken(false);
    setDrops(initialDrops.map((d) => ({ ...d, used: false })));
    setBuiltWord([]);
    setCollected([]);
    setWon(false);
    setFeedback('Натисни на дерево або кнопку, щоб струсити плоди!');
  };

  const pickDrop = (item: TreeDropItem) => {
    if (!shaken || won || item.used) return;
    if (cfg.mode === 'word' && cfg.targetWord) {
      const neededChar = cfg.targetWord[builtWord.length];
      if (item.label === neededChar) {
        playSuccessChime(chimesEnabled);
        setDrops((prev) => prev.map((d) => (d.uid === item.uid ? { ...d, used: true } : d)));
        const nextWord = [...builtWord, item.label];
        setBuiltWord(nextWord);
        if (nextWord.length === wordGoal) {
          setWon(true);
          playVictoryFanfare(chimesEnabled);
          speakText(cfg.targetWord, lang);
          setFeedback(`Чудово! Слово «${cfg.targetWord}» зібрано з дерева!`);
          onDone(3, 20);
        } else {
          setFeedback(`Буква «${item.label}» на місці! Шукай наступну.`);
        }
      } else {
        playGentleRetryChime(chimesEnabled);
        setFeedback(`Зараз потрібна буква «${neededChar}», а не «${item.label}»!`);
      }
      return;
    }

    if (item.isGood) {
      playSuccessChime(chimesEnabled);
      speakText(item.label, lang);
      setDrops((prev) => prev.map((d) => (d.uid === item.uid ? { ...d, used: true } : d)));
      const next = [...collected, item.label];
      setCollected(next);
      setFeedback(`Зібрано «${item.label}» (${next.length}/${collectGoal})`);
      if (next.length >= collectGoal) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Ура! Кошик під чарівним деревом наповнено!');
        onDone(3, 20);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(item.hint || `«${item.label}» залишаємо на траві!`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-emerald-700">🌳 Чарівне дерево · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700"
        >
          <RotateCcw className="h-4 w-4" />
          Знову
        </button>
      </div>

      {/* Tree Canopy Stage */}
      <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-sky-100 via-emerald-50 to-lime-100 p-4 text-center space-y-3">
        <button
          type="button"
          onClick={shakeTree}
          className={`mx-auto flex flex-col items-center justify-center rounded-3xl border-2 border-emerald-400 bg-emerald-600 px-8 py-4 text-white shadow-sm transition-transform hover:bg-emerald-700 active:scale-95 ${
            shakingNow ? 'animate-bounce' : ''
          }`}
        >
          <span className="text-5xl leading-none">{cfg.treeEmoji || '🌳'}</span>
          <span className="mt-2 text-xs sm:text-sm font-extrabold">
            {shaken ? 'Дерево струшено! Обирай плоди знизу 👇' : 'Струсити дерево!'}
          </span>
        </button>

        {cfg.mode === 'word' && cfg.targetWord && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {cfg.targetWord.split('').map((_ch, idx) => (
              <div
                key={idx}
                className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-lg font-extrabold ${
                  idx < builtWord.length
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : 'border-dashed border-emerald-400 bg-white text-slate-300'
                }`}
              >
                {idx < builtWord.length ? builtWord[idx] : '?'}
              </div>
            ))}
          </div>
        )}

        {shaken && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-2">
            {drops.map((d) => (
              <button
                key={d.uid}
                type="button"
                disabled={d.used}
                onClick={() => pickDrop(d)}
                className={`flex min-h-[58px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-1.5 text-center transition-all ${
                  d.used
                    ? 'border-emerald-200 bg-emerald-50/50 opacity-40'
                    : 'border-amber-300 bg-white text-slate-900 shadow-sm hover:border-[#0057B7] active:scale-95'
                }`}
              >
                <span className="text-lg leading-none">{d.emoji}</span>
                <span className="text-xs sm:text-sm font-extrabold">{d.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 4. ПОШУК СКАРБІВ (TreasureHuntEngine)
// ============================================================================
export interface TreasureChestItem {
  label: string;
  isTreasure: boolean;
  rewardEmoji?: string;
  hint?: string;
}

export interface TreasureHuntPayload {
  instruction: string;
  speakPrompt?: string;
  lang?: 'uk-UA' | 'en-US';
  chests: TreasureChestItem[]; // 9..15 chests
}

export function TreasureHuntEngine({ title, chimesEnabled, payload, onDone }: EngineActionProps) {
  const cfg = payload as unknown as TreasureHuntPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const [chests, setChests] = useState(() => shuffleArr(cfg.chests || []));
  const [openedIdx, setOpenedIdx] = useState<number[]>([]);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Натискай на скрині, щоб знайти всі правильні скарби!');

  const totalTreasures = useMemo(() => chests.filter((c) => c.isTreasure).length, [chests]);
  const foundTreasures = useMemo(
    () => openedIdx.filter((idx) => chests[idx]?.isTreasure).length,
    [openedIdx, chests]
  );

  const reset = () => {
    setChests(shuffleArr(cfg.chests || []));
    setOpenedIdx([]);
    setWon(false);
    setFeedback('Нова карта скарбів! Відкривай скрині!');
  };

  const openChest = (idx: number) => {
    if (won || openedIdx.includes(idx)) return;
    const item = chests[idx];
    setOpenedIdx((prev) => [...prev, idx]);

    if (item.isTreasure) {
      playSuccessChime(chimesEnabled);
      speakText(item.label, lang);
      const nextFound = foundTreasures + 1;
      setFeedback(`Знайдено скарб «${item.label}»! (${nextFound}/${totalTreasures})`);
      if (nextFound >= totalTreasures) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Усі скарби острова зібрано! Справжній капітан!');
        onDone(3, 20);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(item.hint || `У цій скрині «${item.label}» — тут сидить крабик 🦀!`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-amber-700">💎 Пошук скарбів · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-amber-100 px-3 py-1.5 font-mono text-xs font-bold text-amber-950 tabular-nums">
            💎 {foundTreasures} / {totalTreasures}
          </span>
          <button
            type="button"
            onClick={() => speakText(cfg.speakPrompt || cfg.instruction, lang)}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-3 text-slate-700"
          >
            <Volume2 className="h-4 w-4 text-[#0057B7]" />
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 p-4">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
          {chests.map((c, idx) => {
            const isOpen = openedIdx.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={isOpen}
                onClick={() => openChest(idx)}
                className={`flex min-h-[78px] flex-col items-center justify-center rounded-2xl border-2 p-2 text-center transition-all ${
                  !isOpen
                    ? 'border-amber-400 bg-amber-100 text-amber-950 hover:bg-amber-200 active:scale-95'
                    : c.isTreasure
                      ? 'border-emerald-500 bg-emerald-100 text-emerald-950'
                      : 'border-slate-300 bg-slate-100 text-slate-500'
                }`}
              >
                <span className="text-xl leading-none">
                  {!isOpen ? '🧰' : c.isTreasure ? c.rewardEmoji || '💎' : '🦀'}
                </span>
                <span className="mt-1 text-xs font-extrabold leading-tight break-words max-w-full">
                  {c.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        <Compass className="mr-1 inline h-4 w-4 text-amber-600" />
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 5. ПОЛІТ ЛІТАКА / РАКЕТИ (FlightPilotEngine)
// ============================================================================
export interface FlightPilotPayload {
  instruction: string;
  vehicleEmoji?: string; // '🚀' | '✈️'
  lang?: 'uk-UA' | 'en-US';
  goalCount: number;
  goodTargets: Array<{ label: string; speak?: string }>;
  badTargets: Array<{ label: string; hint?: string }>;
}

interface SkyWaveItem {
  uid: number;
  lane: number; // 0..3
  col: number; // 0..5 (comes from col 5 -> col 0)
  label: string;
  isGood: boolean;
  speak?: string;
  hint?: string;
}

export function FlightPilotEngine({ title, chimesEnabled, payload, onDone }: EngineActionProps) {
  const cfg = payload as unknown as FlightPilotPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const vehicle = cfg.vehicleEmoji || '🚀';
  const goal = Math.max(4, cfg.goalCount || 6);
  const uidRef = useRef(1);

  const [planeLane, setPlaneLane] = useState(1);
  const planeLaneRef = useRef(1);
  const [collected, setCollected] = useState(0);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Піднімай або опускай транспорт, щоб зловити правильні хмаринки!');

  const spawnItem = useCallback(
    (forceGood?: boolean): SkyWaveItem => {
      const goods = cfg.goodTargets?.length ? cfg.goodTargets : [{ label: '10' }];
      const bads = cfg.badTargets?.length ? cfg.badTargets : [{ label: '⛈️', hint: 'Грозова хмара!' }];
      const isGood = forceGood !== undefined ? forceGood : Math.random() < 0.6;
      const src = isGood
        ? goods[Math.floor(Math.random() * goods.length)]
        : bads[Math.floor(Math.random() * bads.length)];
      return {
        uid: uidRef.current++,
        lane: Math.floor(Math.random() * 4),
        col: 4,
        label: src.label,
        isGood,
        speak: 'speak' in src ? src.speak : src.label,
        hint: 'hint' in src ? src.hint : undefined,
      };
    },
    [cfg]
  );

  const [skyItems, setSkyItems] = useState<SkyWaveItem[]>(() => [
    { ...spawnItem(true), col: 3, lane: 1 },
    { ...spawnItem(false), col: 4, lane: 2 },
  ]);

  const movePlane = (lane: number) => {
    const clamped = Math.max(0, Math.min(3, lane));
    planeLaneRef.current = clamped;
    setPlaneLane(clamped);
    playSoftTap(chimesEnabled);
  };

  useEffect(() => {
    if (won) return;
    const timer = window.setInterval(() => {
      setSkyItems((prev) => {
        const nextList: SkyWaveItem[] = [];
        for (const item of prev) {
          const nextCol = item.col - 1;
          if (nextCol === 0) {
            if (item.lane === planeLaneRef.current) {
              if (item.isGood) {
                playSuccessChime(chimesEnabled);
                if (item.speak) speakText(item.speak, lang);
                setCollected((c) => {
                  const total = c + 1;
                  setFeedback(`Точно в ціль! Зібрано «${item.label}» (${total}/${goal})`);
                  if (total >= goal) {
                    setWon(true);
                    playVictoryFanfare(chimesEnabled);
                    onDone(3, 20);
                  }
                  return total;
                });
              } else {
                playGentleRetryChime(chimesEnabled);
                setFeedback(item.hint || `Ой, зачепили «${item.label}»! Оминай зайве.`);
              }
            }
          } else if (nextCol > 0) {
            nextList.push({ ...item, col: nextCol });
          }
        }
        if (nextList.length < 3) {
          const hasGood = nextList.some((x) => x.isGood);
          nextList.push(spawnItem(!hasGood));
        }
        return nextList;
      });
    }, 950);
    return () => window.clearInterval(timer);
  }, [won, chimesEnabled, lang, goal, onDone, spawnItem]);

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-indigo-700">🚀 Політ у небі · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <span className="rounded-xl bg-amber-100 px-3 py-1.5 font-mono text-xs font-bold text-amber-950 tabular-nums">
          Зібрано: {collected} / {goal}
        </span>
      </div>

      {/* 4 Flight Lanes x 5 Columns */}
      <div className="rounded-2xl border-2 border-indigo-300 bg-gradient-to-r from-slate-900 via-indigo-950 to-sky-900 p-3 space-y-1.5">
        {[0, 1, 2, 3].map((lane) => (
          <div key={lane} className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map((col) => {
              const isPlane = col === 0 && planeLane === lane;
              const skyItem = skyItems.find((s) => s.lane === lane && s.col === col);
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => movePlane(lane)}
                  className={`min-h-[54px] flex items-center justify-center rounded-xl border text-center transition-all ${
                    isPlane
                      ? 'border-amber-400 bg-amber-300 text-2xl shadow-md'
                      : skyItem
                        ? skyItem.isGood
                          ? 'border-emerald-300 bg-emerald-100 text-emerald-950 font-extrabold text-xs px-1'
                          : 'border-rose-300 bg-rose-100 text-rose-950 font-extrabold text-xs px-1'
                        : 'border-white/10 bg-white/5 hover:bg-white/15'
                  }`}
                >
                  {isPlane ? vehicle : skyItem ? skyItem.label : ''}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => movePlane(planeLane - 1)}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-slate-100 text-sm font-bold text-slate-900 active:bg-[#0057B7] active:text-white"
        >
          <ArrowUp className="h-5 w-5" />
          Вище
        </button>
        <button
          type="button"
          onClick={() => movePlane(planeLane + 1)}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-slate-100 text-sm font-bold text-slate-900 active:bg-[#0057B7] active:text-white"
        >
          <ArrowDown className="h-5 w-5" />
          Нижче
        </button>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 6. ГОРОД І ВРОЖАЙ (GardenHarvestEngine)
// ============================================================================
export interface HarvestCropItem {
  label: string;
  emoji: string;
  shouldHarvest: boolean;
  hint?: string;
}

export interface GardenHarvestPayload {
  instruction: string;
  speakPrompt?: string;
  lang?: 'uk-UA' | 'en-US';
  crops: HarvestCropItem[]; // 9..16 items
}

export function GardenHarvestEngine({ title, chimesEnabled, payload, onDone }: EngineActionProps) {
  const cfg = payload as unknown as GardenHarvestPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const [crops, setCrops] = useState(() => shuffleArr(cfg.crops || []));
  const [harvested, setHarvested] = useState<number[]>([]);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Збирай з грядки тільки потрібний урожай у кошик!');

  const goal = useMemo(() => crops.filter((c) => c.shouldHarvest).length, [crops]);

  const reset = () => {
    setCrops(shuffleArr(cfg.crops || []));
    setHarvested([]);
    setWon(false);
    setFeedback('Грядка оновлена! Обирай потрібні плоди.');
  };

  const pickCrop = (idx: number) => {
    if (won || harvested.includes(idx)) return;
    const crop = crops[idx];
    if (crop.shouldHarvest) {
      playSuccessChime(chimesEnabled);
      speakText(crop.label, lang);
      const next = [...harvested, idx];
      setHarvested(next);
      setFeedback(`У кошик: ${crop.emoji} ${crop.label} (${next.length}/${goal})`);
      if (next.length >= goal) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Урожай зібрано без жодної помилки!');
        onDone(3, 20);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(crop.hint || `«${crop.label}» нехай ще росте або не підходить!`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-emerald-700">🥕 Город знань · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-emerald-100 px-3 py-1.5 font-mono text-xs font-bold text-emerald-950 tabular-nums">
            🧺 {harvested.length} / {goal}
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

      <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-lime-50 to-amber-100/70 p-4">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
          {crops.map((c, idx) => {
            const done = harvested.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={done}
                onClick={() => pickCrop(idx)}
                className={`flex min-h-[76px] flex-col items-center justify-center rounded-2xl border-2 p-2 transition-all ${
                  done
                    ? 'border-emerald-300 bg-emerald-100/60 opacity-45'
                    : 'border-amber-400/70 bg-white text-slate-900 shadow-sm hover:border-emerald-600 active:scale-95'
                }`}
              >
                <span className="text-2xl leading-none">{done ? '✅' : c.emoji}</span>
                <span className="mt-1 text-xs font-extrabold text-center leading-tight">{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        <Sparkles className="mr-1 inline h-4 w-4 text-emerald-600" />
        {feedback}
      </div>
    </div>
  );
}
