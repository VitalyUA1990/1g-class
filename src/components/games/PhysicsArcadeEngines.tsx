import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw, ArrowLeft, ArrowRight, ArrowDown, ChevronsDown, RefreshCw, Trophy, Sparkles } from 'lucide-react';
import {
  playGentleRetryChime,
  playSoftTap,
  playSuccessChime,
  playVictoryFanfare,
} from '../../utils/soundEffects';
import { speakText } from '../../utils/speech';

export interface PhysicsEngineProps {
  title: string;
  chimesEnabled: boolean;
  payload: Record<string, unknown>;
  onDone: (stars?: number, pts?: number) => void;
}

interface RoundPrompt {
  prompt: string;
  target: string;
  options: string[];
  hint?: string;
}

// Shared clean victory footer for multi-step physics games
function PhysicsVictoryCard({
  message,
  scoreLabel,
  onReplay,
}: {
  message: string;
  scoreLabel: string;
  onReplay: () => void;
}) {
  return (
    <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-sm">
          <Trophy className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <div className="font-display text-base font-extrabold text-emerald-950">
            {message}
          </div>
          <div className="text-xs font-bold text-emerald-700">{scoreLabel}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={onReplay}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-extrabold text-white hover:bg-emerald-700 active:scale-95"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Зіграти ще раз
      </button>
    </div>
  );
}

/* ============================================================================
 * 1. BILLIARDS (БІЛЬЯРД) — Real 2D Elastic Collisions, Aiming, Pockets
 * ==========================================================================*/
interface PoolBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  label: string;
  isCue: boolean;
  isTarget: boolean;
  pocketed: boolean;
}

const POOL_COLORS = ['#FACC15', '#EF4444', '#3B82F6', '#A855F7', '#F97316', '#EC4899'];

const DEFAULT_POOL_ROUNDS: RoundPrompt[] = [
  { prompt: 'Забий у лунку кулю з відповіддю: 2 + 3 =', target: '5', options: ['5', '4', '6', '7'] },
  { prompt: 'Забий кулю з відповіддю: 4 + 4 =', target: '8', options: ['8', '6', '9', '7'] },
  { prompt: 'Забий кулю з відповіддю: 9 − 3 =', target: '6', options: ['6', '5', '7', '4'] },
];

export function BilliardsEngine({ title, chimesEnabled, payload, onDone }: PhysicsEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rounds = ((payload.rounds as RoundPrompt[] | undefined) ?? DEFAULT_POOL_ROUNDS).slice(0, 5);
  const instruction = String(payload.instruction ?? 'Відтягни кий від білої кулі та забий правильну кулю в лунку!');

  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [shots, setShots] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Відтягни мишкою або пальчиком білу кулю і відпусти для удару!');
  const [won, setWon] = useState(false);

  const W = 560;
  const H = 320;
  const RAIL = 22;
  const POCKET_R = 22;
  const BALL_R = 17;

  const pockets = useRef([
    { x: RAIL, y: RAIL },
    { x: W / 2, y: RAIL - 2 },
    { x: W - RAIL, y: RAIL },
    { x: RAIL, y: H - RAIL },
    { x: W / 2, y: H - RAIL + 2 },
    { x: W - RAIL, y: H - RAIL },
  ]);

  const ballsRef = useRef<PoolBall[]>([]);
  const aimRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const wonRef = useRef(false);
  const roundIdxRef = useRef(0);
  const scoreRef = useRef(0);
  const sparksRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>>([]);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const setupRack = useCallback((idx: number) => {
    const r = rounds[Math.min(idx, rounds.length - 1)];
    const opts = [...r.options].slice(0, 6);
    if (!opts.includes(r.target)) opts[0] = r.target;
    // Shuffle deterministically-ish
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }

    const cue: PoolBall = {
      id: 0,
      x: 135,
      y: H / 2,
      vx: 0,
      vy: 0,
      r: BALL_R,
      color: '#FFFFFF',
      label: '',
      isCue: true,
      isTarget: false,
      pocketed: false,
    };

    const startX = 360;
    const positions = [
      { x: startX, y: H / 2 },
      { x: startX + 36, y: H / 2 - 24 },
      { x: startX + 36, y: H / 2 + 24 },
      { x: startX + 74, y: H / 2 - 44 },
      { x: startX + 74, y: H / 2 },
      { x: startX + 74, y: H / 2 + 44 },
    ];

    const racked: PoolBall[] = opts.map((opt, i) => ({
      id: i + 1,
      x: positions[i % positions.length].x,
      y: positions[i % positions.length].y,
      vx: 0,
      vy: 0,
      r: BALL_R,
      color: POOL_COLORS[i % POOL_COLORS.length],
      label: opt,
      isCue: false,
      isTarget: opt === r.target,
      pocketed: false,
    }));

    ballsRef.current = [cue, ...racked];
    aimRef.current = { active: false, x: 0, y: 0 };
  }, [rounds]);

  useEffect(() => {
    setupRack(0);
    roundIdxRef.current = 0;
    scoreRef.current = 0;
    wonRef.current = false;
  }, [setupRack]);

  const resetCueBall = () => {
    const cue = ballsRef.current.find((b) => b.isCue);
    if (!cue) return;
    cue.x = 135;
    cue.y = H / 2;
    cue.vx = 0;
    cue.vy = 0;
    cue.pocketed = false;
    playSoftTap(chimesEnabled);
  };

  const replay = () => {
    wonRef.current = false;
    roundIdxRef.current = 0;
    scoreRef.current = 0;
    setWon(false);
    setRoundIdx(0);
    setScore(0);
    setShots(0);
    setStatusMsg('Нова партія! Прицілься і забий правильну кулю!');
    setupRack(0);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let advancing = false;

    const spawnSparks = (x: number, y: number, color: string, count = 16) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const sp = 1.5 + Math.random() * 3.5;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          life: 1,
          color,
        });
      }
    };

    const tick = () => {
      const balls = ballsRef.current;

      // Update physics
      for (const b of balls) {
        if (b.pocketed) continue;
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.985;
        b.vy *= 0.985;
        if (Math.hypot(b.vx, b.vy) < 0.08) {
          b.vx = 0;
          b.vy = 0;
        }

        // Rail bounce
        if (b.x - b.r < RAIL) {
          b.x = RAIL + b.r;
          b.vx = Math.abs(b.vx) * 0.85;
        } else if (b.x + b.r > W - RAIL) {
          b.x = W - RAIL - b.r;
          b.vx = -Math.abs(b.vx) * 0.85;
        }
        if (b.y - b.r < RAIL) {
          b.y = RAIL + b.r;
          b.vy = Math.abs(b.vy) * 0.85;
        } else if (b.y + b.r > H - RAIL) {
          b.y = H - RAIL - b.r;
          b.vy = -Math.abs(b.vy) * 0.85;
        }
      }

      // Elastic ball-to-ball collisions
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const b = balls[j];
          if (a.pocketed || b.pocketed) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            a.x -= nx * (overlap / 2);
            a.y -= ny * (overlap / 2);
            b.x += nx * (overlap / 2);
            b.y += ny * (overlap / 2);

            const dvx = b.vx - a.vx;
            const dvy = b.vy - a.vy;
            const vn = dvx * nx + dvy * ny;
            if (vn < 0) {
              const restitution = 0.92;
              const imp = -(1 + restitution) * vn * 0.5;
              a.vx -= imp * nx;
              a.vy -= imp * ny;
              b.vx += imp * nx;
              b.vy += imp * ny;
              if (Math.abs(vn) > 1.5) {
                spawnSparks((a.x + b.x) / 2, (a.y + b.y) / 2, '#FEF08A', 4);
              }
            }
          }
        }
      }

      // Pocket detection
      for (const b of balls) {
        if (b.pocketed) continue;
        for (const p of pockets.current) {
          if (Math.hypot(b.x - p.x, b.y - p.y) < POCKET_R + 3) {
            b.vx = 0;
            b.vy = 0;
            if (b.isCue) {
              b.x = 135;
              b.y = H / 2;
              setStatusMsg('Ой, біла куля впала в лунку! Я повернула її на старт.');
              playGentleRetryChime(chimesEnabled);
            } else if (b.isTarget && !advancing && !wonRef.current) {
              b.pocketed = true;
              spawnSparks(p.x, p.y, '#34D399', 22);
              playSuccessChime(chimesEnabled);
              advancing = true;
              const nextScore = scoreRef.current + 1;
              scoreRef.current = nextScore;
              setScore(nextScore);

              const nextRound = roundIdxRef.current + 1;
              if (nextRound >= rounds.length) {
                wonRef.current = true;
                setWon(true);
                setStatusMsg('Усі раунди пройдено! Ніка — чемпіонка більярду!');
                playVictoryFanfare(chimesEnabled);
                onDoneRef.current(4, 25);
              } else {
                setStatusMsg(`Влучно! Забито правильну кулю «${b.label}»! Готуємо наступний стіл...`);
                window.setTimeout(() => {
                  roundIdxRef.current = nextRound;
                  setRoundIdx(nextRound);
                  setupRack(nextRound);
                  setStatusMsg('Наступний удар! Знайди і забий потрібну кулю!');
                  advancing = false;
                }, 900);
              }
            } else if (!b.isTarget) {
              // Wrong ball bounces back onto table so Nika sees it wasn't the right answer
              b.x = W / 2 + (Math.random() - 0.5) * 60;
              b.y = H / 2 + (Math.random() - 0.5) * 50;
              spawnSparks(p.x, p.y, '#FB7185', 10);
              playGentleRetryChime(chimesEnabled);
              setStatusMsg(`Це куля «${b.label}» — не та відповідь! Спробуй іншу кулю.`);
            }
          }
        }
      }

      // Update sparks
      sparksRef.current = sparksRef.current
        .map((s) => ({ ...s, x: s.x + s.vx, y: s.y + s.vy, life: s.life - 0.04 }))
        .filter((s) => s.life > 0);

      // DRAW TABLE
      ctx.clearRect(0, 0, W, H);
      // Wooden rail frame
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(0, 0, W, H);
      // Gold trim
      ctx.strokeStyle = '#D4A04A';
      ctx.lineWidth = 3;
      ctx.strokeRect(RAIL - 3, RAIL - 3, W - (RAIL - 3) * 2, H - (RAIL - 3) * 2);
      // Classic green felt
      const felt = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.65);
      felt.addColorStop(0, '#167A4B');
      felt.addColorStop(1, '#0A442A');
      ctx.fillStyle = felt;
      ctx.fillRect(RAIL, RAIL, W - RAIL * 2, H - RAIL * 2);

      // Table markings
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(135, RAIL);
      ctx.lineTo(135, H - RAIL);
      ctx.stroke();

      // Pockets
      for (const p of pockets.current) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
        ctx.fillStyle = '#090D16';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#B8893A';
        ctx.stroke();
      }

      // Aiming cue line when dragging
      const cue = balls.find((b) => b.isCue);
      const anyMoving = balls.some((b) => !b.pocketed && Math.hypot(b.vx, b.vy) > 0.35);
      if (aimRef.current.active && cue && !anyMoving && !wonRef.current) {
        const dx = cue.x - aimRef.current.x;
        const dy = cue.y - aimRef.current.y;
        const len = Math.min(130, Math.hypot(dx, dy));
        if (len > 8) {
          const ang = Math.atan2(dy, dx);
          // Dotted prediction line
          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(cue.x, cue.y);
          ctx.lineTo(cue.x + Math.cos(ang) * (len * 2.1), cue.y + Math.sin(ang) * (len * 2.1));
          ctx.stroke();
          ctx.restore();

          // Cue stick behind cue ball
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          const pull = 24 + len * 0.6;
          ctx.beginPath();
          ctx.moveTo(cue.x - Math.cos(ang) * pull, cue.y - Math.sin(ang) * pull);
          ctx.lineTo(cue.x - Math.cos(ang) * (pull + 95), cue.y - Math.sin(ang) * (pull + 95));
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(cue.x - Math.cos(ang) * pull, cue.y - Math.sin(ang) * pull);
          ctx.lineTo(cue.x - Math.cos(ang) * (pull + 10), cue.y - Math.sin(ang) * (pull + 10));
          ctx.stroke();
        }
      }

      // Draw balls
      for (const b of balls) {
        if (b.pocketed) continue;
        // Shadow
        ctx.beginPath();
        ctx.arc(b.x + 2, b.y + 3, b.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fill();

        // Body
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = b.isCue ? '#CBD5E1' : '#0F172A';
        ctx.stroke();

        // Highlight
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fill();

        // Label
        if (!b.isCue && b.label) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 0.68, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.fill();

          ctx.fillStyle = '#0F172A';
          const fontSize = b.label.length > 4 ? 8 : b.label.length > 2 ? 10 : 12;
          ctx.font = `800 ${fontSize}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.label.slice(0, 6), b.x, b.y + 0.5);
        }
      }

      // Draw sparks
      for (const s of sparksRef.current) {
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.beginPath();
        ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [chimesEnabled, rounds.length, setupRack]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (wonRef.current) return;
    const anyMoving = ballsRef.current.some((b) => !b.pocketed && Math.hypot(b.vx, b.vy) > 0.35);
    if (anyMoving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toCanvasCoords(e);
    aimRef.current = { active: true, x: pt.x, y: pt.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!aimRef.current.active) return;
    const pt = toCanvasCoords(e);
    aimRef.current.x = pt.x;
    aimRef.current.y = pt.y;
  };

  const handlePointerUp = () => {
    if (!aimRef.current.active) return;
    const cue = ballsRef.current.find((b) => b.isCue);
    if (cue) {
      const dx = cue.x - aimRef.current.x;
      const dy = cue.y - aimRef.current.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        const power = Math.min(14.5, dist * 0.13);
        cue.vx = (dx / dist) * power;
        cue.vy = (dy / dist) * power;
        setShots((s) => s + 1);
        playSoftTap(chimesEnabled);
      }
    }
    aimRef.current.active = false;
  };

  const cur = rounds[Math.min(roundIdx, rounds.length - 1)];

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">🎱 {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs font-extrabold">
          <span className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1 text-emerald-800">
            Раунд {Math.min(roundIdx + 1, rounds.length)}/{rounds.length}
          </span>
          <span className="rounded-xl bg-slate-100 px-3 py-1 text-slate-700">
            Ударів: {shots}
          </span>
        </div>
      </div>

      {/* Active Target Prompt */}
      <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="font-display text-base sm:text-lg font-extrabold text-slate-900">
          {cur.prompt}
        </div>
        <button
          type="button"
          onClick={() => speakText(cur.prompt, 'uk-UA')}
          className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
        >
          🔊 Озвучити
        </button>
      </div>

      {/* Real Physics Pool Table Canvas */}
      <div className="overflow-hidden rounded-2xl border-4 border-[#3E2716] bg-[#0A442A] shadow-inner">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block w-full aspect-[560/320] touch-none cursor-crosshair select-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
        <span>{statusMsg}</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={resetCueBall}
            className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 font-bold text-slate-700 hover:bg-slate-100"
          >
            Повернути биток
          </button>
          <button
            type="button"
            onClick={() => setupRack(roundIdx)}
            className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 font-bold text-slate-700 hover:bg-slate-100"
          >
            Розставити кулі
          </button>
        </div>
      </div>

      {won && (
        <PhysicsVictoryCard
          message="Браво, Ніко! Ти перемогла в більярді! (+4 ★)"
          scoreLabel={`Забито правильних куль: ${score}/${rounds.length} · Усього ударів: ${shots}`}
          onReplay={replay}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 2. AIR HOCKEY (АЕРОХОКЕЙ) — Live Puck Physics, Defender & Labeled Goals
 * ==========================================================================*/
const DEFAULT_HOCKEY_ROUNDS: RoundPrompt[] = [
  { prompt: 'Забий шайбу у ворота з відповіддю: 3 + 4 =', target: '7', options: ['6', '7', '8'] },
  { prompt: 'Забий шайбу у ворота з відповіддю: 10 − 4 =', target: '6', options: ['5', '6', '7'] },
  { prompt: 'Забий шайбу у ворота з відповіддю: 5 + 4 =', target: '9', options: ['8', '9', '10'] },
];

export function AirHockeyEngine({ title, chimesEnabled, payload, onDone }: PhysicsEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rounds = ((payload.rounds as RoundPrompt[] | undefined) ?? DEFAULT_HOCKEY_ROUNDS).slice(0, 5);
  const instruction = String(payload.instruction ?? 'Води ключкою і забивай шайбу у правильні ворота вгорі!');

  const W = 440;
  const H = 500;
  const GOAL_H = 38;

  const [roundIdx, setRoundIdx] = useState(0);
  const [goalsScored, setGoalsScored] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Веди свою клюшку пальчиком або мишкою та бий по шайбі!');
  const [won, setWon] = useState(false);

  const puckRef = useRef({ x: W / 2, y: H * 0.52, vx: 2.2, vy: 2.5, r: 16 });
  const playerRef = useRef({ x: W / 2, y: H - 68, r: 28, prevX: W / 2, prevY: H - 68 });
  const goalieRef = useRef({ x: W / 2, y: 118, r: 22, vx: 2.4 });
  const draggingRef = useRef(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const roundIdxRef = useRef(0);
  const scoreRef = useRef(0);
  const wonRef = useRef(false);
  const optionsRef = useRef<string[]>(rounds[0].options.slice(0, 3));
  const targetRef = useRef<string>(rounds[0].target);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const setRoundState = useCallback((idx: number) => {
    const r = rounds[Math.min(idx, rounds.length - 1)];
    const opts = [...r.options].slice(0, 3);
    if (!opts.includes(r.target)) opts[1] = r.target;
    optionsRef.current = opts;
    targetRef.current = r.target;
    puckRef.current = { x: W / 2, y: H * 0.54, vx: (Math.random() - 0.5) * 3, vy: 1.5, r: 16 };
  }, [rounds]);

  useEffect(() => {
    setRoundState(0);
    roundIdxRef.current = 0;
    scoreRef.current = 0;
    wonRef.current = false;
  }, [setRoundState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        keysRef.current[e.key] = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const replay = () => {
    wonRef.current = false;
    roundIdxRef.current = 0;
    scoreRef.current = 0;
    setWon(false);
    setRoundIdx(0);
    setGoalsScored(0);
    setStatusMsg('Новий матч! Забий 3 голи у правильні ворота!');
    setRoundState(0);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let cooldown = 0;

    const tick = () => {
      const puck = puckRef.current;
      const pl = playerRef.current;
      const ai = goalieRef.current;

      // Keyboard fallback
      pl.prevX = pl.x;
      pl.prevY = pl.y;
      const spd = 6.5;
      if (keysRef.current['ArrowLeft']) pl.x -= spd;
      if (keysRef.current['ArrowRight']) pl.x += spd;
      if (keysRef.current['ArrowUp']) pl.y -= spd;
      if (keysRef.current['ArrowDown']) pl.y += spd;
      pl.x = Math.max(pl.r + 6, Math.min(W - pl.r - 6, pl.x));
      pl.y = Math.max(H * 0.5 + pl.r, Math.min(H - pl.r - 6, pl.y));

      // AI goalie patrols gently across top
      ai.x += ai.vx;
      if (ai.x < ai.r + 24 || ai.x > W - ai.r - 24) ai.vx *= -1;

      if (cooldown > 0) cooldown--;

      // Move puck
      if (!wonRef.current && cooldown === 0) {
        puck.x += puck.vx;
        puck.y += puck.vy;
        puck.vx *= 0.996;
        puck.vy *= 0.996;

        // Side walls
        if (puck.x - puck.r < 6) {
          puck.x = 6 + puck.r;
          puck.vx = Math.abs(puck.vx) * 0.92;
        } else if (puck.x + puck.r > W - 6) {
          puck.x = W - 6 - puck.r;
          puck.vx = -Math.abs(puck.vx) * 0.92;
        }

        // Bottom wall
        if (puck.y + puck.r > H - 6) {
          puck.y = H - 6 - puck.r;
          puck.vy = -Math.abs(puck.vy) * 0.92;
        }

        // Collisions with paddles
        const collidePaddle = (px: number, py: number, pr: number, pvx: number, pvy: number, kick: number) => {
          const dx = puck.x - px;
          const dy = puck.y - py;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < puck.r + pr) {
            const nx = dx / dist;
            const ny = dy / dist;
            puck.x = px + nx * (puck.r + pr + 1);
            puck.y = py + ny * (puck.r + pr + 1);
            const speed = Math.min(11, Math.max(6.2, Math.hypot(puck.vx, puck.vy) + kick));
            puck.vx = nx * speed + pvx * 0.35;
            puck.vy = ny * speed + pvy * 0.35;
            const total = Math.hypot(puck.vx, puck.vy);
            if (total > 12) {
              puck.vx = (puck.vx / total) * 12;
              puck.vy = (puck.vy / total) * 12;
            }
            playSoftTap(chimesEnabled);
          }
        };

        collidePaddle(pl.x, pl.y, pl.r, pl.x - pl.prevX, pl.y - pl.prevY, 1.8);
        collidePaddle(ai.x, ai.y, ai.r, ai.vx, 0, 0.8);

        // Check top labeled goals
        if (puck.y - puck.r <= GOAL_H) {
          const opts = optionsRef.current;
          const slotW = W / opts.length;
          const slotIdx = Math.max(0, Math.min(opts.length - 1, Math.floor(puck.x / slotW)));
          const hitLabel = opts[slotIdx];

          if (hitLabel === targetRef.current) {
            const nextScore = scoreRef.current + 1;
            scoreRef.current = nextScore;
            setGoalsScored(nextScore);
            playSuccessChime(chimesEnabled);
            const nextRound = roundIdxRef.current + 1;
            if (nextRound >= rounds.length) {
              wonRef.current = true;
              setWon(true);
              setStatusMsg('ГОООЛ! Ніка виграла суперматч з аерохокею!');
              playVictoryFanfare(chimesEnabled);
              onDoneRef.current(4, 25);
            } else {
              roundIdxRef.current = nextRound;
              setRoundIdx(nextRound);
              setStatusMsg(`ГОЛ у «${hitLabel}»! Суперудар! Нове завдання!`);
              setRoundState(nextRound);
              cooldown = 35;
            }
          } else {
            puck.y = GOAL_H + puck.r + 4;
            puck.vy = Math.abs(puck.vy) * 0.9 + 2.5;
            playGentleRetryChime(chimesEnabled);
            setStatusMsg(`Це ворота «${hitLabel}»! Цілься у ворота «${targetRef.current}»!`);
          }
        }
      }

      // DRAW RINK
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, W, H);
      // Ice surface
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(6, GOAL_H, W - 12, H - GOAL_H - 6);
      // Center line & circle
      ctx.strokeStyle = 'rgba(239,68,68,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, H * 0.5);
      ctx.lineTo(W - 6, H * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.5, 48, 0, Math.PI * 2);
      ctx.stroke();

      // Top goal slots
      const opts = optionsRef.current;
      const slotW = W / opts.length;
      opts.forEach((opt, i) => {
        const x = i * slotW;
        ctx.fillStyle = i % 2 === 0 ? '#1E293B' : '#334155';
        ctx.fillRect(x + 2, 2, slotW - 4, GOAL_H - 2);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, 2, slotW - 4, GOAL_H - 2);
        ctx.fillStyle = '#FACC15';
        ctx.font = '800 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(opt, x + slotW / 2, GOAL_H / 2 + 1);
      });

      // AI Goalie paddle
      ctx.beginPath();
      ctx.arc(ai.x, ai.y, ai.r, 0, Math.PI * 2);
      ctx.fillStyle = '#EC4899';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#831843';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ai.x, ai.y, ai.r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#FCE7F3';
      ctx.fill();

      // Player paddle
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
      ctx.fillStyle = '#0057B7';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FACC15';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, pl.r * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#DBEAFE';
      ctx.fill();

      // Puck
      ctx.beginPath();
      ctx.arc(puck.x, puck.y, puck.r, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2DD4BF';
      ctx.stroke();

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [chimesEnabled, rounds.length, setRoundState]);

  const movePaddle = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    playerRef.current.prevX = playerRef.current.x;
    playerRef.current.prevY = playerRef.current.y;
    playerRef.current.x = Math.max(playerRef.current.r + 6, Math.min(W - playerRef.current.r - 6, x));
    playerRef.current.y = Math.max(H * 0.5 + playerRef.current.r, Math.min(H - playerRef.current.r - 6, y));
  };

  const cur = rounds[Math.min(roundIdx, rounds.length - 1)];

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">🏒 {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <span className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-1 font-mono text-xs font-extrabold text-sky-900">
          Голів: {goalsScored}/{rounds.length}
        </span>
      </div>

      <div className="rounded-2xl border-2 border-indigo-300 bg-[#121633] px-4 py-3 text-white flex flex-wrap items-center justify-between gap-2">
        <span className="font-display text-base font-extrabold">{cur.prompt}</span>
        <span className="rounded-lg bg-amber-400 px-2.5 py-0.5 text-xs font-extrabold text-slate-950">
          Ціль вгорі
        </span>
      </div>

      <div className="mx-auto max-w-sm overflow-hidden rounded-2xl border-4 border-[#121633] shadow-md">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            movePaddle(e);
          }}
          onPointerMove={(e) => {
            if (draggingRef.current) movePaddle(e);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
          className="block w-full aspect-[440/500] touch-none cursor-grab select-none"
        />
      </div>

      <p className="text-center text-xs font-bold text-slate-600">{statusMsg}</p>

      {won && (
        <PhysicsVictoryCard
          message="Ура, Ніко! Ти забив(ла) усі 3 переможні шайби! (+4 ★)"
          scoreLabel={`Результат матчу: ${goalsScored}/${rounds.length} голів`}
          onReplay={replay}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 3. TETRIS BLOCKS (ТЕТРІС) — Real Falling Tetrominoes & Line Clearing
 * ==========================================================================*/
const COLS = 10;
const ROWS = 14;
const TETROMINOES = [
  { shape: [[1, 1, 1, 1]], color: '#22D3EE' }, // I
  { shape: [[1, 1], [1, 1]], color: '#FACC15' }, // O
  { shape: [[0, 1, 0], [1, 1, 1]], color: '#A855F7' }, // T
  { shape: [[1, 1, 0], [0, 1, 1]], color: '#FB7185' }, // Z
  { shape: [[0, 1, 1], [1, 1, 0]], color: '#34D399' }, // S
  { shape: [[1, 0, 0], [1, 1, 1]], color: '#F97316' }, // L
  { shape: [[0, 0, 1], [1, 1, 1]], color: '#3B82F6' }, // J
];

function rotateMatrix(mat: number[][]): number[][] {
  const rows = mat.length;
  const cols = mat[0].length;
  const res: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      res[c][rows - 1 - r] = mat[r][c];
    }
  }
  return res;
}

function makeStarterBoard(): (string | null)[][] {
  const board: (string | null)[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  // Place two friendly nearly-full bottom rows so a 6-year-old experiences real line clears fast!
  const palette = ['#6366F1', '#EC4899', '#14B8A6', '#F59E0B'];
  for (let c = 0; c < COLS; c++) {
    if (c !== 4 && c !== 5) board[ROWS - 1][c] = palette[c % palette.length];
    if (c !== 3 && c !== 4 && c !== 5) board[ROWS - 2][c] = palette[(c + 1) % palette.length];
  }
  return board;
}

export function TetrisBlocksEngine({ title, chimesEnabled, payload, onDone }: PhysicsEngineProps) {
  const targetLines = Math.max(2, Number(payload.targetLines ?? 2));
  const instruction = String(
    payload.instruction ?? `Обертай та складай блоки, щоб заповнити ${targetLines} повні ряди!`
  );

  const [board, setBoard] = useState<(string | null)[][]>(() => makeStarterBoard());
  const [piece, setPiece] = useState(() => {
    const t = TETROMINOES[1];
    return { shape: t.shape, color: t.color, x: 4, y: 0 };
  });
  const [nextIdx, setNextIdx] = useState(0);
  const [linesCleared, setLinesCleared] = useState(0);
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const boardRef = useRef(board);
  const pieceRef = useRef(piece);
  const nextIdxRef = useRef(nextIdx);
  const linesRef = useRef(0);
  const wonRef = useRef(false);
  const gameOverRef = useRef(false);
  boardRef.current = board;
  pieceRef.current = piece;
  nextIdxRef.current = nextIdx;

  const collides = useCallback((b: (string | null)[][], shape: number[][], px: number, py: number) => {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = px + c;
        const ny = py + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && b[ny][nx]) return true;
      }
    }
    return false;
  }, []);

  const lockAndSpawn = useCallback((b: (string | null)[][], p: typeof piece) => {
    const copy = b.map((row) => [...row]);
    for (let r = 0; r < p.shape.length; r++) {
      for (let c = 0; c < p.shape[r].length; c++) {
        if (p.shape[r][c] && p.y + r >= 0 && p.y + r < ROWS) {
          copy[p.y + r][p.x + c] = p.color;
        }
      }
    }

    // Clear full rows
    const kept = copy.filter((row) => row.some((cell) => cell === null));
    const cleared = ROWS - kept.length;
    while (kept.length < ROWS) {
      kept.unshift(Array(COLS).fill(null));
    }

    if (cleared > 0) {
      const nextLines = linesRef.current + cleared;
      linesRef.current = nextLines;
      setLinesCleared(nextLines);
      setScore((s) => s + cleared * 100);
      playSuccessChime(chimesEnabled);
      if (nextLines >= targetLines && !wonRef.current) {
        wonRef.current = true;
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        onDone(4, 25);
      }
    } else {
      playSoftTap(chimesEnabled);
    }

    const t = TETROMINOES[nextIdxRef.current % TETROMINOES.length];
    const np = { shape: t.shape, color: t.color, x: Math.floor((COLS - t.shape[0].length) / 2), y: 0 };
    const rndNext = Math.floor(Math.random() * TETROMINOES.length);
    setBoard(kept);
    setNextIdx(rndNext);
    if (collides(kept, np.shape, np.x, np.y)) {
      gameOverRef.current = true;
      setGameOver(true);
      playGentleRetryChime(chimesEnabled);
    } else {
      setPiece(np);
    }
  }, [chimesEnabled, collides, onDone, targetLines]);

  const moveX = useCallback((dx: number) => {
    if (wonRef.current || gameOverRef.current) return;
    const p = pieceRef.current;
    if (!collides(boardRef.current, p.shape, p.x + dx, p.y)) {
      setPiece({ ...p, x: p.x + dx });
    }
  }, [collides]);

  const rotatePiece = useCallback(() => {
    if (wonRef.current || gameOverRef.current) return;
    const p = pieceRef.current;
    const rotated = rotateMatrix(p.shape);
    if (!collides(boardRef.current, rotated, p.x, p.y)) {
      setPiece({ ...p, shape: rotated });
      playSoftTap(chimesEnabled);
    } else if (!collides(boardRef.current, rotated, p.x - 1, p.y)) {
      setPiece({ ...p, shape: rotated, x: p.x - 1 });
    } else if (!collides(boardRef.current, rotated, p.x + 1, p.y)) {
      setPiece({ ...p, shape: rotated, x: p.x + 1 });
    }
  }, [chimesEnabled, collides]);

  const softDrop = useCallback(() => {
    if (wonRef.current || gameOverRef.current) return;
    const p = pieceRef.current;
    if (!collides(boardRef.current, p.shape, p.x, p.y + 1)) {
      setPiece({ ...p, y: p.y + 1 });
    } else {
      lockAndSpawn(boardRef.current, p);
    }
  }, [collides, lockAndSpawn]);

  const hardDrop = useCallback(() => {
    if (wonRef.current || gameOverRef.current) return;
    const p = pieceRef.current;
    let ny = p.y;
    while (!collides(boardRef.current, p.shape, p.x, ny + 1)) ny++;
    lockAndSpawn(boardRef.current, { ...p, y: ny });
  }, [collides, lockAndSpawn]);

  // Gravity timer
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!wonRef.current && !gameOverRef.current) {
        softDrop();
      }
    }, 850);
    return () => window.clearInterval(id);
  }, [softDrop]);

  // Keyboard controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveX(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); moveX(1); }
      else if (e.key === 'ArrowUp' || e.key === ' ') { e.preventDefault(); rotatePiece(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); softDrop(); }
      else if (e.key === 'Enter') { e.preventDefault(); hardDrop(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hardDrop, moveX, rotatePiece, softDrop]);

  const restart = () => {
    const nb = makeStarterBoard();
    const first = TETROMINOES[1];
    wonRef.current = false;
    gameOverRef.current = false;
    linesRef.current = 0;
    setBoard(nb);
    setPiece({ shape: first.shape, color: first.color, x: 4, y: 0 });
    setNextIdx(Math.floor(Math.random() * TETROMINOES.length));
    setLinesCleared(0);
    setScore(0);
    setWon(false);
    setGameOver(false);
  };

  // Compute ghost Y
  let ghostY = piece.y;
  while (!collides(board, piece.shape, piece.x, ghostY + 1)) ghostY++;

  const nextT = TETROMINOES[nextIdx % TETROMINOES.length];

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">🧱 {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs font-extrabold">
          <span className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-1 text-indigo-900">
            Рядів: {linesCleared}/{targetLines}
          </span>
          <span className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1 text-amber-900">
            {score} очк.
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center sm:items-start justify-center gap-5">
        {/* Tetris Grid */}
        <div
          className="grid gap-[2px] rounded-2xl border-4 border-[#121633] bg-[#0F172A] p-1.5 shadow-lg"
          style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, width: 268 }}
        >
          {Array.from({ length: ROWS }).map((_, r) =>
            Array.from({ length: COLS }).map((__, c) => {
              let bg = board[r][c];
              let isGhost = false;
              const pr = r - piece.y;
              const pc = c - piece.x;
              if (pr >= 0 && pr < piece.shape.length && pc >= 0 && pc < piece.shape[pr].length && piece.shape[pr][pc]) {
                bg = piece.color;
              } else {
                const gr = r - ghostY;
                if (gr >= 0 && gr < piece.shape.length && pc >= 0 && pc < piece.shape[gr].length && piece.shape[gr][pc]) {
                  isGhost = true;
                }
              }
              return (
                <div
                  key={`${r}-${c}`}
                  className="h-6 w-6 rounded-[4px]"
                  style={{
                    backgroundColor: bg ?? (isGhost ? 'rgba(255,255,255,0.16)' : '#1E293B'),
                    border: bg ? '1px solid rgba(255,255,255,0.35)' : isGhost ? '1px dashed rgba(255,255,255,0.45)' : '1px solid rgba(255,255,255,0.04)',
                  }}
                />
              );
            })
          )}
        </div>

        {/* Side Preview & Controls */}
        <div className="flex flex-col items-center gap-3 w-full sm:w-44">
          <div className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center space-y-2">
            <div className="text-[11px] font-bold text-slate-500">Наступна фігура</div>
            <div className="flex flex-col items-center gap-1 min-h-[44px] justify-center">
              {nextT.shape.map((row, ri) => (
                <div key={ri} className="flex gap-1">
                  {row.map((cell, ci) => (
                    <div
                      key={ci}
                      className="h-4 w-4 rounded-sm"
                      style={{ backgroundColor: cell ? nextT.color : 'transparent' }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 w-full">
            <button
              type="button"
              onClick={() => moveX(-1)}
              aria-label="Ліворуч"
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-slate-900 text-white active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={rotatePiece}
              aria-label="Повернути"
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-[#0057B7] text-white active:scale-95"
            >
              <RotateCw className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => moveX(1)}
              aria-label="Праворуч"
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-slate-900 text-white active:scale-95"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              type="button"
              onClick={softDrop}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white text-xs font-extrabold text-slate-800 active:scale-95"
            >
              <ArrowDown className="h-4 w-4" /> Вниз
            </button>
            <button
              type="button"
              onClick={hardDrop}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-amber-400 text-xs font-extrabold text-slate-950 active:scale-95"
            >
              <ChevronsDown className="h-4 w-4" /> Кинути
            </button>
          </div>

          <button
            type="button"
            onClick={restart}
            className="text-xs font-bold text-slate-500 hover:text-slate-900 underline"
          >
            Почати заново
          </button>
        </div>
      </div>

      {gameOver && !won && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-3 flex items-center justify-between text-xs font-bold text-rose-900">
          <span>Вежа торкнулась стелі! Спробуй ще раз!</span>
          <button
            type="button"
            onClick={restart}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-white"
          >
            Заново
          </button>
        </div>
      )}

      {won && (
        <PhysicsVictoryCard
          message={`Супер, Ніко! Ти зібрала ${linesCleared} повні ряди в Тетрісі! (+4 ★)`}
          scoreLabel={`Рахунок: ${score} очок`}
          onReplay={restart}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 4. BRICK BREAKER (АРКАНОЇД) — Paddle, Bouncing Ball & Target Bricks
 * ==========================================================================*/
interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  label: string;
  isTarget: boolean;
  alive: boolean;
}

export function BrickBreakerEngine({ title, chimesEnabled, payload, onDone }: PhysicsEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instruction = String(payload.instruction ?? 'Відбивай м’яч платформою і розбий усі зіркові цеглинки!');
  const targetLabels = (payload.targetLabels as string[] | undefined) ?? ['⭐', '⭐', '⭐', '⭐', '⭐'];
  const brickColorList = ['#F43F5E', '#F59E0B', '#2DD4BF', '#A855F7'];

  const W = 500;
  const H = 360;
  const PADDLE_W = 104;
  const PADDLE_H = 14;

  const [brokenTargets, setBrokenTargets] = useState(0);
  const [totalTargets, setTotalTargets] = useState(targetLabels.length);
  const [won, setWon] = useState(false);

  const bricksRef = useRef<Brick[]>([]);
  const paddleXRef = useRef(W / 2 - PADDLE_W / 2);
  const ballRef = useRef({ x: W / 2, y: H - 56, vx: 3.2, vy: -3.8, r: 9 });
  const wonRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const initBricks = useCallback(() => {
    const cols = 6;
    const rows = 3;
    const bw = 72;
    const bh = 28;
    const gap = 8;
    const startX = (W - (cols * bw + (cols - 1) * gap)) / 2;
    const startY = 38;
    const list: Brick[] = [];

    const totalCells = rows * cols;
    const targetPositions = new Set<number>();
    while (targetPositions.size < Math.min(targetLabels.length, totalCells)) {
      targetPositions.add(Math.floor(Math.random() * totalCells));
    }
    const targetPosArr = Array.from(targetPositions);

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tIdx = targetPosArr.indexOf(idx);
        const isTarget = tIdx >= 0;
        list.push({
          x: startX + c * (bw + gap),
          y: startY + r * (bh + gap),
          w: bw,
          h: bh,
          color: isTarget ? '#FACC15' : brickColorList[(r + c) % brickColorList.length],
          label: isTarget ? targetLabels[tIdx] : '',
          isTarget,
          alive: true,
        });
        idx++;
      }
    }
    bricksRef.current = list;
    setTotalTargets(targetPosArr.length);
    setBrokenTargets(0);
    ballRef.current = { x: W / 2, y: H - 56, vx: 3.2, vy: -3.8, r: 9 };
    paddleXRef.current = W / 2 - PADDLE_W / 2;
  }, [targetLabels]);

  useEffect(() => {
    initBricks();
    wonRef.current = false;
  }, [initBricks]);

  const replay = () => {
    wonRef.current = false;
    setWon(false);
    initBricks();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const keys: Record<string, boolean> = {};
    const onKD = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); keys[e.key] = true; } };
    const onKU = (e: KeyboardEvent) => { keys[e.key] = false; };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);

    const tick = () => {
      if (keys['ArrowLeft']) paddleXRef.current = Math.max(8, paddleXRef.current - 7);
      if (keys['ArrowRight']) paddleXRef.current = Math.min(W - PADDLE_W - 8, paddleXRef.current + 7);

      const b = ballRef.current;
      if (!wonRef.current) {
        b.x += b.vx;
        b.y += b.vy;

        if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); }
        if (b.x + b.r > W) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); }

        // Paddle bounce
        const py = H - 28;
        if (b.vy > 0 && b.y + b.r >= py && b.y - b.r <= py + PADDLE_H && b.x >= paddleXRef.current && b.x <= paddleXRef.current + PADDLE_W) {
          const hit = (b.x - (paddleXRef.current + PADDLE_W / 2)) / (PADDLE_W / 2);
          b.vx = hit * 5.2;
          b.vy = -Math.max(3.6, Math.abs(b.vy));
          playSoftTap(chimesEnabled);
        }

        // Fell below — gentle auto relaunch so kids never rage-quit
        if (b.y > H + 16) {
          b.x = paddleXRef.current + PADDLE_W / 2;
          b.y = H - 46;
          b.vx = (Math.random() - 0.5) * 4;
          b.vy = -3.8;
          playGentleRetryChime(chimesEnabled);
        }

        // Brick collisions
        for (const br of bricksRef.current) {
          if (!br.alive) continue;
          if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
            br.alive = false;
            b.vy = -b.vy;
            if (br.isTarget) {
              playSuccessChime(chimesEnabled);
              const doneCount = bricksRef.current.filter((x) => x.isTarget && !x.alive).length;
              const tot = bricksRef.current.filter((x) => x.isTarget).length;
              setBrokenTargets(doneCount);
              if (doneCount >= tot && !wonRef.current) {
                wonRef.current = true;
                setWon(true);
                playVictoryFanfare(chimesEnabled);
                onDoneRef.current(4, 25);
              }
            } else {
              playSoftTap(chimesEnabled);
            }
            break;
          }
        }
      }

      // Draw
      ctx.fillStyle = '#121633';
      ctx.fillRect(0, 0, W, H);

      for (const br of bricksRef.current) {
        if (!br.alive) continue;
        ctx.fillStyle = br.color;
        ctx.beginPath();
        ctx.roundRect(br.x, br.y, br.w, br.h, 6);
        ctx.fill();
        if (br.isTarget) {
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          ctx.fillStyle = '#0F172A';
          ctx.font = '800 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(br.label, br.x + br.w / 2, br.y + br.h / 2 + 0.5);
        }
      }

      // Paddle
      ctx.fillStyle = '#2DD4BF';
      ctx.beginPath();
      ctx.roundRect(paddleXRef.current, H - 28, PADDLE_W, PADDLE_H, 8);
      ctx.fill();

      // Ball
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FACC15';
      ctx.stroke();

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKD);
      window.removeEventListener('keyup', onKU);
    };
  }, [chimesEnabled]);

  const movePaddle = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    paddleXRef.current = Math.max(8, Math.min(W - PADDLE_W - 8, x - PADDLE_W / 2));
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">🏓 {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <span className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-1 font-mono text-xs font-extrabold text-amber-900">
          Зруйновано цілей: {brokenTargets}/{totalTargets}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border-4 border-[#121633] shadow-lg">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); movePaddle(e); }}
          onPointerMove={movePaddle}
          className="block w-full aspect-[500/360] touch-none cursor-ew-resize select-none"
        />
      </div>

      <p className="text-center text-xs font-bold text-slate-500">
        Рухай пальчиком, мишкою або стрілочками ← → щоб відбивати м’яч!
      </p>

      {won && (
        <PhysicsVictoryCard
          message="Браво, Ніко! Усі цільові блоки розбито! (+4 ★)"
          scoreLabel={`Збито цілей: ${brokenTargets}/${totalTargets}`}
          onReplay={replay}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 5. SLINGSHOT (РОГАТКА / ТІР) — Pull-Back Gravity Arc at Labeled Targets
 * ==========================================================================*/
interface SlingTarget {
  x: number;
  baseY: number;
  y: number;
  r: number;
  label: string;
  isRight: boolean;
  hit: boolean;
  phase: number;
}

const DEFAULT_SLING_ROUNDS: RoundPrompt[] = [
  { prompt: 'Збий з рогатки мішень із правильною відповіддю: 1 + 4 =', target: '5', options: ['3', '5', '7'] },
  { prompt: 'Збий мішень із відповіддю: 6 + 2 =', target: '8', options: ['6', '8', '9'] },
  { prompt: 'Збий мішень із відповіддю: 10 − 5 =', target: '5', options: ['4', '5', '6'] },
];

export function SlingshotEngine({ title, chimesEnabled, payload, onDone }: PhysicsEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rounds = ((payload.rounds as RoundPrompt[] | undefined) ?? DEFAULT_SLING_ROUNDS).slice(0, 5);
  const instruction = String(payload.instruction ?? 'Відтягни кульку на рогатці, прицілься і збий правильну мішень!');

  const W = 560;
  const H = 310;
  const ANCHOR = { x: 108, y: H - 96 };
  const GRAVITY = 0.28;

  const [roundIdx, setRoundIdx] = useState(0);
  const [hits, setHits] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Відтягни рогатку назад і відпусти, щоб вистрілити!');
  const [won, setWon] = useState(false);

  const projRef = useRef({ x: ANCHOR.x, y: ANCHOR.y, vx: 0, vy: 0, flying: false, pulling: false });
  const targetsRef = useRef<SlingTarget[]>([]);
  const roundIdxRef = useRef(0);
  const hitsRef = useRef(0);
  const wonRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const setupRound = useCallback((idx: number) => {
    const r = rounds[Math.min(idx, rounds.length - 1)];
    const opts = [...r.options].slice(0, 3);
    if (!opts.includes(r.target)) opts[1] = r.target;
    targetsRef.current = opts.map((label, i) => ({
      x: 345 + i * 82,
      baseY: 115 + (i % 2) * 58,
      y: 115 + (i % 2) * 58,
      r: 28,
      label,
      isRight: label === r.target,
      hit: false,
      phase: i * 1.4,
    }));
    projRef.current = { x: ANCHOR.x, y: ANCHOR.y, vx: 0, vy: 0, flying: false, pulling: false };
  }, [ANCHOR.x, ANCHOR.y, rounds]);

  useEffect(() => {
    setupRound(0);
    roundIdxRef.current = 0;
    hitsRef.current = 0;
    wonRef.current = false;
  }, [setupRound]);

  const replay = () => {
    wonRef.current = false;
    roundIdxRef.current = 0;
    hitsRef.current = 0;
    setWon(false);
    setRoundIdx(0);
    setHits(0);
    setStatusMsg('Нова гра! Влучи у всі 3 правильні мішені!');
    setupRound(0);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;
    let advancing = false;

    const tick = () => {
      t += 0.04;
      const p = projRef.current;

      // Bob targets gently
      for (const tg of targetsRef.current) {
        if (!tg.hit) tg.y = tg.baseY + Math.sin(t + tg.phase) * 14;
      }

      if (p.flying) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += GRAVITY;

        // Hit detection
        for (const tg of targetsRef.current) {
          if (tg.hit) continue;
          if (Math.hypot(p.x - tg.x, p.y - tg.y) < tg.r + 13) {
            if (tg.isRight && !advancing && !wonRef.current) {
              tg.hit = true;
              p.flying = false;
              p.x = ANCHOR.x;
              p.y = ANCHOR.y;
              advancing = true;
              const nextHits = hitsRef.current + 1;
              hitsRef.current = nextHits;
              setHits(nextHits);
              playSuccessChime(chimesEnabled);

              const nextRound = roundIdxRef.current + 1;
              if (nextRound >= rounds.length) {
                wonRef.current = true;
                setWon(true);
                setStatusMsg('Влучно в саму ціль! Ніка — суперснайпер!');
                playVictoryFanfare(chimesEnabled);
                onDoneRef.current(4, 25);
              } else {
                setStatusMsg(`БУМ! Влучила у «${tg.label}»! Готуємо наступну мішень...`);
                window.setTimeout(() => {
                  roundIdxRef.current = nextRound;
                  setRoundIdx(nextRound);
                  setupRound(nextRound);
                  advancing = false;
                }, 700);
              }
            } else {
              p.vx *= -0.4;
              p.vy *= 0.4;
              playGentleRetryChime(chimesEnabled);
              setStatusMsg(`Це «${tg.label}» — спробуй іншу мішень!`);
            }
            break;
          }
        }

        // Reset projectile if out of bounds
        if (p.x > W + 30 || p.y > H + 30 || p.x < -30) {
          p.flying = false;
          p.x = ANCHOR.x;
          p.y = ANCHOR.y;
        }
      }

      // DRAW SCENE
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0F172A');
      sky.addColorStop(0.65, '#312E81');
      sky.addColorStop(1, '#4C1D95');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // Ground
      ctx.fillStyle = '#065F46';
      ctx.fillRect(0, H - 36, W, 36);

      // Trajectory preview while pulling
      if (p.pulling) {
        const vx = (ANCHOR.x - p.x) * 0.2;
        const vy = (ANCHOR.y - p.y) * 0.2;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
        for (let step = 2; step < 30; step += 2) {
          const tx = ANCHOR.x + vx * step;
          const ty = ANCHOR.y + vy * step + 0.5 * GRAVITY * step * step;
          if (ty > H - 36) break;
          ctx.beginPath();
          ctx.arc(tx, ty, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Slingshot band back
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ANCHOR.x - 10, ANCHOR.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      // Slingshot fork
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ANCHOR.x, H - 32);
      ctx.lineTo(ANCHOR.x, ANCHOR.y + 18);
      ctx.lineTo(ANCHOR.x - 12, ANCHOR.y);
      ctx.moveTo(ANCHOR.x, ANCHOR.y + 18);
      ctx.lineTo(ANCHOR.x + 12, ANCHOR.y);
      ctx.stroke();

      // Targets
      for (const tg of targetsRef.current) {
        if (tg.hit) continue;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2);
        ctx.fillStyle = '#F43F5E';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.r * 0.72, 0, Math.PI * 2);
        ctx.fillStyle = '#FEF9C3';
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.font = '800 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tg.label, tg.x, tg.y + 1);
      }

      // Projectile
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#2DD4BF';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Slingshot band front
      if (!p.flying) {
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ANCHOR.x + 10, ANCHOR.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [ANCHOR.x, ANCHOR.y, chimesEnabled, rounds.length, setupRound]);

  const toPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (wonRef.current || projRef.current.flying) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    projRef.current.pulling = true;
    const pt = toPt(e);
    const dx = pt.x - ANCHOR.x;
    const dy = pt.y - ANCHOR.y;
    const d = Math.min(82, Math.hypot(dx, dy));
    const a = Math.atan2(dy, dx);
    projRef.current.x = ANCHOR.x + Math.cos(a) * d;
    projRef.current.y = ANCHOR.y + Math.sin(a) * d;
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!projRef.current.pulling) return;
    const pt = toPt(e);
    const dx = pt.x - ANCHOR.x;
    const dy = pt.y - ANCHOR.y;
    const d = Math.min(82, Math.hypot(dx, dy));
    const a = Math.atan2(dy, dx);
    projRef.current.x = ANCHOR.x + Math.cos(a) * d;
    projRef.current.y = ANCHOR.y + Math.sin(a) * d;
  };

  const onUp = () => {
    const p = projRef.current;
    if (!p.pulling) return;
    p.pulling = false;
    const dx = ANCHOR.x - p.x;
    const dy = ANCHOR.y - p.y;
    if (Math.hypot(dx, dy) > 14) {
      p.vx = dx * 0.2;
      p.vy = dy * 0.2;
      p.flying = true;
      playSoftTap(chimesEnabled);
    } else {
      p.x = ANCHOR.x;
      p.y = ANCHOR.y;
    }
  };

  const cur = rounds[Math.min(roundIdx, rounds.length - 1)];

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">🎯 {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <span className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-1 font-mono text-xs font-extrabold text-rose-900">
          Влучань: {hits}/{rounds.length}
        </span>
      </div>

      <div className="rounded-2xl border-2 border-indigo-300 bg-indigo-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-display text-base font-extrabold text-slate-900">{cur.prompt}</span>
        <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
      </div>

      <div className="overflow-hidden rounded-2xl border-4 border-[#121633] shadow-lg">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="block w-full aspect-[560/310] touch-none cursor-grab select-none"
        />
      </div>

      <p className="text-center text-xs font-bold text-slate-600">{statusMsg}</p>

      {won && (
        <PhysicsVictoryCard
          message="Чудово, Ніко! Ти влучила в усі мішені з рогатки! (+4 ★)"
          scoreLabel={`Збито правильних мішеней: ${hits}/${rounds.length}`}
          onReplay={replay}
        />
      )}
    </div>
  );
}
