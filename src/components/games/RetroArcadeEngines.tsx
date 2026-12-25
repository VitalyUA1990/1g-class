import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flame, RefreshCw, Sparkles, Trophy } from 'lucide-react';
import {
  playGentleRetryChime,
  playSoftTap,
  playSuccessChime,
  playVictoryFanfare,
} from '../../utils/soundEffects';
import { speakText } from '../../utils/speech';

export interface RetroEngineProps {
  title: string;
  chimesEnabled: boolean;
  payload: Record<string, unknown>;
  onDone: (stars?: number, pts?: number) => void;
}

interface TextbookQuestion {
  prompt: string;
  options: string[];
  correctIdx: number;
}

interface WaveRound {
  prompt: string;
  target: string;
  options: string[];
}

function RetroVictoryBanner({
  message,
  detail,
  onReplay,
}: {
  message: string;
  detail: string;
  onReplay: () => void;
}) {
  return (
    <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
          <Trophy className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <div className="font-display text-base font-extrabold text-emerald-950">{message}</div>
          <div className="text-xs font-bold text-emerald-700">{detail}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={onReplay}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-extrabold text-white hover:bg-emerald-700 active:scale-95"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Ще раз
      </button>
    </div>
  );
}

/* ============================================================================
 * 1. BATTLESHIP (МОРСЬКИЙ БІЙ 8-БІТ) — 5×5 Fleet Hunt + Textbook Cannon Load
 * ==========================================================================*/
const COLS_UA = ['А', 'Б', 'В', 'Г', 'Д'];
const DEFAULT_BATTLE_QS: TextbookQuestion[] = [
  { prompt: 'Скільки буде 4 + 3?', options: ['6', '7', '8'], correctIdx: 1 },
  { prompt: 'Яка буква ГОЛОСНА?', options: ['М', 'А', 'Т'], correctIdx: 1 },
  { prompt: 'Скільки буде 10 − 4?', options: ['5', '6', '7'], correctIdx: 1 },
  { prompt: 'Як англійською «КІТ»?', options: ['DOG', 'CAT', 'BUS'], correctIdx: 1 },
  { prompt: 'Що буває взимку?', options: ['Снігопад', 'Липень', 'Полуниця'], correctIdx: 0 },
];

function generateFleet(): Set<string> {
  // Deterministic friendly layouts so ships never overlap and always total 5 decks (2+2+1)
  const layouts = [
    ['0-1', '0-2', '2-3', '3-3', '4-0'],
    ['1-0', '1-1', '3-2', '3-3', '0-4'],
    ['0-0', '1-0', '2-2', '2-3', '4-4'],
    ['1-3', '1-4', '3-0', '4-0', '2-1'],
  ];
  const pick = layouts[Math.floor(Math.random() * layouts.length)];
  return new Set(pick);
}

export function BattleshipEngine({ title, chimesEnabled, payload, onDone }: RetroEngineProps) {
  const questions = ((payload.questions as TextbookQuestion[] | undefined) ?? DEFAULT_BATTLE_QS);
  const instruction = String(
    payload.instruction ?? 'Відповідай на питання з підручника, заряджай гармату і потопи 3 кораблі (5 клітинок)!'
  );

  const [fleet, setFleet] = useState<Set<string>>(() => generateFleet());
  const [shots, setShots] = useState<Record<string, 'hit' | 'miss'>>({});
  const [sonarCell, setSonarCell] = useState<string | null>(null);
  const [ammo, setAmmo] = useState(1); // Start with 1 loaded torpedo so Nika can shoot immediately!
  const [qIdx, setQIdx] = useState(0);
  const [status, setStatus] = useState('У тебе 1 торпеда! Натисни на клітинку моря, щоб вистрілити!');
  const [won, setWon] = useState(false);

  const totalShipCells = fleet.size;
  const hitCount = useMemo(
    () => Object.values(shots).filter((v) => v === 'hit').length,
    [shots]
  );

  const activeQ = questions[qIdx % questions.length];

  const handleAnswerCannon = (optIdx: number) => {
    if (won) return;
    if (optIdx === activeQ.correctIdx) {
      playSuccessChime(chimesEnabled);
      setAmmo((a) => a + 2);
      // Reveal a helpful sonar ping on an unhit ship cell 50% of the time
      const unhitShips = Array.from(fleet).filter((k) => !shots[k]);
      if (unhitShips.length > 0) {
        const ping = unhitShips[Math.floor(Math.random() * unhitShips.length)];
        setSonarCell(ping);
        const [r, c] = ping.split('-').map(Number);
        setStatus(`Влучно! +2 торпеди і СОНАР підсвітив корабель біля ${COLS_UA[c]}${r + 1}!`);
      } else {
        setStatus('Правильно! Отримано +2 торпеди для пострілу!');
      }
      setQIdx((i) => i + 1);
    } else {
      playGentleRetryChime(chimesEnabled);
      setStatus('Трохи не так — спробуй іншу відповідь, щоб зарядити торпеди!');
    }
  };

  const fireAt = (r: number, c: number) => {
    if (won) return;
    const key = `${r}-${c}`;
    if (shots[key]) return;
    if (ammo <= 0) {
      playGentleRetryChime(chimesEnabled);
      setStatus('Спочатку дай правильну відповідь праворуч, щоб зарядити торпеди!');
      return;
    }

    const isHit = fleet.has(key);
    const nextShots = { ...shots, [key]: isHit ? ('hit' as const) : ('miss' as const) };
    setShots(nextShots);
    setAmmo((a) => a - 1);
    if (sonarCell === key) setSonarCell(null);

    if (isHit) {
      const nextHits = Object.values(nextShots).filter((v) => v === 'hit').length;
      playSuccessChime(chimesEnabled);
      if (nextHits >= totalShipCells) {
        setWon(true);
        setStatus('Ура! Усі кораблі супротивника потоплені! Перемога!');
        playVictoryFanfare(chimesEnabled);
        onDone(4, 30);
      } else {
        setStatus(`ВЛУЧИЛА в ${COLS_UA[c]}${r + 1}! Залишилось знайти ще ${totalShipCells - nextHits} палуб(и)!`);
      }
    } else {
      playSoftTap(chimesEnabled);
      setStatus(`Сплеск води у ${COLS_UA[c]}${r + 1} (мимо)! Продовжуй пошук!`);
    }
  };

  const replay = () => {
    setFleet(generateFleet());
    setShots({});
    setSonarCell(null);
    setAmmo(1);
    setQIdx(0);
    setWon(false);
    setStatus('Новий бій! У тебе 1 стартова торпеда!');
  };

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">🚢 {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs font-extrabold">
          <span className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1 text-emerald-900">
            Підбито: {hitCount}/{totalShipCells}
          </span>
          <span className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-1 text-amber-900">
            Торпед: {ammo}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* 5x5 Sea Radar Grid */}
        <div className="md:col-span-7 rounded-2xl border-4 border-[#0F172A] bg-[#0B2942] p-3 text-white shadow-inner">
          <div className="grid grid-cols-6 gap-1.5 text-center font-mono text-xs font-extrabold text-cyan-300 mb-1.5">
            <div />
            {COLS_UA.map((col) => (
              <div key={col}>{col}</div>
            ))}
          </div>
          {Array.from({ length: 5 }).map((_, r) => (
            <div key={r} className="grid grid-cols-6 gap-1.5 mb-1.5">
              <div className="flex items-center justify-center font-mono text-xs font-extrabold text-cyan-300">
                {r + 1}
              </div>
              {Array.from({ length: 5 }).map((__, c) => {
                const key = `${r}-${c}`;
                const st = shots[key];
                const isSonar = sonarCell === key && !st;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => fireAt(r, c)}
                    className={`aspect-square min-h-[44px] rounded-lg border-2 text-lg font-extrabold transition-all active:scale-95 ${
                      st === 'hit'
                        ? 'border-rose-400 bg-rose-600/90 text-white'
                        : st === 'miss'
                          ? 'border-sky-500/40 bg-sky-900/60 text-sky-300'
                          : isSonar
                            ? 'border-amber-300 bg-amber-400/30 animate-pulse text-amber-200'
                            : 'border-cyan-500/40 bg-cyan-950/70 hover:bg-cyan-800/80'
                    }`}
                    aria-label={`Клітинка ${COLS_UA[c]}${r + 1}`}
                  >
                    {st === 'hit' ? '💥' : st === 'miss' ? '💦' : isSonar ? '📡' : '·'}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Cannon Recharge Textbook Panel */}
        <div className="md:col-span-5 rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#0057B7]">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Зарядка торпед (підручник)
            </span>
            <button
              type="button"
              onClick={() => speakText(activeQ.prompt, 'uk-UA')}
              className="rounded-lg bg-white border border-indigo-200 px-2 py-1 text-[11px]"
            >
              🔊
            </button>
          </div>
          <div className="font-display text-base font-extrabold text-slate-900">{activeQ.prompt}</div>
          <div className="space-y-2">
            {activeQ.options.map((opt, idx) => (
              <button
                key={`${qIdx}-${opt}`}
                type="button"
                disabled={won}
                onClick={() => handleAnswerCannon(idx)}
                className="w-full min-h-[44px] rounded-xl border-2 border-white bg-white px-3 text-left text-sm font-extrabold text-slate-900 shadow-sm hover:border-[#0057B7] active:scale-[0.98]"
              >
                {opt}
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-slate-600">{status}</p>
        </div>
      </div>

      {won && (
        <RetroVictoryBanner
          message="Капітан Ніка потопила весь флот! (+4 ★)"
          detail={`Знищено всі ${totalShipCells} палуб(и) за допомогою знань із підручника!`}
          onReplay={replay}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 2. RETRO 8-BIT SHOOTER (ЛІТАЧОК DENDY) — Shoot Matching Textbook Targets
 * ==========================================================================*/
const DEFAULT_SHOOTER_ROUNDS: WaveRound[] = [
  { prompt: 'Збий літак / блок із відповіддю: 3 + 3 =', target: '6', options: ['5', '6', '8'] },
  { prompt: 'Збий правильну відповідь: 9 − 4 =', target: '5', options: ['4', '5', '7'] },
  { prompt: 'Збий правильну відповідь: 2 + 7 =', target: '9', options: ['7', '8', '9'] },
];

export function RetroShooterEngine({ title, chimesEnabled, payload, onDone }: RetroEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rounds = ((payload.rounds as WaveRound[] | undefined) ?? DEFAULT_SHOOTER_ROUNDS).slice(0, 5);
  const instruction = String(
    payload.instruction ?? 'Рухай 8-бітний літачок і стріляй лазером по правильній відповіді (3 хвилі)!'
  );

  const W = 480;
  const H = 360;

  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);
  const [msg, setMsg] = useState('Керуй літачком ← → та тисни «Вогонь»!');

  const planeXRef = useRef(W / 2);
  const bulletsRef = useRef<Array<{ x: number; y: number }>>([]);
  const targetsRef = useRef<Array<{ x: number; y: number; vx: number; label: string; isRight: boolean; alive: boolean }>>([]);
  const keysRef = useRef<Record<string, boolean>>({});
  const roundIdxRef = useRef(0);
  const scoreRef = useRef(0);
  const wonRef = useRef(false);
  const starsRef = useRef(Array.from({ length: 28 }, (_, i) => ({ x: (i * 73) % W, y: (i * 41) % H, sp: 0.7 + (i % 3) * 0.5 })));
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const spawnWave = useCallback((idx: number) => {
    const r = rounds[Math.min(idx, rounds.length - 1)];
    const opts = [...r.options].slice(0, 3);
    if (!opts.includes(r.target)) opts[1] = r.target;
    targetsRef.current = opts.map((label, i) => ({
      x: 95 + i * 145,
      y: 66 + (i % 2) * 28,
      vx: i % 2 === 0 ? 1.15 : -1.15,
      label,
      isRight: label === r.target,
      alive: true,
    }));
    bulletsRef.current = [];
  }, [rounds]);

  useEffect(() => {
    spawnWave(0);
    roundIdxRef.current = 0;
    scoreRef.current = 0;
    wonRef.current = false;
  }, [spawnWave]);

  const fire = useCallback(() => {
    if (wonRef.current) return;
    if (bulletsRef.current.length < 4) {
      bulletsRef.current.push({ x: planeXRef.current, y: H - 56 });
      playSoftTap(chimesEnabled);
    }
  }, [chimesEnabled]);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); keysRef.current[e.key] = true; }
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fire(); }
    };
    const ku = (e: KeyboardEvent) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [fire]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let advancing = false;

    const tick = () => {
      if (keysRef.current['ArrowLeft']) planeXRef.current = Math.max(28, planeXRef.current - 5.5);
      if (keysRef.current['ArrowRight']) planeXRef.current = Math.min(W - 28, planeXRef.current + 5.5);

      // Stars scroll
      for (const s of starsRef.current) {
        s.y += s.sp;
        if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
      }

      // Targets drift
      for (const tg of targetsRef.current) {
        if (!tg.alive) continue;
        tg.x += tg.vx;
        if (tg.x < 48 || tg.x > W - 48) tg.vx *= -1;
      }

      // Bullets
      const kept: Array<{ x: number; y: number }> = [];
      for (const b of bulletsRef.current) {
        b.y -= 7.5;
        let hit = false;
        for (const tg of targetsRef.current) {
          if (!tg.alive) continue;
          if (Math.abs(b.x - tg.x) < 34 && Math.abs(b.y - tg.y) < 22) {
            hit = true;
            if (tg.isRight && !advancing && !wonRef.current) {
              tg.alive = false;
              advancing = true;
              const ns = scoreRef.current + 1;
              scoreRef.current = ns;
              setScore(ns);
              playSuccessChime(chimesEnabled);
              const nr = roundIdxRef.current + 1;
              if (nr >= rounds.length) {
                wonRef.current = true;
                setWon(true);
                setMsg('Небо чисте! Пілот Ніка перемогла всі хвилі!');
                playVictoryFanfare(chimesEnabled);
                onDoneRef.current(4, 25);
              } else {
                setMsg(`Влучно! Збито «${tg.label}»! Наступна хвиля!`);
                window.setTimeout(() => {
                  roundIdxRef.current = nr;
                  setRoundIdx(nr);
                  spawnWave(nr);
                  advancing = false;
                }, 650);
              }
            } else {
              playGentleRetryChime(chimesEnabled);
              setMsg(`Це «${tg.label}» — шукай іншу ціль!`);
            }
            break;
          }
        }
        if (!hit && b.y > -10) kept.push(b);
      }
      bulletsRef.current = kept;

      // DRAW RETRO 8-BIT SKY
      ctx.fillStyle = '#090D1A';
      ctx.fillRect(0, 0, W, H);

      // Pixel stars
      ctx.fillStyle = '#E2E8F0';
      for (const s of starsRef.current) {
        ctx.fillRect(s.x, s.y, 2, 2);
      }

      // Targets
      for (const tg of targetsRef.current) {
        if (!tg.alive) continue;
        ctx.fillStyle = '#4F46E5';
        ctx.fillRect(tg.x - 32, tg.y - 20, 64, 40);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.strokeRect(tg.x - 32, tg.y - 20, 64, 40);
        // Little wing pixels
        ctx.fillStyle = '#F43F5E';
        ctx.fillRect(tg.x - 38, tg.y - 6, 6, 12);
        ctx.fillRect(tg.x + 32, tg.y - 6, 6, 12);
        ctx.fillStyle = '#FACC15';
        ctx.font = '800 15px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tg.label, tg.x, tg.y + 1);
      }

      // Laser bullets
      ctx.fillStyle = '#2DD4BF';
      for (const b of bulletsRef.current) {
        ctx.fillRect(b.x - 3, b.y - 10, 6, 16);
      }

      // Pixel Plane (classic Dendy ship)
      const px = planeXRef.current;
      const py = H - 38;
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(px - 6, py - 20, 12, 34);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(px - 24, py - 2, 48, 12);
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(px - 14, py + 12, 28, 6);
      // Thruster flicker
      ctx.fillStyle = Math.random() > 0.5 ? '#FB923C' : '#FEF08A';
      ctx.fillRect(px - 4, py + 18, 8, 8);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [chimesEnabled, rounds.length, spawnWave]);

  const replay = () => {
    wonRef.current = false;
    roundIdxRef.current = 0;
    scoreRef.current = 0;
    setWon(false);
    setRoundIdx(0);
    setScore(0);
    setMsg('Новий політ! Збий 3 правильні цілі!');
    spawnWave(0);
  };

  const cur = rounds[Math.min(roundIdx, rounds.length - 1)];

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">✈️ {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <span className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-1 font-mono text-xs font-extrabold text-indigo-900">
          Хвиля {score}/{rounds.length}
        </span>
      </div>

      <div className="rounded-2xl border-2 border-cyan-400 bg-[#090D1A] px-4 py-2.5 text-amber-300 font-display text-base font-extrabold text-center">
        {cur.prompt}
      </div>

      <div className="overflow-hidden rounded-2xl border-4 border-[#1E293B] shadow-lg">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={(e) => {
            if (e.buttons === 1 || e.pointerType === 'touch') {
              const r = e.currentTarget.getBoundingClientRect();
              planeXRef.current = Math.max(28, Math.min(W - 28, ((e.clientX - r.left) / r.width) * W));
            }
          }}
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            planeXRef.current = Math.max(28, Math.min(W - 28, ((e.clientX - r.left) / r.width) * W));
            fire();
          }}
          className="block w-full aspect-[480/360] touch-none select-none"
        />
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => { planeXRef.current = Math.max(28, planeXRef.current - 34); }}
          className="flex min-h-[48px] min-w-[64px] items-center justify-center rounded-xl bg-slate-900 text-white active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={fire}
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-rose-500 px-6 text-sm font-extrabold text-white active:scale-95"
        >
          <Flame className="h-4 w-4" /> ВОГОНЬ!
        </button>
        <button
          type="button"
          onClick={() => { planeXRef.current = Math.min(W - 28, planeXRef.current + 34); }}
          className="flex min-h-[48px] min-w-[64px] items-center justify-center rounded-xl bg-slate-900 text-white active:scale-95"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      <p className="text-center text-xs font-bold text-slate-500">{msg}</p>

      {won && (
        <RetroVictoryBanner
          message="Браво, Ніко! Ти збила всі цільові об’єкти! (+4 ★)"
          detail={`Знищено хвиль: ${score}/${rounds.length}`}
          onReplay={replay}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 3. RETRO PAC-MAN MAZE (ПАК-ЛАБІРИНТ 8-БІТ) — Collect Textbook Orbs
 * ==========================================================================*/
const MAZE_ROWS = 7;
const MAZE_COLS = 9;
// 1 = wall, 0 = path
const MAZE_WALLS: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 1],
  [1, 0, 1, 0, 0, 0, 1, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 1],
  [1, 0, 1, 0, 0, 0, 1, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
];

interface Orb {
  r: number;
  c: number;
  label: string;
  isGood: boolean;
  taken: boolean;
}

export function RetroPacmanEngine({ title, chimesEnabled, payload, onDone }: RetroEngineProps) {
  const instruction = String(
    payload.instruction ?? 'Збери у лабіринті всі ПРАВИЛЬНІ кульки та уникай привида!'
  );
  const goodLabels = (payload.goodLabels as string[] | undefined) ?? ['2', '4', '6', '8'];
  const badLabels = (payload.badLabels as string[] | undefined) ?? ['3', '5', '7'];

  const makeOrbs = useCallback((): Orb[] => {
    const spots = [
      { r: 1, c: 3 }, { r: 1, c: 7 }, { r: 3, c: 1 }, { r: 3, c: 7 },
      { r: 5, c: 2 }, { r: 5, c: 6 }, { r: 2, c: 4 },
    ];
    const list: Orb[] = [];
    goodLabels.slice(0, 4).forEach((lbl, i) => {
      list.push({ ...spots[i], label: lbl, isGood: true, taken: false });
    });
    badLabels.slice(0, 3).forEach((lbl, i) => {
      list.push({ ...spots[4 + i], label: lbl, isGood: false, taken: false });
    });
    return list;
  }, [badLabels, goodLabels]);

  const [hero, setHero] = useState({ r: 1, c: 1 });
  const [ghost, setGhost] = useState({ r: 4, c: 4, dc: 1 });
  const [orbs, setOrbs] = useState<Orb[]>(() => makeOrbs());
  const [msg, setMsg] = useState('Рухайся стрілочками і збирай тільки потрібні кульки!');
  const [won, setWon] = useState(false);

  const totalGood = orbs.filter((o) => o.isGood).length;
  const takenGood = orbs.filter((o) => o.isGood && o.taken).length;

  // Gentle patrolling ghost
  useEffect(() => {
    if (won) return;
    const id = window.setInterval(() => {
      setGhost((g) => {
        const nc = g.c + g.dc;
        if (nc >= 3 && nc <= 5 && MAZE_WALLS[g.r][nc] === 0) {
          return { ...g, c: nc };
        }
        return { ...g, dc: -g.dc };
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [won]);

  // Ghost bump check
  useEffect(() => {
    if (!won && hero.r === ghost.r && hero.c === ghost.c) {
      playGentleRetryChime(chimesEnabled);
      setHero({ r: 1, c: 1 });
      setMsg('Ой, привид зачепив! Нічого, продовжуємо з кутка — усі кульки збережені!');
    }
  }, [chimesEnabled, ghost, hero, won]);

  const move = useCallback((dr: number, dc: number) => {
    if (won) return;
    setHero((prev) => {
      const nr = prev.r + dr;
      const nc = prev.c + dc;
      if (nr < 0 || nr >= MAZE_ROWS || nc < 0 || nc >= MAZE_COLS || MAZE_WALLS[nr][nc] === 1) {
        return prev;
      }
      playSoftTap(chimesEnabled);
      setOrbs((curOrbs) => {
        const hitIdx = curOrbs.findIndex((o) => !o.taken && o.r === nr && o.c === nc);
        if (hitIdx < 0) return curOrbs;
        const hit = curOrbs[hitIdx];
        if (!hit.isGood) {
          playGentleRetryChime(chimesEnabled);
          setMsg(`«${hit.label}» не підходить! Шукай правильні кульки!`);
          return curOrbs;
        }
        const nextOrbs = curOrbs.map((o, i) => (i === hitIdx ? { ...o, taken: true } : o));
        playSuccessChime(chimesEnabled);
        const doneNow = nextOrbs.filter((o) => o.isGood && o.taken).length;
        const total = nextOrbs.filter((o) => o.isGood).length;
        if (doneNow >= total) {
          setWon(true);
          setMsg('Лабіринт пройдено! Ніка зібрала всі правильні кульки!');
          playVictoryFanfare(chimesEnabled);
          onDone(4, 25);
        } else {
          setMsg(`Зібрано «${hit.label}»! Залишилось: ${total - doneNow}`);
        }
        return nextOrbs;
      });
      return { r: nr, c: nc };
    });
  }, [chimesEnabled, onDone, won]);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); move(-1, 0); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); move(1, 0); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); move(0, -1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); move(0, 1); }
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  }, [move]);

  const replay = () => {
    setHero({ r: 1, c: 1 });
    setGhost({ r: 4, c: 4, dc: 1 });
    setOrbs(makeOrbs());
    setWon(false);
    setMsg('Новий забіг у лабіринті!');
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">👾 {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <span className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-1 font-mono text-xs font-extrabold text-amber-900">
          Зібрано: {takenGood}/{totalGood}
        </span>
      </div>

      <div className="mx-auto max-w-lg rounded-2xl border-4 border-blue-600 bg-[#070B1A] p-2 shadow-lg">
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${MAZE_COLS}, minmax(0, 1fr))` }}
        >
          {MAZE_WALLS.map((row, r) =>
            row.map((cell, c) => {
              const isHero = hero.r === r && hero.c === c;
              const isGhost = ghost.r === r && ghost.c === c;
              const orb = orbs.find((o) => !o.taken && o.r === r && o.c === c);
              return (
                <div
                  key={`${r}-${c}`}
                  className={`aspect-square rounded-md flex items-center justify-center text-xs sm:text-sm font-extrabold select-none ${
                    cell === 1
                      ? 'bg-blue-700/80 border border-blue-400/50'
                      : 'bg-[#0F172A]'
                  }`}
                >
                  {isHero ? (
                    <span className="text-lg">😮</span>
                  ) : isGhost ? (
                    <span className="text-lg">👻</span>
                  ) : orb ? (
                    <span className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-amber-400 text-[10px] sm:text-xs font-extrabold text-slate-950 shadow">
                      {orb.label}
                    </span>
                  ) : cell === 0 ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Touch D-pad */}
      <div className="mx-auto grid w-44 grid-cols-3 gap-2">
        <div />
        <button type="button" onClick={() => move(-1, 0)} className="flex min-h-[46px] items-center justify-center rounded-xl bg-slate-900 text-white active:scale-95">
          <ArrowUp className="h-5 w-5" />
        </button>
        <div />
        <button type="button" onClick={() => move(0, -1)} className="flex min-h-[46px] items-center justify-center rounded-xl bg-slate-900 text-white active:scale-95">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => move(1, 0)} className="flex min-h-[46px] items-center justify-center rounded-xl bg-slate-900 text-white active:scale-95">
          <ArrowDown className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => move(0, 1)} className="flex min-h-[46px] items-center justify-center rounded-xl bg-slate-900 text-white active:scale-95">
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      <p className="text-center text-xs font-bold text-slate-600">{msg}</p>

      {won && (
        <RetroVictoryBanner
          message="Чудово, Ніко! Ти пройшла 8-бітний лабіринт! (+4 ★)"
          detail={`Зібрано всі правильні кульки: ${takenGood}/${totalGood}`}
          onReplay={replay}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 4. RETRO 8-BIT RACER (ГОНКИ НА ТРАСІ) — 3-Lane Highway Answer Gates
 * ==========================================================================*/
const DEFAULT_RACE_ROUNDS: WaveRound[] = [
  { prompt: 'В’їдь у ворота: 2 + 2 =', target: '4', options: ['3', '4', '5'] },
  { prompt: 'В’їдь у ворота: 7 − 2 =', target: '5', options: ['4', '5', '6'] },
  { prompt: 'В’їдь у ворота: 5 + 3 =', target: '8', options: ['7', '8', '9'] },
];

export function RetroRacerEngine({ title, chimesEnabled, payload, onDone }: RetroEngineProps) {
  const rounds = ((payload.rounds as WaveRound[] | undefined) ?? DEFAULT_RACE_ROUNDS).slice(0, 5);
  const instruction = String(
    payload.instruction ?? 'Перемикай смуги машини та проїдь крізь правильні ворота (3 кола)!'
  );

  const [lane, setLane] = useState(1); // 0, 1, 2
  const [roundIdx, setRoundIdx] = useState(0);
  const [gateY, setGateY] = useState(0); // 0..100
  const [wins, setWins] = useState(0);
  const [msg, setMsg] = useState('Керуй гоночною машинкою на потрібну смугу!');
  const [won, setWon] = useState(false);

  const laneRef = useRef(lane);
  const roundIdxRef = useRef(roundIdx);
  const winsRef = useRef(wins);
  const wonRef = useRef(won);
  laneRef.current = lane;
  roundIdxRef.current = roundIdx;
  winsRef.current = wins;
  wonRef.current = won;

  const cur = rounds[Math.min(roundIdx, rounds.length - 1)];

  useEffect(() => {
    if (won) return;
    const id = window.setInterval(() => {
      setGateY((y) => {
        const ny = y + 3.2;
        if (ny >= 84) {
          const r = rounds[Math.min(roundIdxRef.current, rounds.length - 1)];
          const chosen = r.options[laneRef.current] ?? '';
          if (chosen === r.target) {
            playSuccessChime(chimesEnabled);
            const nw = winsRef.current + 1;
            setWins(nw);
            if (nw >= rounds.length) {
              setWon(true);
              setMsg('Фініш! Ніка — чемпіонка перегонів!');
              playVictoryFanfare(chimesEnabled);
              onDone(4, 25);
            } else {
              setMsg(`Турбо! Правильні ворота «${chosen}»! Коло ${nw + 1}!`);
              setRoundIdx((ri) => ri + 1);
            }
          } else {
            playGentleRetryChime(chimesEnabled);
            setMsg(`Це ворота «${chosen}» — спробуй ще раз смугу «${r.target}»!`);
          }
          return 0;
        }
        return ny;
      });
    }, 95);
    return () => window.clearInterval(id);
  }, [chimesEnabled, onDone, rounds, won]);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setLane((l) => Math.max(0, l - 1)); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setLane((l) => Math.min(2, l + 1)); }
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  }, []);

  const replay = () => {
    setLane(1);
    setRoundIdx(0);
    setGateY(0);
    setWins(0);
    setWon(false);
    setMsg('Новий старт! Заїдь у 3 правильні ворота!');
  };

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">🏎️ {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <span className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono text-xs font-extrabold text-emerald-900">
          Кіл: {wins}/{rounds.length}
        </span>
      </div>

      <div className="rounded-2xl bg-[#121633] px-4 py-2.5 text-center font-display text-base font-extrabold text-amber-300">
        {cur.prompt}
      </div>

      {/* 3-Lane Retro Highway */}
      <div className="relative mx-auto h-72 max-w-sm overflow-hidden rounded-2xl border-4 border-emerald-600 bg-slate-800 shadow-lg">
        {/* Lane dividers */}
        <div className="absolute inset-y-0 left-1/3 w-1 border-r-2 border-dashed border-amber-300/60" />
        <div className="absolute inset-y-0 left-2/3 w-1 border-r-2 border-dashed border-amber-300/60" />

        {/* Tap lanes directly */}
        <div className="absolute inset-0 grid grid-cols-3 z-10">
          {[0, 1, 2].map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => { playSoftTap(chimesEnabled); setLane(l); }}
              className="h-full w-full cursor-pointer"
              aria-label={`Смуга ${l + 1}`}
            />
          ))}
        </div>

        {/* Scrolling Answer Gates */}
        <div
          className="absolute left-0 right-0 grid grid-cols-3 gap-2 px-2 transition-[top] duration-75"
          style={{ top: `${gateY}%` }}
        >
          {cur.options.slice(0, 3).map((opt, idx) => (
            <div
              key={`${roundIdx}-${idx}`}
              className="rounded-xl border-2 border-amber-300 bg-indigo-600/95 py-2 text-center font-mono text-base font-extrabold text-white shadow"
            >
              {opt}
            </div>
          ))}
        </div>

        {/* Player Pixel Car */}
        <div
          className="absolute bottom-3 w-1/3 flex justify-center transition-[left] duration-100 pointer-events-none"
          style={{ left: `${lane * 33.333}%` }}
        >
          <span className="text-5xl drop-shadow-md">🏎️</span>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button
          type="button"
          onClick={() => setLane((l) => Math.max(0, l - 1))}
          className="inline-flex min-h-[46px] items-center gap-1 rounded-xl bg-slate-900 px-5 text-xs font-extrabold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Ліворуч
        </button>
        <button
          type="button"
          onClick={() => setLane((l) => Math.min(2, l + 1))}
          className="inline-flex min-h-[46px] items-center gap-1 rounded-xl bg-slate-900 px-5 text-xs font-extrabold text-white"
        >
          Праворуч <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <p className="text-center text-xs font-bold text-slate-600">{msg}</p>

      {won && (
        <RetroVictoryBanner
          message="ФІНІШ! Ніка виграла перегони! (+4 ★)"
          detail={`Успішних проїздів: ${wins}/${rounds.length}`}
          onReplay={replay}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 5. RETRO FROGGER (СТРИБУНЕЦЬ) — Hop Across Traffic to Answer Lily Pads
 * ==========================================================================*/
const DEFAULT_FROG_ROUNDS: WaveRound[] = [
  { prompt: 'Дострибай до латаття з відповіддю: 1 + 5 =', target: '6', options: ['5', '6', '7'] },
  { prompt: 'Дострибай до відповіді: 8 − 3 =', target: '5', options: ['4', '5', '6'] },
  { prompt: 'Дострибай до відповіді: 4 + 5 =', target: '9', options: ['7', '8', '9'] },
];

export function RetroFroggerEngine({ title, chimesEnabled, payload, onDone }: RetroEngineProps) {
  const rounds = ((payload.rounds as WaveRound[] | undefined) ?? DEFAULT_FROG_ROUNDS).slice(0, 5);
  const instruction = String(
    payload.instruction ?? 'Перестрибни дорогу та річку і сядь на правильне латаття (3 раунди)!'
  );

  // Grid: 5 rows (0 = top lily pads, 1 = river, 2 = safe grass, 3 = road, 4 = start grass), 3 cols
  const [roundIdx, setRoundIdx] = useState(0);
  const [pos, setPos] = useState({ r: 4, c: 1 });
  const [carCol, setCarCol] = useState(0);
  const [wins, setWins] = useState(0);
  const [msg, setMsg] = useState('Тисни стрілочку вгору ▲ і бережися машинки!');
  const [won, setWon] = useState(false);

  const cur = rounds[Math.min(roundIdx, rounds.length - 1)];

  useEffect(() => {
    if (won) return;
    const id = window.setInterval(() => {
      setCarCol((c) => (c + 1) % 3);
    }, 950);
    return () => window.clearInterval(id);
  }, [won]);

  // Traffic bump
  useEffect(() => {
    if (!won && pos.r === 3 && pos.c === carCol) {
      playGentleRetryChime(chimesEnabled);
      setPos({ r: 4, c: 1 });
      setMsg('Біп-біп! Машинка проїхала — починаємо стрибок з берега!');
    }
  }, [carCol, chimesEnabled, pos, won]);

  const hop = useCallback((dr: number, dc: number) => {
    if (won) return;
    setPos((prev) => {
      const nr = Math.max(0, Math.min(4, prev.r + dr));
      const nc = Math.max(0, Math.min(2, prev.c + dc));
      playSoftTap(chimesEnabled);
      if (nr === 0) {
        const picked = cur.options[nc];
        if (picked === cur.target) {
          playSuccessChime(chimesEnabled);
          const nw = wins + 1;
          setWins(nw);
          if (nw >= rounds.length) {
            setWon(true);
            setMsg('Ква-ква! Ніка перестрибнула всі річки й дороги!');
            playVictoryFanfare(chimesEnabled);
            onDone(4, 25);
          } else {
            setMsg(`Влучно на «${picked}»! Наступна переправа!`);
            setRoundIdx((ri) => ri + 1);
          }
        } else {
          playGentleRetryChime(chimesEnabled);
          setMsg(`Це латаття «${picked}»! Стрибай на «${cur.target}»!`);
        }
        return { r: 4, c: 1 };
      }
      return { r: nr, c: nc };
    });
  }, [chimesEnabled, cur.options, cur.target, onDone, rounds.length, wins, won]);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); hop(-1, 0); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); hop(1, 0); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); hop(0, -1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); hop(0, 1); }
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  }, [hop]);

  const replay = () => {
    setRoundIdx(0);
    setPos({ r: 4, c: 1 });
    setWins(0);
    setWon(false);
    setMsg('Новий забіг жабенятка!');
  };

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-lg font-bold text-slate-900">🐸 {title}</div>
          <p className="text-xs font-semibold text-slate-500">{instruction}</p>
        </div>
        <span className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono text-xs font-extrabold text-emerald-900">
          Переправ: {wins}/{rounds.length}
        </span>
      </div>

      <div className="rounded-2xl bg-emerald-900 px-4 py-2.5 text-center font-display text-base font-extrabold text-amber-300">
        {cur.prompt}
      </div>

      <div className="mx-auto max-w-sm rounded-2xl border-4 border-emerald-900 overflow-hidden shadow-lg">
        {[0, 1, 2, 3, 4].map((r) => (
          <div
            key={r}
            className={`grid grid-cols-3 h-14 items-center text-center border-b border-black/15 ${
              r === 0
                ? 'bg-sky-700'
                : r === 1
                  ? 'bg-sky-500'
                  : r === 2
                    ? 'bg-emerald-500'
                    : r === 3
                      ? 'bg-slate-700'
                      : 'bg-emerald-600'
            }`}
          >
            {[0, 1, 2].map((c) => {
              const isFrog = pos.r === r && pos.c === c;
              const isCar = r === 3 && carCol === c;
              return (
                <div key={c} className="flex h-full items-center justify-center relative">
                  {r === 0 && (
                    <span className="flex h-11 min-w-[68px] items-center justify-center rounded-full border-2 border-lime-200 bg-lime-600 px-2 font-mono text-sm font-extrabold text-white shadow">
                      {cur.options[c]}
                    </span>
                  )}
                  {r === 1 && !isFrog && (
                    <span className="h-6 w-16 rounded-md bg-amber-800/90 border border-amber-600" />
                  )}
                  {isCar && <span className="text-3xl">🚗</span>}
                  {isFrog && <span className="text-3xl drop-shadow z-10">🐸</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mx-auto grid w-44 grid-cols-3 gap-2">
        <div />
        <button type="button" onClick={() => hop(-1, 0)} className="flex min-h-[46px] items-center justify-center rounded-xl bg-emerald-700 text-white active:scale-95">
          <ArrowUp className="h-5 w-5" />
        </button>
        <div />
        <button type="button" onClick={() => hop(0, -1)} className="flex min-h-[46px] items-center justify-center rounded-xl bg-emerald-700 text-white active:scale-95">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => hop(1, 0)} className="flex min-h-[46px] items-center justify-center rounded-xl bg-emerald-700 text-white active:scale-95">
          <ArrowDown className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => hop(0, 1)} className="flex min-h-[46px] items-center justify-center rounded-xl bg-emerald-700 text-white active:scale-95">
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      <p className="text-center text-xs font-bold text-slate-600">{msg}</p>

      {won && (
        <RetroVictoryBanner
          message="Браво, Ніко! Стрибунець дістався всіх цілей! (+4 ★)"
          detail={`Пройдено переправ: ${wins}/${rounds.length}`}
          onReplay={replay}
        />
      )}
    </div>
  );
}
