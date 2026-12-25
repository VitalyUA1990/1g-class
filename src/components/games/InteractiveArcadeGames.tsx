import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Pause,
  Play,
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

export interface ArcadeEngineProps {
  title: string;
  chimesEnabled: boolean;
  payload: Record<string, unknown>;
  onDone: (stars?: number, pts?: number) => void;
}

// ============================================================================
// 1. KNOWLEDGE SNAKE ENGINE (Змійка знань — послідовна або категорійна)
// ============================================================================
export interface SnakePayload {
  mode: 'sequence' | 'category';
  instruction: string;
  speakPrompt?: string;
  lang?: 'uk-UA' | 'en-US';
  sequenceTargets?: Array<{ label: string; speak?: string }>;
  goodPool?: Array<{ label: string; speak?: string }>;
  badPool?: Array<{ label: string; hint?: string }>;
  goalCount?: number;
}

interface SnakeCellItem {
  x: number;
  y: number;
  label: string;
  kind: 'good' | 'bad';
  stepIdx?: number;
  speak?: string;
  hint?: string;
}

const SNAKE_COLS = 8;
const SNAKE_ROWS = 7;

type Dir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

function randomFreeCell(occupied: Array<{ x: number; y: number }>): { x: number; y: number } {
  const free: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < SNAKE_ROWS; y++) {
    for (let x = 0; x < SNAKE_COLS; x++) {
      if (!occupied.some((o) => o.x === x && o.y === y)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) return { x: 0, y: 0 };
  return free[Math.floor(Math.random() * free.length)];
}

function buildInitialSnakeItems(
  cfg: SnakePayload,
  snakeBody: Array<{ x: number; y: number }>
): SnakeCellItem[] {
  const occupied = [...snakeBody];
  const items: SnakeCellItem[] = [];

  if (cfg.mode === 'sequence' && cfg.sequenceTargets && cfg.sequenceTargets.length > 0) {
    cfg.sequenceTargets.forEach((t, idx) => {
      const pos = randomFreeCell(occupied);
      occupied.push(pos);
      items.push({
        ...pos,
        label: t.label,
        kind: 'good',
        stepIdx: idx,
        speak: t.speak ?? t.label,
      });
    });
    const badList = cfg.badPool ?? [{ label: '🪨', hint: 'Це перешкода! Обійди її.' }];
    for (let i = 0; i < Math.min(3, badList.length); i++) {
      const b = badList[i];
      const pos = randomFreeCell(occupied);
      occupied.push(pos);
      items.push({ ...pos, label: b.label, kind: 'bad', hint: b.hint });
    }
    return items;
  }

  const goodPool = cfg.goodPool ?? [{ label: 'А' }, { label: 'О' }, { label: 'У' }];
  const badPool = cfg.badPool ?? [{ label: 'М', hint: 'Це приголосний!' }];

  for (let i = 0; i < 3; i++) {
    const g = goodPool[i % goodPool.length];
    const pos = randomFreeCell(occupied);
    occupied.push(pos);
    items.push({ ...pos, label: g.label, kind: 'good', speak: g.speak ?? g.label });
  }
  for (let i = 0; i < 3; i++) {
    const b = badPool[i % badPool.length];
    const pos = randomFreeCell(occupied);
    occupied.push(pos);
    items.push({ ...pos, label: b.label, kind: 'bad', hint: b.hint });
  }
  return items;
}

export function KnowledgeSnakeEngine({ title, chimesEnabled, payload, onDone }: ArcadeEngineProps) {
  const cfg = payload as unknown as SnakePayload;
  const lang = cfg.lang ?? 'uk-UA';
  const goalCount =
    cfg.mode === 'sequence'
      ? (cfg.sequenceTargets?.length ?? 4)
      : (cfg.goalCount ?? 5);

  const [snake, setSnake] = useState<Array<{ x: number; y: number }>>([
    { x: 2, y: 3 },
    { x: 1, y: 3 },
  ]);
  const dirRef = useRef<Dir>('RIGHT');
  const [running, setRunning] = useState(true);
  const [collected, setCollected] = useState(0);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState<string>('Керуй змійкою та збирай потрібне!');
  const [items, setItems] = useState<SnakeCellItem[]>(() =>
    buildInitialSnakeItems(cfg, [
      { x: 2, y: 3 },
      { x: 1, y: 3 },
    ])
  );

  const resetGame = useCallback(() => {
    const startSnake = [
      { x: 2, y: 3 },
      { x: 1, y: 3 },
    ];
    setSnake(startSnake);
    dirRef.current = 'RIGHT';
    setCollected(0);
    setWon(false);
    setRunning(true);
    setFeedback('Поїхали! Збирай правильні клітинки.');
    setItems(buildInitialSnakeItems(cfg, startSnake));
  }, [cfg]);

  const changeDirection = useCallback((nextDir: Dir) => {
    const cur = dirRef.current;
    if (
      (cur === 'UP' && nextDir === 'DOWN') ||
      (cur === 'DOWN' && nextDir === 'UP') ||
      (cur === 'LEFT' && nextDir === 'RIGHT') ||
      (cur === 'RIGHT' && nextDir === 'LEFT')
    ) {
      return;
    }
    dirRef.current = nextDir;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        changeDirection('UP');
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        changeDirection('DOWN');
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        changeDirection('LEFT');
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        changeDirection('RIGHT');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [changeDirection]);

  useEffect(() => {
    if (!running || won) return;
    const timer = setInterval(() => {
      setSnake((prev) => {
        const head = prev[0];
        const d = dirRef.current;
        let nx = head.x;
        let ny = head.y;
        if (d === 'UP') ny = (head.y - 1 + SNAKE_ROWS) % SNAKE_ROWS;
        if (d === 'DOWN') ny = (head.y + 1) % SNAKE_ROWS;
        if (d === 'LEFT') nx = (head.x - 1 + SNAKE_COLS) % SNAKE_COLS;
        if (d === 'RIGHT') nx = (head.x + 1) % SNAKE_COLS;

        const nextHead = { x: nx, y: ny };
        const hitItem = items.find((it) => it.x === nx && it.y === ny);

        if (!hitItem) {
          return [nextHead, ...prev.slice(0, prev.length - 1)];
        }

        if (cfg.mode === 'sequence') {
          if (hitItem.kind === 'good' && hitItem.stepIdx === collected) {
            const nextStep = collected + 1;
            const grown = [nextHead, ...prev];
            setCollected(nextStep);
            setItems((old) => old.filter((o) => !(o.x === nx && o.y === ny)));
            if (hitItem.speak) speakText(hitItem.speak, lang);
            if (nextStep >= goalCount) {
              playVictoryFanfare(chimesEnabled);
              setWon(true);
              setRunning(false);
              setFeedback('Перемога! Усе зібрано в правильному порядку!');
              onDone(3, 15);
            } else {
              playSuccessChime(chimesEnabled);
              setFeedback(`Супер! Далі шукай: ${cfg.sequenceTargets?.[nextStep]?.label ?? ''}`);
            }
            return grown;
          } else {
            playGentleRetryChime(chimesEnabled);
            setFeedback(
              hitItem.hint ??
                `Спочатку потрібно зібрати «${cfg.sequenceTargets?.[collected]?.label ?? ''}»!`
            );
            return [nextHead, ...prev.slice(0, prev.length - 1)];
          }
        } else {
          // category mode
          if (hitItem.kind === 'good') {
            const nextCount = collected + 1;
            const grown = [nextHead, ...prev];
            setCollected(nextCount);
            if (hitItem.speak) speakText(hitItem.speak, lang);
            if (nextCount >= goalCount) {
              playVictoryFanfare(chimesEnabled);
              setWon(true);
              setRunning(false);
              setItems((old) => old.filter((o) => !(o.x === nx && o.y === ny)));
              setFeedback('Перемога! Корисне зібрано!');
              onDone(3, 15);
            } else {
              playSuccessChime(chimesEnabled);
              const goodPool = cfg.goodPool ?? [{ label: 'А' }];
              const replacement = goodPool[Math.floor(Math.random() * goodPool.length)];
              const newPos = randomFreeCell([
                ...grown,
                ...items.filter((o) => !(o.x === nx && o.y === ny)),
              ]);
              setItems((old) => [
                ...old.filter((o) => !(o.x === nx && o.y === ny)),
                {
                  ...newPos,
                  label: replacement.label,
                  kind: 'good',
                  speak: replacement.speak ?? replacement.label,
                },
              ]);
              setFeedback(`Молодець! Зібрано ${nextCount} з ${goalCount}.`);
            }
            return grown;
          } else {
            playGentleRetryChime(chimesEnabled);
            setFeedback(hitItem.hint ?? 'Ой, це не підходить! Оминай перешкоди.');
            const badPool = cfg.badPool ?? [{ label: '🪨' }];
            const replacement = badPool[Math.floor(Math.random() * badPool.length)];
            const newPos = randomFreeCell([nextHead, ...prev, ...items]);
            setItems((old) => [
              ...old.filter((o) => !(o.x === nx && o.y === ny)),
              { ...newPos, label: replacement.label, kind: 'bad', hint: replacement.hint },
            ]);
            return [nextHead, ...prev.slice(0, prev.length - 1)];
          }
        }
      });
    }, 420);
    return () => clearInterval(timer);
  }, [running, won, items, cfg, collected, goalCount, chimesEnabled, lang, onDone]);

  const currentTargetLabel =
    cfg.mode === 'sequence'
      ? cfg.sequenceTargets?.[collected]?.label ?? 'Фініш!'
      : `${collected} / ${goalCount}`;

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-emerald-700">Змійка знань · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          {cfg.speakPrompt && (
            <button
              type="button"
              onClick={() => speakText(cfg.speakPrompt!, lang)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700"
            >
              <Volume2 className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
              Слухати
            </button>
          )}
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            disabled={won}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 disabled:opacity-40"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Пауза' : 'Старт'}
          </button>
          <button
            type="button"
            onClick={resetGame}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            Спочатку
          </button>
        </div>
      </div>

      {/* Live Target HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-bold text-emerald-950">
        <span>
          {cfg.mode === 'sequence' ? 'Наступна ціль: ' : 'Зібрано: '}
          <span className="ml-1 rounded-lg bg-white px-2.5 py-0.5 font-mono text-sm text-[#0057B7]">
            {currentTargetLabel}
          </span>
        </span>
        {cfg.mode === 'sequence' && cfg.sequenceTargets && (
          <div className="flex flex-wrap gap-1">
            {cfg.sequenceTargets.map((t, idx) => (
              <span
                key={`${t.label}-${idx}`}
                className={`rounded-md px-1.5 py-0.5 font-mono text-xs ${
                  idx < collected
                    ? 'bg-emerald-600 text-white'
                    : idx === collected
                      ? 'bg-amber-400 text-slate-900'
                      : 'bg-white text-slate-500'
                }`}
              >
                {t.label}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 8x7 Grid */}
      <div
        className="mx-auto grid max-w-md grid-cols-8 gap-1 rounded-2xl border-2 border-emerald-700/30 bg-emerald-950/90 p-2"
        role="grid"
        aria-label="Ігрове поле Змійка"
      >
        {Array.from({ length: SNAKE_ROWS * SNAKE_COLS }, (_, idx) => {
          const x = idx % SNAKE_COLS;
          const y = Math.floor(idx / SNAKE_COLS);
          const snakeIdx = snake.findIndex((s) => s.x === x && s.y === y);
          const item = items.find((it) => it.x === x && it.y === y);
          const isHead = snakeIdx === 0;
          const isBody = snakeIdx > 0;
          const isNextTarget =
            item?.kind === 'good' &&
            (cfg.mode === 'category' || item.stepIdx === collected);

          return (
            <button
              key={`${x}-${y}`}
              type="button"
              onClick={() => {
                // Tap-to-steer toward tapped tile relative to snake head
                const head = snake[0];
                const dx = x - head.x;
                const dy = y - head.y;
                if (Math.abs(dx) >= Math.abs(dy)) {
                  if (dx > 0) changeDirection('RIGHT');
                  else if (dx < 0) changeDirection('LEFT');
                } else {
                  if (dy > 0) changeDirection('DOWN');
                  else if (dy < 0) changeDirection('UP');
                }
              }}
              className={`aspect-square flex items-center justify-center rounded-lg text-xs sm:text-sm font-extrabold transition-colors select-none ${
                isHead
                  ? 'bg-amber-400 text-slate-900 shadow-sm'
                  : isBody
                    ? 'bg-emerald-500 text-white'
                    : item
                      ? item.kind === 'bad'
                        ? 'bg-rose-500/90 text-white'
                        : isNextTarget
                          ? 'bg-sky-400 text-slate-950 ring-2 ring-amber-300'
                          : 'bg-slate-700 text-slate-200'
                      : 'bg-emerald-900/60'
              }`}
            >
              {isHead ? '🐍' : isBody ? '●' : item ? item.label : ''}
            </button>
          );
        })}
      </div>

      {/* Tablet/Phone D-Pad Controls */}
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            playSoftTap(chimesEnabled);
            changeDirection('UP');
          }}
          aria-label="Вгору"
          className="flex h-12 w-14 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-slate-800 active:bg-[#0057B7] active:text-white"
        >
          <ArrowUp className="h-6 w-6" />
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playSoftTap(chimesEnabled);
              changeDirection('LEFT');
            }}
            aria-label="Ліворуч"
            className="flex h-12 w-14 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-slate-800 active:bg-[#0057B7] active:text-white"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => {
              playSoftTap(chimesEnabled);
              changeDirection('DOWN');
            }}
            aria-label="Вниз"
            className="flex h-12 w-14 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-slate-800 active:bg-[#0057B7] active:text-white"
          >
            <ArrowDown className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => {
              playSoftTap(chimesEnabled);
              changeDirection('RIGHT');
            }}
            aria-label="Праворуч"
            className="flex h-12 w-14 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-slate-800 active:bg-[#0057B7] active:text-white"
          >
            <ArrowRight className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 2. BASKET CATCHER ENGINE (Лови в кошик правильні предмети!)
// ============================================================================
export interface BasketCatchPayload {
  instruction: string;
  basketEmoji?: string;
  goalCount?: number;
  lang?: 'uk-UA' | 'en-US';
  goodItems: Array<{ label: string; emoji?: string; speak?: string }>;
  badItems: Array<{ label: string; emoji?: string; hint?: string }>;
}

interface FallingDrop {
  id: number;
  col: number;
  row: number; // 0..4 (5 = basket row)
  label: string;
  emoji?: string;
  isGood: boolean;
  speak?: string;
  hint?: string;
}

const CATCH_COLS = 5;
const CATCH_ROWS = 5;

export function BasketCatcherEngine({ title, chimesEnabled, payload, onDone }: ArcadeEngineProps) {
  const cfg = payload as unknown as BasketCatchPayload;
  const goal = cfg.goalCount ?? 5;
  const basketEmoji = cfg.basketEmoji ?? '🧺';
  const lang = cfg.lang ?? 'uk-UA';

  const [basketCol, setBasketCol] = useState(2);
  const basketColRef = useRef(2);
  const [drops, setDrops] = useState<FallingDrop[]>([]);
  const [caught, setCaught] = useState(0);
  const [won, setWon] = useState(false);
  const [running, setRunning] = useState(true);
  const [feedback, setFeedback] = useState('Рухай кошик і лови лише правильне!');
  const nextDropId = useRef(1);
  const tickCount = useRef(0);

  const moveBasket = useCallback((nextCol: number) => {
    const clamped = Math.max(0, Math.min(CATCH_COLS - 1, nextCol));
    basketColRef.current = clamped;
    setBasketCol(clamped);
  }, []);

  const resetCatcher = () => {
    setDrops([]);
    setCaught(0);
    setWon(false);
    setRunning(true);
    moveBasket(2);
    setFeedback('Лови правильні картки у кошик!');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') moveBasket(basketColRef.current - 1);
      if (e.key === 'ArrowRight' || e.key === 'd') moveBasket(basketColRef.current + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moveBasket]);

  useEffect(() => {
    if (!running || won) return;
    const timer = setInterval(() => {
      tickCount.current += 1;
      setDrops((prev) => {
        const moved: FallingDrop[] = [];
        for (const d of prev) {
          const nextRow = d.row + 1;
          if (nextRow >= CATCH_ROWS) {
            if (d.col === basketColRef.current) {
              if (d.isGood) {
                playSuccessChime(chimesEnabled);
                if (d.speak) speakText(d.speak, lang);
                setCaught((c) => {
                  const n = c + 1;
                  if (n >= goal) {
                    setWon(true);
                    setRunning(false);
                    playVictoryFanfare(chimesEnabled);
                    setFeedback('Чудово! Усе потрібне зібрано в кошик!');
                    onDone(3, 15);
                  } else {
                    setFeedback(`Влучно! У кошику ${n} з ${goal}.`);
                  }
                  return n;
                });
              } else {
                playGentleRetryChime(chimesEnabled);
                setFeedback(d.hint ?? 'Ой, це зайве! Оминай неправильні картки.');
              }
            }
          } else {
            moved.push({ ...d, row: nextRow });
          }
        }

        // Spawn new item every tick (max 4 on board)
        if (moved.length < 4 && (tickCount.current % 2 === 1 || moved.length === 0)) {
          const isGood = Math.random() < 0.62;
          const pool = isGood ? cfg.goodItems : cfg.badItems;
          const picked = pool[Math.floor(Math.random() * pool.length)];
          const usedTopCols = moved.filter((m) => m.row === 0).map((m) => m.col);
          const availCols = [0, 1, 2, 3, 4].filter((c) => !usedTopCols.includes(c));
          const col = availCols[Math.floor(Math.random() * availCols.length)] ?? 0;
          moved.push({
            id: nextDropId.current++,
            col,
            row: 0,
            label: picked.label,
            emoji: picked.emoji,
            isGood,
            speak: isGood ? (picked as { speak?: string }).speak ?? picked.label : undefined,
            hint: !isGood ? (picked as { hint?: string }).hint : undefined,
          });
        }
        return moved;
      });
    }, 820);
    return () => clearInterval(timer);
  }, [running, won, cfg, goal, chimesEnabled, lang, onDone]);

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-rose-600">Кошик знань · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-amber-100 px-3 py-1 font-mono text-xs font-bold text-amber-950 tabular-nums">
            У кошику: {caught} / {goal}
          </span>
          <button
            type="button"
            onClick={resetCatcher}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 px-2.5 text-xs font-bold text-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Sky Playfield 5x5 + Basket Row */}
      <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-b from-sky-50 to-emerald-50 p-3 space-y-2">
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: CATCH_ROWS * CATCH_COLS }, (_, idx) => {
            const col = idx % CATCH_COLS;
            const row = Math.floor(idx / CATCH_COLS);
            const drop = drops.find((d) => d.row === row && d.col === col);
            return (
              <button
                key={`${row}-${col}`}
                type="button"
                onClick={() => moveBasket(col)}
                className={`flex min-h-[50px] flex-col items-center justify-center rounded-xl border text-xs font-extrabold transition-all ${
                  drop
                    ? drop.isGood
                      ? 'border-blue-300 bg-white text-[#0057B7] shadow-sm'
                      : 'border-amber-300 bg-amber-50 text-amber-950 shadow-sm'
                    : 'border-sky-100/80 bg-white/40 hover:bg-white/70'
                }`}
              >
                {drop && (
                  <>
                    {drop.emoji && <span className="text-lg leading-none">{drop.emoji}</span>}
                    <span className="leading-tight px-1 truncate max-w-full">{drop.label}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* Basket Row */}
        <div className="grid grid-cols-5 gap-1.5 pt-1 border-t border-emerald-200">
          {[0, 1, 2, 3, 4].map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => moveBasket(col)}
              className={`flex min-h-[52px] items-center justify-center rounded-xl border-2 text-2xl transition-all ${
                basketCol === col
                  ? 'border-amber-500 bg-amber-400 shadow-sm scale-105'
                  : 'border-dashed border-emerald-200 bg-white/60 hover:bg-white'
              }`}
            >
              {basketCol === col ? basketEmoji : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Big Thumb Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            playSoftTap(chimesEnabled);
            moveBasket(basketCol - 1);
          }}
          className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-slate-100 text-sm font-bold text-slate-900 active:bg-[#0057B7] active:text-white"
        >
          <ArrowLeft className="h-5 w-5" />
          Кошик ліворуч
        </button>
        <button
          type="button"
          onClick={() => {
            playSoftTap(chimesEnabled);
            moveBasket(basketCol + 1);
          }}
          className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-slate-100 text-sm font-bold text-slate-900 active:bg-[#0057B7] active:text-white"
        >
          Кошик праворуч
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 3. SAFE PATH / ROAD CROSSING / LABYRINTH ENGINE (Проведи безпечним шляхом!)
// ============================================================================
export interface SafePathTile {
  x: number;
  y: number;
  type: 'start' | 'goal' | 'safe' | 'hazard' | 'bonus';
  label: string;
  hint?: string;
}

export interface SafePathPayload {
  instruction: string;
  heroEmoji: string;
  goalEmoji: string;
  theme: 'road' | 'knowledge';
  cols: number;
  rows: number;
  tiles: SafePathTile[];
}

export function SafePathMazeEngine({ title, chimesEnabled, payload, onDone }: ArcadeEngineProps) {
  const cfg = payload as unknown as SafePathPayload;
  const cols = cfg.cols || 5;
  const rows = cfg.rows || 4;
  const startTile = useMemo(
    () => cfg.tiles.find((t) => t.type === 'start') ?? { x: 0, y: rows - 1 },
    [cfg.tiles, rows]
  );

  const [pos, setPos] = useState({ x: startTile.x, y: startTile.y });
  const [visited, setVisited] = useState<string[]>([`${startTile.x},${startTile.y}`]);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState(
    'Натискай на сусідню безпечну клітинку або стрілки, щоб дійти до мети!'
  );

  const tryMove = useCallback(
    (nx: number, ny: number) => {
      if (won) return;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return;
      const dist = Math.abs(nx - pos.x) + Math.abs(ny - pos.y);
      if (dist !== 1) return;

      const tile = cfg.tiles.find((t) => t.x === nx && t.y === ny);
      if (!tile || tile.type === 'hazard') {
        playGentleRetryChime(chimesEnabled);
        setFeedback(tile?.hint ?? 'Обережно, там небезпека або помилка! Обери іншу клітинку.');
        return;
      }

      playSoftTap(chimesEnabled);
      setPos({ x: nx, y: ny });
      setVisited((v) => (v.includes(`${nx},${ny}`) ? v : [...v, `${nx},${ny}`]));

      if (tile.type === 'goal') {
        playVictoryFanfare(chimesEnabled);
        setWon(true);
        setFeedback('Перемога! Ти успішно та безпечно дійшов до цілі!');
        onDone(3, 15);
      } else {
        playSuccessChime(chimesEnabled);
        setFeedback(tile.hint ?? 'Правильний крок! Продовжуй шлях.');
      }
    },
    [won, cols, rows, pos.x, pos.y, cfg.tiles, chimesEnabled, onDone]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        tryMove(pos.x, pos.y - 1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        tryMove(pos.x, pos.y + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        tryMove(pos.x - 1, pos.y);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        tryMove(pos.x + 1, pos.y);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pos, tryMove]);

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-emerald-700">
            {cfg.theme === 'road' ? 'Безпечна дорога · ' : 'Лабіринт знань · '}
            {title}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            setPos({ x: startTile.x, y: startTile.y });
            setVisited([`${startTile.x},${startTile.y}`]);
            setWon(false);
            setFeedback('Почнемо знову! Шукай правильний шлях.');
          }}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Спочатку
        </button>
      </div>

      {/* Grid Map */}
      <div
        className="mx-auto grid gap-1.5 rounded-2xl border-2 border-slate-300 bg-slate-100 p-2.5"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: rows * cols }, (_, idx) => {
          const x = idx % cols;
          const y = Math.floor(idx / cols);
          const tile = cfg.tiles.find((t) => t.x === x && t.y === y);
          const isPlayer = pos.x === x && pos.y === y;
          const isVisited = visited.includes(`${x},${y}`);
          const isAdjacent = Math.abs(x - pos.x) + Math.abs(y - pos.y) === 1;

          return (
            <button
              key={`${x}-${y}`}
              type="button"
              onClick={() => tryMove(x, y)}
              className={`min-h-[58px] flex flex-col items-center justify-center rounded-xl border-2 p-1 text-center transition-all ${
                isPlayer
                  ? 'border-[#0057B7] bg-amber-300 text-slate-900 shadow-md scale-[1.03]'
                  : tile?.type === 'goal'
                    ? 'border-emerald-600 bg-emerald-100 text-emerald-950'
                    : tile?.type === 'hazard'
                      ? 'border-rose-300 bg-rose-50 text-rose-900'
                      : isVisited
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : isAdjacent
                          ? 'border-blue-300 bg-white text-slate-900 ring-2 ring-blue-200'
                          : 'border-slate-200 bg-white text-slate-800'
              }`}
            >
              <span className="text-lg sm:text-xl leading-none">
                {isPlayer ? cfg.heroEmoji : tile?.type === 'goal' ? cfg.goalEmoji : ''}
              </span>
              <span className="mt-0.5 text-[11px] sm:text-xs font-extrabold leading-tight">
                {tile?.label ?? ''}
              </span>
            </button>
          );
        })}
      </div>

      {/* Touch D-pad */}
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => tryMove(pos.x, pos.y - 1)}
          aria-label="Крок вгору"
          className="flex h-11 w-14 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-slate-800 active:bg-[#0057B7] active:text-white"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => tryMove(pos.x - 1, pos.y)}
            aria-label="Крок ліворуч"
            className="flex h-11 w-14 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-slate-800 active:bg-[#0057B7] active:text-white"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => tryMove(pos.x, pos.y + 1)}
            aria-label="Крок вниз"
            className="flex h-11 w-14 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-slate-800 active:bg-[#0057B7] active:text-white"
          >
            <ArrowDown className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => tryMove(pos.x + 1, pos.y)}
            aria-label="Крок праворуч"
            className="flex h-11 w-14 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-slate-800 active:bg-[#0057B7] active:text-white"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 4. GARDEN PLANTING ENGINE (Посади на грядку / Розстав у правильні місця)
// ============================================================================
export interface GardenPlantPayload {
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  pots: Array<{ id: string; label: string; emoji: string }>;
  seeds: Array<{ id: string; label: string; emoji: string; potId: string; bloomEmoji?: string }>;
}

export function GardenPlantEngine({ title, chimesEnabled, payload, onDone }: ArcadeEngineProps) {
  const cfg = payload as unknown as GardenPlantPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const [selectedSeedId, setSelectedSeedId] = useState<string | null>(
    cfg.seeds[0]?.id ?? null
  );
  const [planted, setPlanted] = useState<Record<string, string[]>>({});
  const [feedback, setFeedback] = useState('Обери картку знизу і натисни потрібний горщик / грядку!');

  const plantedIds = useMemo(() => Object.values(planted).flat(), [planted]);
  const remainingSeeds = cfg.seeds.filter((s) => !plantedIds.includes(s.id));
  const activeSeed =
    cfg.seeds.find((s) => s.id === selectedSeedId && !plantedIds.includes(s.id)) ??
    remainingSeeds[0] ??
    null;

  const won = plantedIds.length === cfg.seeds.length && cfg.seeds.length > 0;

  const handlePlantIntoPot = (potId: string) => {
    if (!activeSeed || won) return;
    if (activeSeed.potId === potId) {
      const nextPlanted = {
        ...planted,
        [potId]: [...(planted[potId] ?? []), activeSeed.id],
      };
      setPlanted(nextPlanted);
      const nextCount = Object.values(nextPlanted).flat().length;
      const nextRem = cfg.seeds.find(
        (s) => s.id !== activeSeed.id && !Object.values(nextPlanted).flat().includes(s.id)
      );
      setSelectedSeedId(nextRem?.id ?? null);

      if (nextCount === cfg.seeds.length) {
        playVictoryFanfare(chimesEnabled);
        setFeedback('Чудово! Усе правильно посаджено і розквітло!');
        onDone(3, 15);
      } else {
        playSuccessChime(chimesEnabled);
        setFeedback(`Точно! «${activeSeed.label}» росте у горщику!`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`Ой, «${activeSeed.label}» сюди не підходить. Обери інший горщик!`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-emerald-700">Чарівна грядка · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <span className="rounded-xl bg-emerald-50 px-3 py-1 font-mono text-xs font-bold text-emerald-800 tabular-nums">
          {plantedIds.length} / {cfg.seeds.length}
        </span>
      </div>

      {/* Garden Pots / Targets */}
      <div
        className={`grid gap-3 ${
          cfg.pots.length === 2
            ? 'grid-cols-2'
            : cfg.pots.length === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : 'grid-cols-2'
        }`}
      >
        {cfg.pots.map((pot) => {
          const itemsInPot = (planted[pot.id] ?? [])
            .map((sid) => cfg.seeds.find((s) => s.id === sid))
            .filter(Boolean);
          return (
            <button
              key={pot.id}
              type="button"
              onClick={() => handlePlantIntoPot(pot.id)}
              className="flex min-h-[126px] flex-col justify-between rounded-2xl border-2 border-emerald-300 bg-emerald-50/70 p-4 text-left transition-all hover:border-emerald-600 hover:bg-emerald-50"
            >
              <div className="flex items-center gap-2">
                <span className="text-2xl">{pot.emoji}</span>
                <span className="font-display text-sm sm:text-base font-bold text-emerald-950">
                  {pot.label}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {itemsInPot.length === 0 ? (
                  <span className="text-xs font-semibold text-emerald-700/70">
                    Натисни, щоб посадити сюди
                  </span>
                ) : (
                  itemsInPot.map((seed) => (
                    <span
                      key={seed!.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2 py-1 text-xs font-bold text-emerald-900"
                    >
                      <span>{seed!.bloomEmoji ?? '🌸'}</span>
                      <span>{seed!.label}</span>
                    </span>
                  ))
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Seeds / Cards Tray */}
      {!won && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-2.5">
          <div className="text-xs font-bold text-amber-950">
            Насінинки для посадки (натисни, щоб обрати):
          </div>
          <div className="flex flex-wrap gap-2">
            {remainingSeeds.map((seed) => {
              const isSelected = activeSeed?.id === seed.id;
              return (
                <button
                  key={seed.id}
                  type="button"
                  onClick={() => {
                    playSoftTap(chimesEnabled);
                    setSelectedSeedId(seed.id);
                    speakText(seed.label, lang);
                  }}
                  className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-sm font-bold transition-all ${
                    isSelected
                      ? 'border-[#0057B7] bg-[#0057B7] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-blue-300'
                  }`}
                >
                  <span className="text-lg">{seed.emoji}</span>
                  <span>{seed.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 5. MULTI-SORTER ENGINE (Розклади в кошики по знаннях!)
// ============================================================================
export interface MultiSorterPayload {
  title: string;
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  buckets: Array<{ id: string; label: string; emoji: string; accent: 'blue' | 'amber' | 'emerald' }>;
  items: Array<{ id: string; label: string; emoji: string; bucketId: string; hint: string }>;
}

const ACCENT_MAP = {
  blue: 'border-blue-300 bg-blue-50/80 text-[#0057B7] hover:border-[#0057B7]',
  amber: 'border-amber-300 bg-amber-50/80 text-amber-950 hover:border-amber-600',
  emerald: 'border-emerald-300 bg-emerald-50/80 text-emerald-950 hover:border-emerald-600',
} as const;

export function MultiSorterEngine({ chimesEnabled, payload, onDone }: ArcadeEngineProps) {
  const cfg = payload as unknown as MultiSorterPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const [sortedMap, setSortedMap] = useState<Record<string, string[]>>({});
  const [activeId, setActiveId] = useState<string | null>(cfg.items[0]?.id ?? null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const placedIds = useMemo(() => Object.values(sortedMap).flat(), [sortedMap]);
  const remaining = cfg.items.filter((i) => !placedIds.includes(i.id));
  const current =
    cfg.items.find((i) => i.id === activeId && !placedIds.includes(i.id)) ?? remaining[0] ?? null;
  const won = placedIds.length === cfg.items.length && cfg.items.length > 0;

  const placeInBucket = (bucketId: string) => {
    if (!current || won) return;
    if (current.bucketId === bucketId) {
      const nextMap = {
        ...sortedMap,
        [bucketId]: [...(sortedMap[bucketId] ?? []), current.id],
      };
      setSortedMap(nextMap);
      const totalPlaced = Object.values(nextMap).flat().length;
      const nextCard = cfg.items.find(
        (i) => i.id !== current.id && !Object.values(nextMap).flat().includes(i.id)
      );
      setActiveId(nextCard?.id ?? null);
      if (totalPlaced === cfg.items.length) {
        playVictoryFanfare(chimesEnabled);
        setFeedback('Усе розкладено по кошиках правильно!');
        onDone(3, 15);
      } else {
        playSuccessChime(chimesEnabled);
        setFeedback(`Точно! ${current.hint}`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`Підказка: ${current.hint}`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-[#0057B7]">{cfg.title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <span className="rounded-xl bg-blue-50 px-3 py-1 font-mono text-xs font-bold text-[#0057B7] tabular-nums">
          {placedIds.length} / {cfg.items.length}
        </span>
      </div>

      {current && !won && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center space-y-2">
          <div className="text-5xl">{current.emoji}</div>
          <div className="flex items-center justify-center gap-2">
            <span className="font-display text-2xl font-bold text-slate-900">{current.label}</span>
            <button
              type="button"
              onClick={() => speakText(current.label, lang)}
              aria-label="Озвучити слово"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0057B7]"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
          {remaining.length > 1 && (
            <div className="flex flex-wrap justify-center gap-1.5 pt-2">
              {remaining.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setActiveId(it.id)}
                  className={`rounded-lg border px-2 py-1 text-xs font-bold ${
                    it.id === current.id
                      ? 'border-[#0057B7] bg-[#0057B7] text-white'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {it.emoji} {it.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Baskets */}
      <div
        className={`grid gap-3 ${
          cfg.buckets.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {cfg.buckets.map((b) => {
          const placed = (sortedMap[b.id] ?? [])
            .map((id) => cfg.items.find((x) => x.id === id))
            .filter(Boolean);
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => placeInBucket(b.id)}
              className={`flex min-h-[112px] flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all ${ACCENT_MAP[b.accent]}`}
            >
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <span className="text-2xl">{b.emoji}</span>
                <span>{b.label}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1">
                {placed.length === 0 ? (
                  <span className="text-xs opacity-70">Натисни, щоб покласти у кошик</span>
                ) : (
                  placed.map((p) => (
                    <span
                      key={p!.id}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 text-xs font-bold text-slate-800 shadow-xs"
                    >
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      {p!.label}
                    </span>
                  ))
                )}
              </div>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
          <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}
    </div>
  );
}
