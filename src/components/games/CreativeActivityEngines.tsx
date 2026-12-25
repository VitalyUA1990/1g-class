import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eraser,
  Palette,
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
import { EngineActionProps } from './ArcadeActionEngines';

// ============================================================================
// 1. ЗНАЙДИ ВІДМІННОСТІ (SpotDifferenceEngine)
// ============================================================================
interface DiffHotspot {
  id: string;
  label: string;
  x: number; // 0..320 SVG coords
  y: number; // 0..200 SVG coords
  kind: 'color' | 'missing' | 'size' | 'shape';
  leftEmoji: string;
  rightEmoji: string;
}

interface SpotDiffPayload {
  instruction?: string;
  sceneBg?: 'meadow' | 'sea' | 'space' | 'school' | 'winter';
  baseDecor?: Array<{ x: number; y: number; emoji: string; size?: number }>;
  differences?: DiffHotspot[];
}

const DEFAULT_DIFFS: DiffHotspot[] = [
  { id: 'd1', label: 'Сонце / Місяць', x: 52, y: 42, kind: 'shape', leftEmoji: '☀️', rightEmoji: '🌤️' },
  { id: 'd2', label: 'Квіточка', x: 145, y: 152, kind: 'color', leftEmoji: '🌷', rightEmoji: '🌻' },
  { id: 'd3', label: 'Метелик', x: 225, y: 66, kind: 'missing', leftEmoji: '🦋', rightEmoji: '✨' },
  { id: 'd4', label: 'Совеня / Лисичка', x: 268, y: 146, kind: 'shape', leftEmoji: '🦉', rightEmoji: '🦊' },
];

export function SpotDifferenceEngine({
  title,
  chimesEnabled,
  payload,
  onDone,
}: EngineActionProps) {
  const cfg = payload as unknown as SpotDiffPayload;
  const diffs = cfg.differences?.length ? cfg.differences : DEFAULT_DIFFS;
  const sceneBg = cfg.sceneBg ?? 'meadow';
  const baseDecor = cfg.baseDecor ?? [
    { x: 165, y: 46, emoji: '☁️', size: 28 },
    { x: 86, y: 142, emoji: '🌳', size: 36 },
    { x: 205, y: 158, emoji: '🍄', size: 22 },
  ];

  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [hintText, setHintText] = useState<string>('Торкнися відмінності на будь-якому з двох малюнків!');
  const [won, setWon] = useState(false);

  const bgGradient =
    sceneBg === 'sea'
      ? 'from-cyan-100 via-sky-100 to-blue-200'
      : sceneBg === 'space'
        ? 'from-indigo-950 via-slate-900 to-purple-950 text-white'
        : sceneBg === 'winter'
          ? 'from-sky-100 via-blue-50 to-slate-100'
          : sceneBg === 'school'
            ? 'from-amber-50 via-yellow-50 to-sky-100'
            : 'from-sky-100 via-emerald-50 to-lime-100';

  const handleTapDiff = (item: DiffHotspot) => {
    if (won) return;
    if (foundIds.includes(item.id)) {
      playSoftTap(chimesEnabled);
      return;
    }
    const next = [...foundIds, item.id];
    setFoundIds(next);
    setHintText(`Чудово, Ніко! Знайдено: ${item.label}`);
    if (next.length >= diffs.length) {
      setWon(true);
      playVictoryFanfare(chimesEnabled);
      speakText('Молодець, Ніко! Ти знайшла всі відмінності!', 'uk-UA');
      onDone(3, 18);
    } else {
      playSuccessChime(chimesEnabled);
    }
  };

  const renderScene = (side: 'left' | 'right') => (
    <div className="space-y-1.5">
      <div className="text-center text-xs font-extrabold uppercase tracking-wider text-slate-500">
        {side === 'left' ? 'Малюнок 1' : 'Малюнок 2'}
      </div>
      <div
        className={`relative aspect-[16/10] w-full overflow-hidden rounded-2xl border-2 border-slate-200 bg-gradient-to-b ${bgGradient} select-none shadow-inner`}
      >
        {/* Ground stripe for non-space */}
        {sceneBg !== 'space' && (
          <div
            className={`absolute inset-x-0 bottom-0 h-1/3 ${
              sceneBg === 'sea'
                ? 'bg-sky-300/40'
                : sceneBg === 'winter'
                  ? 'bg-white/75'
                  : 'bg-emerald-300/45'
            }`}
          />
        )}

        {/* Base unchanged decorations */}
        {baseDecor.map((dec, idx) => (
          <div
            key={idx}
            style={{
              left: `${(dec.x / 320) * 100}%`,
              top: `${(dec.y / 200) * 100}%`,
              fontSize: `${dec.size ?? 26}px`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            aria-hidden="true"
          >
            {dec.emoji}
          </div>
        ))}

        {/* Interactive Differences */}
        {diffs.map((item) => {
          const found = foundIds.includes(item.id);
          const symbol = side === 'left' ? item.leftEmoji : item.rightEmoji;
          return (
            <button
              key={`${side}-${item.id}`}
              type="button"
              onClick={() => handleTapDiff(item)}
              aria-label={`Елемент: ${item.label}`}
              style={{
                left: `${(item.x / 320) * 100}%`,
                top: `${(item.y / 200) * 100}%`,
              }}
              className={`absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-2xl sm:text-3xl transition-transform active:scale-90 ${
                found
                  ? 'ring-4 ring-emerald-500 bg-white/80 shadow-md scale-105'
                  : 'hover:scale-110'
              }`}
            >
              <span>{symbol}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">
            👀 {cfg.instruction || title}
          </div>
          <p className="text-xs font-semibold text-slate-600">{hintText}</p>
        </div>
        <span className="rounded-xl bg-blue-50 px-3 py-1.5 font-mono text-xs font-extrabold text-[#0057B7] tabular-nums">
          Знайдено: {foundIds.length} / {diffs.length}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {renderScene('left')}
        {renderScene('right')}
      </div>

      {/* Checklist pills of found items */}
      <div className="flex flex-wrap gap-2">
        {diffs.map((d) => {
          const isFound = foundIds.includes(d.id);
          return (
            <span
              key={d.id}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold ${
                isFound
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-slate-50 text-slate-400'
              }`}
            >
              {isFound ? '✅' : '❓'} {isFound ? d.label : 'Секрет'}
            </span>
          );
        })}
      </div>

      {won && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          Усі відмінності знайдено! Ніко, у тебе орлиний зір! (+3 зірочки)
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. ОБВЕДИ ПАЛЬЧИКОМ (LetterTraceEngine)
// ============================================================================
interface LetterTracePayload {
  instruction?: string;
  targetChar?: string;
  hintWord?: string;
  emoji?: string;
  lang?: 'uk-UA' | 'en-US';
  strokesHint?: string;
}

const INK_COLORS = [
  { id: 'blue', label: 'Синій', hex: '#0057B7' },
  { id: 'amber', label: 'Жовтий', hex: '#D97706' },
  { id: 'rose', label: 'Рожевий', hex: '#E11D48' },
  { id: 'emerald', label: 'Зелений', hex: '#059669' },
  { id: 'violet', label: 'Фіолетовий', hex: '#7C3AED' },
];

export function LetterTraceEngine({
  title,
  chimesEnabled,
  payload,
  onDone,
}: EngineActionProps) {
  const cfg = payload as unknown as LetterTracePayload;
  const targetChar = cfg.targetChar || 'А';
  const hintWord = cfg.hintWord || 'Абрикос';
  const emoji = cfg.emoji || '✍️';
  const lang = cfg.lang ?? 'uk-UA';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const drawnCountRef = useRef(0);

  const [inkHex, setInkHex] = useState(INK_COLORS[0].hex);
  const [strokePoints, setStrokePoints] = useState(0);
  const [won, setWon] = useState(false);

  const drawTemplate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Notebook lines
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    [h * 0.25, h * 0.5, h * 0.75].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(w - 16, y);
      ctx.stroke();
    });

    // Dashed guide character
    ctx.save();
    ctx.font = `800 ${targetChar.length > 2 ? 120 : 175}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#EEF2FF';
    ctx.fillText(targetChar, w / 2, h / 2 + 6);
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#94A3B8';
    ctx.strokeText(targetChar, w / 2, h / 2 + 6);
    ctx.restore();
  }, [targetChar]);

  useEffect(() => {
    drawTemplate();
    drawnCountRef.current = 0;
    setStrokePoints(0);
    setWon(false);
  }, [drawTemplate]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (won) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPtRef.current = pt;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || won) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !lastPtRef.current) return;
    const pt = getPoint(e);

    ctx.save();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPtRef.current = pt;
    drawnCountRef.current += 1;
    if (drawnCountRef.current % 4 === 0) {
      setStrokePoints(drawnCountRef.current);
    }
  };

  const onPointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
    setStrokePoints(drawnCountRef.current);
  };

  const handleClear = () => {
    playSoftTap(chimesEnabled);
    drawnCountRef.current = 0;
    setStrokePoints(0);
    setWon(false);
    drawTemplate();
  };

  const handleFinish = () => {
    if (strokePoints < 18) {
      playGentleRetryChime(chimesEnabled);
      speakText(`Ніко, будь ласка, обведи ${targetChar} по пунктиру ще трохи старанніше!`, 'uk-UA');
      return;
    }
    setWon(true);
    playVictoryFanfare(chimesEnabled);
    speakText(`Чудово написано, Ніко! ${hintWord}`, lang);
    onDone(3, 15);
  };

  const readinessPct = Math.min(100, Math.round((strokePoints / 28) * 100));

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">
            ✍️ {cfg.instruction || title}
          </div>
          <p className="text-xs font-semibold text-slate-600">
            {cfg.strokesHint || `Обведи пальчиком або мишкою: «${targetChar}» — ${hintWord}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => speakText(`${targetChar}. ${hintWord}`, lang)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-50 px-3 text-xs font-bold text-[#0057B7]"
        >
          <Volume2 className="h-4 w-4" /> Послухати
        </button>
      </div>

      {/* Ink color palette */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Колір:</span>
          {INK_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-label={c.label}
              onClick={() => {
                playSoftTap(chimesEnabled);
                setInkHex(c.hex);
              }}
              style={{ backgroundColor: c.hex }}
              className={`h-8 w-8 rounded-full border-2 transition-transform ${
                inkHex === c.hex ? 'border-slate-900 scale-110 shadow' : 'border-white shadow-sm'
              }`}
            />
          ))}
        </div>
        <span className="text-2xl">{emoji}</span>
      </div>

      {/* Canvas board */}
      <div className="relative overflow-hidden rounded-3xl border-2 border-blue-200 bg-white shadow-inner">
        <canvas
          ref={canvasRef}
          width={520}
          height={280}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="block h-[220px] sm:h-[260px] w-full touch-none cursor-crosshair"
        />
      </div>

      {/* Readiness progress & controls */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span>Прогрес обведення</span>
          <span className="tabular-nums">{readinessPct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#0057B7] transition-all"
            style={{ width: `${readinessPct}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          <Eraser className="h-4 w-4" /> Очистити
        </button>

        {!won ? (
          <button
            type="button"
            onClick={handleFinish}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-6 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" /> Перевірити написання
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-900">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Акуратно та красиво, Ніко! (+3 зірочки)
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 3. ПЕРЕТЯГНИ ПРЕДМЕТИ В КОШИК (MathDragObjectsEngine)
// ============================================================================
interface DragMathRound {
  prompt: string;
  itemEmoji: string;
  leftLabel: string;
  rightLabel: string;
  startLeft: number;
  startRight: number;
  targetLeft: number;
  targetRight: number;
  hint?: string;
}

interface MathDragPayload {
  instruction?: string;
  rounds?: DragMathRound[];
}

const DEFAULT_MATH_DRAG_ROUNDS: DragMathRound[] = [
  {
    prompt: 'Зрівняй яблучка! Зроби, щоб у двох кошиках стало порівну (по 4).',
    itemEmoji: '🍎',
    leftLabel: 'Лівий кошик',
    rightLabel: 'Правий кошик',
    startLeft: 6,
    startRight: 2,
    targetLeft: 4,
    targetRight: 4,
    hint: 'Перетягни або натисни на 2 яблучка з лівого кошика в правий!',
  },
];

export function MathDragObjectsEngine({
  title,
  chimesEnabled,
  payload,
  onDone,
}: EngineActionProps) {
  const cfg = payload as unknown as MathDragPayload;
  const rounds = cfg.rounds?.length ? cfg.rounds : DEFAULT_MATH_DRAG_ROUNDS;

  const [roundIdx, setRoundIdx] = useState(0);
  const current = rounds[Math.min(roundIdx, rounds.length - 1)];

  const [leftCount, setLeftCount] = useState(current.startLeft);
  const [rightCount, setRightCount] = useState(current.startRight);
  const [dragOrigin, setDragOrigin] = useState<'left' | 'right' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  useEffect(() => {
    setLeftCount(current.startLeft);
    setRightCount(current.startRight);
    setFeedback(null);
  }, [roundIdx, current.startLeft, current.startRight]);

  const moveOne = (from: 'left' | 'right') => {
    if (won) return;
    if (from === 'left' && leftCount > 0) {
      playSoftTap(chimesEnabled);
      setLeftCount((c) => c - 1);
      setRightCount((c) => c + 1);
      setFeedback(null);
    } else if (from === 'right' && rightCount > 0) {
      playSoftTap(chimesEnabled);
      setRightCount((c) => c - 1);
      setLeftCount((c) => c + 1);
      setFeedback(null);
    }
  };

  const handleCheck = () => {
    if (leftCount === current.targetLeft && rightCount === current.targetRight) {
      playSuccessChime(chimesEnabled);
      if (roundIdx + 1 >= rounds.length) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        speakText('Молодець, Ніко! Ти ідеально розклала всі предмети!', 'uk-UA');
        onDone(3, 18);
      } else {
        setFeedback('Точно! Переходимо до наступного завдання!');
        window.setTimeout(() => {
          setRoundIdx((r) => r + 1);
        }, 650);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(
        current.hint ||
          `Зараз ${leftCount} і ${rightCount}. Потрібно: ${current.targetLeft} і ${current.targetRight}!`
      );
    }
  };

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-display text-lg font-bold text-slate-900">
          {current.itemEmoji} {cfg.instruction || title}
        </div>
        <span className="rounded-xl bg-amber-50 px-3 py-1 font-mono text-xs font-extrabold text-amber-800 tabular-nums">
          Завдання {Math.min(roundIdx + 1, rounds.length)} / {rounds.length}
        </span>
      </div>

      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-sm font-bold text-slate-800">
        {current.prompt}
      </div>

      {/* Two interactive drag-or-tap zones */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Left Zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragOrigin === 'right') moveOne('right');
            setDragOrigin(null);
          }}
          className={`flex min-h-[190px] flex-col justify-between rounded-3xl border-2 p-4 transition-colors ${
            leftCount === current.targetLeft
              ? 'border-emerald-300 bg-emerald-50/50'
              : 'border-slate-200 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-700">{current.leftLabel}</span>
            <span className="rounded-lg bg-white px-2.5 py-0.5 font-mono text-sm font-extrabold text-[#0057B7] tabular-nums shadow-sm">
              {leftCount} (треба {current.targetLeft})
            </span>
          </div>

          <div className="my-3 flex flex-wrap justify-center gap-2">
            {Array.from({ length: leftCount }, (_, idx) => (
              <button
                key={`l-${idx}`}
                type="button"
                draggable={!won}
                onDragStart={() => setDragOrigin('left')}
                onClick={() => moveOne('left')}
                title="Натисни або перетягни праворуч"
                className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-white text-2xl shadow-sm transition-transform hover:scale-110 active:scale-95 cursor-grab"
              >
                {current.itemEmoji}
              </button>
            ))}
            {leftCount === 0 && (
              <span className="text-xs font-semibold text-slate-400">Порожньо</span>
            )}
          </div>

          <button
            type="button"
            disabled={leftCount === 0 || won}
            onClick={() => moveOne('left')}
            className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-blue-50 disabled:opacity-40"
          >
            Перекласти праворуч →
          </button>
        </div>

        {/* Right Zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragOrigin === 'left') moveOne('left');
            setDragOrigin(null);
          }}
          className={`flex min-h-[190px] flex-col justify-between rounded-3xl border-2 p-4 transition-colors ${
            rightCount === current.targetRight
              ? 'border-emerald-300 bg-emerald-50/50'
              : 'border-slate-200 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-700">{current.rightLabel}</span>
            <span className="rounded-lg bg-white px-2.5 py-0.5 font-mono text-sm font-extrabold text-[#0057B7] tabular-nums shadow-sm">
              {rightCount} (треба {current.targetRight})
            </span>
          </div>

          <div className="my-3 flex flex-wrap justify-center gap-2">
            {Array.from({ length: rightCount }, (_, idx) => (
              <button
                key={`r-${idx}`}
                type="button"
                draggable={!won}
                onDragStart={() => setDragOrigin('right')}
                onClick={() => moveOne('right')}
                title="Натисни або перетягни ліворуч"
                className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-white text-2xl shadow-sm transition-transform hover:scale-110 active:scale-95 cursor-grab"
              >
                {current.itemEmoji}
              </button>
            ))}
            {rightCount === 0 && (
              <span className="text-xs font-semibold text-slate-400">Порожньо</span>
            )}
          </div>

          <button
            type="button"
            disabled={rightCount === 0 || won}
            onClick={() => moveOne('right')}
            className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-blue-50 disabled:opacity-40"
          >
            ← Перекласти ліворуч
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-amber-50 p-3 text-center text-xs font-bold text-amber-900">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setLeftCount(current.startLeft);
            setRightCount(current.startRight);
            setFeedback(null);
          }}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700"
        >
          <RotateCcw className="h-4 w-4" /> Спочатку
        </button>

        {!won ? (
          <button
            type="button"
            onClick={handleCheck}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0057B7] px-6 text-xs font-bold text-white hover:bg-blue-800"
          >
            <CheckCircle2 className="h-4 w-4" /> Перевірити кошики
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-900">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Всі кошики складено правильно, Ніко! (+3 зірочки)
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 4. КАЗКОВИЙ ВИБІР / СЮЖЕТНИЙ КВЕСТ (StoryChoiceEngine)
// ============================================================================
interface StoryStep {
  sceneEmoji: string;
  text: string;
  options: Array<{
    label: string;
    isCorrect: boolean;
    reply: string;
  }>;
}

interface StoryChoicePayload {
  instruction?: string;
  lang?: 'uk-UA' | 'en-US';
  steps?: StoryStep[];
}

const DEFAULT_STORY_STEPS: StoryStep[] = [
  {
    sceneEmoji: '🦊',
    text: 'Ніка йде казковою стежкою й бачить маленьке зайченя, яке загубило кошик морквинок. Що зробить Ніка?',
    options: [
      { label: 'Допоможе зайчику знайти кошик і пригостить посмішкою', isCorrect: true, reply: 'Зайчик зрадів і подарував чарівний листочок!' },
      { label: 'Пройде повз і не зверне уваги', isCorrect: false, reply: 'Друзям у лісі завжди потрібна допомога! Спробуй інший варіант.' },
    ],
  },
];

export function StoryChoiceEngine({
  title,
  chimesEnabled,
  payload,
  onDone,
}: EngineActionProps) {
  const cfg = payload as unknown as StoryChoicePayload;
  const steps = cfg.steps?.length ? cfg.steps : DEFAULT_STORY_STEPS;
  const lang = cfg.lang ?? 'uk-UA';

  const [stepIdx, setStepIdx] = useState(0);
  const [replyMsg, setReplyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [won, setWon] = useState(false);

  const cur = steps[Math.min(stepIdx, steps.length - 1)];

  const pickOption = (opt: StoryStep['options'][number]) => {
    if (won) return;
    setReplyMsg({ ok: opt.isCorrect, text: opt.reply });
    if (opt.isCorrect) {
      playSuccessChime(chimesEnabled);
      if (stepIdx + 1 >= steps.length) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        speakText('Ура, Ніко! Ти пройшла казкову пригоду!', 'uk-UA');
        onDone(3, 18);
      } else {
        window.setTimeout(() => {
          setStepIdx((s) => s + 1);
          setReplyMsg(null);
        }, 900);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div className="font-display text-lg font-bold text-slate-900">
          🧚 {cfg.instruction || title}
        </div>
        <span className="rounded-xl bg-purple-50 px-3 py-1 font-mono text-xs font-extrabold text-purple-800 tabular-nums">
          Крок {Math.min(stepIdx + 1, steps.length)} / {steps.length}
        </span>
      </div>

      <div className="rounded-3xl border-2 border-purple-100 bg-gradient-to-br from-purple-50/70 via-white to-amber-50/70 p-5 space-y-3 text-center">
        <div className="text-5xl">{cur.sceneEmoji}</div>
        <p className="text-base font-bold leading-relaxed text-slate-800">{cur.text}</p>
        <button
          type="button"
          onClick={() => speakText(cur.text, lang)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#0057B7] border border-blue-200"
        >
          <Volume2 className="h-4 w-4" /> Прочитати вголос
        </button>
      </div>

      <div className="space-y-2.5">
        {cur.options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            disabled={won}
            onClick={() => pickOption(opt)}
            className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3.5 text-left text-sm font-bold text-slate-800 transition-all hover:border-[#0057B7] hover:bg-blue-50/60 active:scale-[0.99]"
          >
            {idx + 1}. {opt.label}
          </button>
        ))}
      </div>

      {replyMsg && (
        <div
          className={`rounded-2xl p-3.5 text-sm font-bold ${
            replyMsg.ok ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'
          }`}
        >
          {replyMsg.ok ? '✅ ' : '💡 '}
          {replyMsg.text}
        </div>
      )}

      {won && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          Щасливий фінал казки! Молодець, Ніко! (+3 зірочки)
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. РОЗМАЛЬОВКА ЗА ЗАВДАННЯМ / ТВОРЧА (ColoringArtEngine)
// ============================================================================
type ColoringTemplate = 'flower' | 'house' | 'butterfly' | 'rocket' | 'fish';

interface ColoringRule {
  regionId: string;
  label: string;
  requiredColorId?: string;
}

interface ColoringPayload {
  instruction?: string;
  template?: ColoringTemplate;
  rules?: ColoringRule[];
}

const PALETTE = [
  { id: 'red', name: 'Червоний', hex: '#EF4444' },
  { id: 'orange', name: 'Помаранчевий', hex: '#F97316' },
  { id: 'yellow', name: 'Жовтий', hex: '#FACC15' },
  { id: 'green', name: 'Зелений', hex: '#22C55E' },
  { id: 'sky', name: 'Блакитний', hex: '#38BDF8' },
  { id: 'blue', name: 'Синій', hex: '#2563EB' },
  { id: 'purple', name: 'Фіолетовий', hex: '#A855F7' },
  { id: 'pink', name: 'Рожевий', hex: '#EC4899' },
];

const TEMPLATE_REGIONS: Record<ColoringTemplate, Array<{ id: string; label: string }>> = {
  flower: [
    { id: 'r1', label: 'Серединка' },
    { id: 'r2', label: 'Верхні пелюстки' },
    { id: 'r3', label: 'Нижні пелюстки' },
    { id: 'r4', label: 'Стебло' },
    { id: 'r5', label: 'Листочки' },
  ],
  house: [
    { id: 'r1', label: 'Дах' },
    { id: 'r2', label: 'Стіни' },
    { id: 'r3', label: 'Двері' },
    { id: 'r4', label: 'Вікно' },
    { id: 'r5', label: 'Димохід' },
  ],
  butterfly: [
    { id: 'r1', label: 'Тільце' },
    { id: 'r2', label: 'Верхні крила' },
    { id: 'r3', label: 'Нижні крила' },
    { id: 'r4', label: 'Візерунок на крилах' },
  ],
  rocket: [
    { id: 'r1', label: 'Носик ракети' },
    { id: 'r2', label: 'Корпус' },
    { id: 'r3', label: 'Ілюмінатор' },
    { id: 'r4', label: 'Крила' },
    { id: 'r5', label: 'Полум’я' },
  ],
  fish: [
    { id: 'r1', label: 'Тулуб рибки' },
    { id: 'r2', label: 'Хвостик' },
    { id: 'r3', label: 'Плавник' },
    { id: 'r4', label: 'Смужка' },
  ],
};

export function ColoringArtEngine({
  title,
  chimesEnabled,
  payload,
  onDone,
}: EngineActionProps) {
  const cfg = payload as unknown as ColoringPayload;
  const template: ColoringTemplate = cfg.template ?? 'flower';
  const regions = TEMPLATE_REGIONS[template];

  const [selectedColor, setSelectedColor] = useState(PALETTE[2]);
  const [fills, setFills] = useState<Record<string, { colorId: string; hex: string }>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  const colorHex = (id: string) => fills[id]?.hex ?? '#F8FAFC';

  const paintRegion = (regionId: string, label: string) => {
    if (won) return;
    const rule = cfg.rules?.find((r) => r.regionId === regionId);
    if (rule?.requiredColorId && rule.requiredColorId !== selectedColor.id) {
      playGentleRetryChime(chimesEnabled);
      const reqName = PALETTE.find((p) => p.id === rule.requiredColorId)?.name ?? rule.requiredColorId;
      setErrorMsg(`Підказка для Ніки: «${label}» розфарбуй кольором «${reqName}»!`);
      return;
    }

    playSoftTap(chimesEnabled);
    setErrorMsg(null);
    const next = { ...fills, [regionId]: { colorId: selectedColor.id, hex: selectedColor.hex } };
    setFills(next);

    if (Object.keys(next).length >= regions.length) {
      setWon(true);
      playVictoryFanfare(chimesEnabled);
      speakText('Чудовий малюнок, Ніко! Ти справжня художниця!', 'uk-UA');
      onDone(3, 18);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">
            🎨 {cfg.instruction || title}
          </div>
          <p className="text-xs font-semibold text-slate-600">
            Обери колір з палітри та торкайся частин малюнка, щоб розфарбувати!
          </p>
        </div>
        <span className="rounded-xl bg-pink-50 px-3 py-1 font-mono text-xs font-extrabold text-pink-700 tabular-nums">
          {Object.keys(fills).length} / {regions.length}
        </span>
      </div>

      {cfg.rules && cfg.rules.length > 0 && (
        <div className="flex flex-wrap gap-2 rounded-2xl bg-amber-50/70 p-3 text-xs font-bold text-amber-900">
          {cfg.rules.map((r) => {
            const p = PALETTE.find((x) => x.id === r.requiredColorId);
            return (
              <span key={r.regionId} className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 border border-amber-200">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p?.hex ?? '#ccc' }} />
                {r.label}: {p?.name}
              </span>
            );
          })}
        </div>
      )}

      {/* Color Palette */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
        <Palette className="h-4 w-4 text-slate-500 mr-1" />
        {PALETTE.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              playSoftTap(chimesEnabled);
              setSelectedColor(c);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-transform ${
              selectedColor.id === c.id
                ? 'border-slate-900 bg-white shadow-sm scale-105'
                : 'border-slate-200 bg-white/70 hover:bg-white'
            }`}
          >
            <span className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: c.hex }} />
            <span className="hidden sm:inline">{c.name}</span>
          </button>
        ))}
      </div>

      {/* Interactive SVG Template */}
      <div className="flex justify-center rounded-3xl border-2 border-slate-100 bg-sky-50/30 p-4">
        <svg viewBox="0 0 260 220" className="h-56 w-64 sm:h-64 sm:w-72 cursor-pointer select-none">
          {template === 'flower' && (
            <g stroke="#1E293B" strokeWidth="3">
              <rect
                x="123"
                y="112"
                width="14"
                height="86"
                rx="6"
                fill={colorHex('r4')}
                onClick={() => paintRegion('r4', 'Стебло')}
              />
              <path
                d="M123,155 Q80,135 86,165 Q105,175 123,165 Z M137,150 Q180,130 174,160 Q155,170 137,160 Z"
                fill={colorHex('r5')}
                onClick={() => paintRegion('r5', 'Листочки')}
              />
              <g fill={colorHex('r2')} onClick={() => paintRegion('r2', 'Верхні пелюстки')}>
                <circle cx="130" cy="44" r="24" />
                <circle cx="88" cy="70" r="24" />
                <circle cx="172" cy="70" r="24" />
              </g>
              <g fill={colorHex('r3')} onClick={() => paintRegion('r3', 'Нижні пелюстки')}>
                <circle cx="100" cy="108" r="24" />
                <circle cx="160" cy="108" r="24" />
              </g>
              <circle
                cx="130"
                cy="82"
                r="24"
                fill={colorHex('r1')}
                onClick={() => paintRegion('r1', 'Серединка')}
              />
            </g>
          )}

          {template === 'house' && (
            <g stroke="#1E293B" strokeWidth="3">
              <rect
                x="170"
                y="34"
                width="24"
                height="42"
                rx="3"
                fill={colorHex('r5')}
                onClick={() => paintRegion('r5', 'Димохід')}
              />
              <rect
                x="62"
                y="95"
                width="136"
                height="100"
                rx="6"
                fill={colorHex('r2')}
                onClick={() => paintRegion('r2', 'Стіни')}
              />
              <polygon
                points="46,98 130,28 214,98"
                fill={colorHex('r1')}
                onClick={() => paintRegion('r1', 'Дах')}
              />
              <rect
                x="84"
                y="130"
                width="38"
                height="65"
                rx="4"
                fill={colorHex('r3')}
                onClick={() => paintRegion('r3', 'Двері')}
              />
              <rect
                x="140"
                y="124"
                width="40"
                height="40"
                rx="6"
                fill={colorHex('r4')}
                onClick={() => paintRegion('r4', 'Вікно')}
              />
            </g>
          )}

          {template === 'butterfly' && (
            <g stroke="#1E293B" strokeWidth="3">
              <g fill={colorHex('r2')} onClick={() => paintRegion('r2', 'Верхні крила')}>
                <ellipse cx="78" cy="78" rx="48" ry="38" />
                <ellipse cx="182" cy="78" rx="48" ry="38" />
              </g>
              <g fill={colorHex('r3')} onClick={() => paintRegion('r3', 'Нижні крила')}>
                <ellipse cx="86" cy="144" rx="36" ry="34" />
                <ellipse cx="174" cy="144" rx="36" ry="34" />
              </g>
              <g fill={colorHex('r4')} onClick={() => paintRegion('r4', 'Візерунок на крилах')}>
                <circle cx="72" cy="76" r="14" />
                <circle cx="188" cy="76" r="14" />
              </g>
              <rect
                x="120"
                y="56"
                width="20"
                height="112"
                rx="10"
                fill={colorHex('r1')}
                onClick={() => paintRegion('r1', 'Тільце')}
              />
            </g>
          )}

          {template === 'rocket' && (
            <g stroke="#1E293B" strokeWidth="3">
              <polygon
                points="102,164 130,208 158,164"
                fill={colorHex('r5')}
                onClick={() => paintRegion('r5', 'Полум’я')}
              />
              <g fill={colorHex('r4')} onClick={() => paintRegion('r4', 'Крила')}>
                <polygon points="94,120 60,164 94,164" />
                <polygon points="166,120 200,164 166,164" />
              </g>
              <rect
                x="94"
                y="70"
                width="72"
                height="96"
                rx="12"
                fill={colorHex('r2')}
                onClick={() => paintRegion('r2', 'Корпус')}
              />
              <polygon
                points="94,72 130,20 166,72"
                fill={colorHex('r1')}
                onClick={() => paintRegion('r1', 'Носик ракети')}
              />
              <circle
                cx="130"
                cy="112"
                r="20"
                fill={colorHex('r3')}
                onClick={() => paintRegion('r3', 'Ілюмінатор')}
              />
            </g>
          )}

          {template === 'fish' && (
            <g stroke="#1E293B" strokeWidth="3">
              <polygon
                points="186,110 236,70 236,150"
                fill={colorHex('r2')}
                onClick={() => paintRegion('r2', 'Хвостик')}
              />
              <polygon
                points="100,68 134,36 146,72"
                fill={colorHex('r3')}
                onClick={() => paintRegion('r3', 'Плавник')}
              />
              <ellipse
                cx="120"
                cy="110"
                rx="74"
                ry="48"
                fill={colorHex('r1')}
                onClick={() => paintRegion('r1', 'Тулуб рибки')}
              />
              <rect
                x="110"
                y="65"
                width="20"
                height="90"
                rx="8"
                fill={colorHex('r4')}
                onClick={() => paintRegion('r4', 'Смужка')}
              />
              <circle cx="72" cy="96" r="7" fill="#0F172A" />
            </g>
          )}
        </svg>
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-rose-50 p-3 text-center text-xs font-bold text-rose-800">
          {errorMsg}
        </div>
      )}

      {won && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          Яка чудова картина, Ніко! Справжній шедевр! (+3 зірочки)
        </div>
      )}
    </div>
  );
}
