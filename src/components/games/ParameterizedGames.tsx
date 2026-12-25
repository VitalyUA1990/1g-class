import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Home,
  Music,
  Play,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  COMPANION_HEROES,
  DIFFICULTY_META,
  GAME_ENGINE_META,
  GameEntry500,
} from '../../data/gameTypes';
import { MEMORY_DECKS } from '../../data/gamesData';
import {
  ODD_ONE_OUT_TASKS,
  PIANO_NOTES,
  SHOP_ITEMS,
} from '../../data/gamesCatalog';
import {
  playGentleRetryChime,
  playPianoNote,
  playSoftTap,
  playSuccessChime,
  playVictoryFanfare,
} from '../../utils/soundEffects';
import { speakText } from '../../utils/speech';
import {
  BasketCatcherEngine,
  GardenPlantEngine,
  KnowledgeSnakeEngine,
  MultiSorterEngine,
  SafePathMazeEngine,
} from './InteractiveArcadeGames';
import {
  BalloonPopEngine,
  FishingEngine,
  FlightPilotEngine,
  GardenHarvestEngine,
  MagicTreeEngine,
  TreasureHuntEngine,
} from './ArcadeActionEngines';
import {
  BugHunterEngine,
  BuilderTowerEngine,
  HeroRescueEngine,
  PairConnectEngine,
  PuzzleAssembleEngine,
  SentenceTrainEngine,
} from './BuilderPuzzleEngines';
import {
  BigSorterEngine,
  CountSpotterEngine,
  ScaleBalanceEngine,
  SentenceBuilderEngine,
  SyllableSoundEngine,
  WordDragEngine,
} from './LearningLabEngines';
import {
  ColoringArtEngine,
  LetterTraceEngine,
  MathDragObjectsEngine,
  SpotDifferenceEngine,
  StoryChoiceEngine,
} from './CreativeActivityEngines';
import {
  AirHockeyEngine,
  BilliardsEngine,
  BrickBreakerEngine,
  SlingshotEngine,
  TetrisBlocksEngine,
} from './PhysicsArcadeEngines';
import {
  BattleshipEngine,
  RetroFroggerEngine,
  RetroPacmanEngine,
  RetroRacerEngine,
  RetroShooterEngine,
} from './RetroArcadeEngines';

interface ParameterizedGameProps {
  game: GameEntry500;
  chimesEnabled: boolean;
  onRewardStar: (stars: number, points?: number) => void;
  onMarkCompleted: (gameId: string) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function ParameterizedGamePlayer({
  game,
  chimesEnabled,
  onRewardStar,
  onMarkCompleted,
}: ParameterizedGameProps) {
  const markDone = (stars = 2, pts = 10) => {
    onMarkCompleted(game.id);
    onRewardStar(stars, pts);
  };

  const hero = COMPANION_HEROES[game.heroId] ?? COMPANION_HEROES.mudryk;
  const diffMeta = DIFFICULTY_META[game.difficulty];
  const engineMeta = GAME_ENGINE_META[game.engine];

  const renderEngine = () => {
    switch (game.engine) {
      case 'fishing':
        return <FishingEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'balloon-pop':
        return <BalloonPopEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'magic-tree':
        return <MagicTreeEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'treasure-hunt':
        return <TreasureHuntEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'flight-pilot':
        return <FlightPilotEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'garden-harvest':
        return <GardenHarvestEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'sentence-train':
        return <SentenceTrainEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'builder-tower':
        return <BuilderTowerEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'hero-rescue':
        return <HeroRescueEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'bug-hunter':
        return <BugHunterEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'puzzle-assemble':
        return <PuzzleAssembleEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'pair-connect':
        return <PairConnectEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'big-sorter':
        return <BigSorterEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'sentence-builder':
        return <SentenceBuilderEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'syllable-sound':
        return <SyllableSoundEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'count-spotter':
        return <CountSpotterEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'word-drag':
        return <WordDragEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'scale-balance':
        return <ScaleBalanceEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'knowledge-snake':
        return <KnowledgeSnakeEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'basket-catch':
        return <BasketCatcherEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'safe-path':
        return <SafePathMazeEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'garden-plant':
        return <GardenPlantEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'shop-cashier':
        return <ShopEngine key={game.id} game={game} chimesEnabled={chimesEnabled} onDone={markDone} />;
      case 'number-house':
        return <NumberHouseEngine key={game.id} game={game} chimesEnabled={chimesEnabled} onDone={markDone} />;
      case 'clock-dial':
        return <ClockEngine key={game.id} game={game} chimesEnabled={chimesEnabled} onDone={markDone} />;
      case 'memory-pairs':
        return <MemoryEngine key={game.id} game={game} chimesEnabled={chimesEnabled} onDone={markDone} />;
      case 'odd-detective':
        return <OddOneOutEngine key={game.id} game={game} chimesEnabled={chimesEnabled} onDone={markDone} />;
      case 'music-echo':
        return <PianoEngine key={game.id} game={game} chimesEnabled={chimesEnabled} onDone={markDone} />;
      case 'spot-difference':
        return <SpotDifferenceEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'letter-trace':
        return <LetterTraceEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'math-drag-objects':
        return <MathDragObjectsEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'story-choice':
        return <StoryChoiceEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'coloring-art':
        return <ColoringArtEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'billiards':
        return <BilliardsEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'air-hockey':
        return <AirHockeyEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'tetris-blocks':
        return <TetrisBlocksEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'brick-breaker':
        return <BrickBreakerEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'slingshot':
        return <SlingshotEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'battleship':
        return <BattleshipEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'retro-shooter':
        return <RetroShooterEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'retro-pacman':
        return <RetroPacmanEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'retro-racer':
        return <RetroRacerEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      case 'retro-frogger':
        return <RetroFroggerEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
      default:
        return <MultiSorterEngine key={game.id} title={game.title} chimesEnabled={chimesEnabled} payload={game.payload} onDone={markDone} />;
    }
  };

  return (
    <div className="space-y-3">
      {/* Companion Helper + Location + Difficulty Banner */}
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-gradient-to-r from-blue-50 via-white to-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white border border-slate-200 text-2xl shadow-sm"
            aria-hidden="true"
          >
            {hero.emoji}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-500">
              <span className="text-[#0057B7]">{hero.name}</span>
              <span aria-hidden="true">·</span>
              <span>{game.location}</span>
            </div>
            <p className="text-xs font-semibold text-slate-700 truncate">{hero.cheer}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="text-slate-600">
            {engineMeta.emoji} {engineMeta.label}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className={diffMeta.badgeClass}>{diffMeta.label}</span>
        </div>
      </div>

      {renderEngine()}
    </div>
  );
}

interface EngineProps {
  game?: GameEntry500;
  chimesEnabled: boolean;
  onDone: (stars?: number, pts?: number) => void;
}



// 2. NUMBER HOUSE ENGINE
function NumberHouseEngine({ game, chimesEnabled, onDone }: EngineProps) {
  const target = Number(game?.payload.target ?? 5);
  const rows = useMemo(() => {
    const pairs: Array<{ left: number; right: number }> = [];
    for (let i = 1; i < target; i++) pairs.push({ left: i, right: target - i });
    return shuffle(pairs).slice(0, 6);
  }, [target]);

  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [activeRow, setActiveRow] = useState(0);

  const pick = (n: number) => {
    const r = rows[activeRow];
    if (!r) return;
    if (r.left + n === target) {
      const next = { ...answers, [activeRow]: n };
      setAnswers(next);
      if (activeRow + 1 >= rows.length) {
        playVictoryFanfare(chimesEnabled);
        onDone(3, 15);
      } else {
        playSuccessChime(chimesEnabled);
        setActiveRow(activeRow + 1);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
      <div className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
        <Home className="h-5 w-5 text-[#0057B7]" />
        Будиночок числа {target}
      </div>

      <div className="mx-auto max-w-xs space-y-2">
        <div className="rounded-t-2xl bg-[#0057B7] py-3 text-center font-mono text-2xl font-bold text-white">
          {target}
        </div>
        {rows.map((r, i) => {
          const solved = answers[i] !== undefined;
          return (
            <div
              key={i}
              className={`grid grid-cols-2 gap-2 rounded-xl border p-2.5 text-center font-mono text-lg font-bold ${
                solved
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : i === activeRow
                    ? 'border-[#0057B7] bg-blue-50 text-[#0057B7]'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
              }`}
            >
              <div>{r.left}</div>
              <div>{solved ? answers[i] : i === activeRow ? '?' : '·'}</div>
            </div>
          );
        })}
      </div>

      {Object.keys(answers).length < rows.length ? (
        <div className="flex flex-wrap justify-center gap-2">
          {Array.from({ length: Math.min(target - 1, 16) }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => pick(n)}
              className="min-h-[46px] min-w-[46px] rounded-xl border border-slate-200 bg-slate-50 font-mono text-base font-bold text-slate-900 hover:border-[#0057B7]"
            >
              {n}
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-emerald-50 p-4 text-center text-sm font-bold text-emerald-900">
          Будиночок числа {target} заселено повністю! (+3 зірочки)
        </div>
      )}
    </div>
  );
}

// 3. CLOCK ENGINE
function makeClock(hr: number) {
  const s = new Set([hr]);
  while (s.size < 4) s.add(Math.floor(Math.random() * 12) + 1);
  return { hour: hr, options: Array.from(s).sort((a, b) => a - b) };
}

function ClockEngine({ game, chimesEnabled, onDone }: EngineProps) {
  const rounds = (game?.payload.rounds as Array<{ hour: number; clue: string }> | undefined) ?? [
    { hour: Number(game?.payload.focusHour ?? 3), clue: 'Рівний час на циферблаті' },
  ];
  const [roundIdx, setRoundIdx] = useState(0);
  const activeRound = rounds[Math.min(roundIdx, rounds.length - 1)];
  const [q, setQ] = useState(() => makeClock(activeRound.hour));
  const [picked, setPicked] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const angle = ((q.hour * 30 - 90) * Math.PI) / 180;

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 text-center">
      <div className="flex items-center justify-between text-xs font-bold text-slate-500">
        <span>🕒 Живий годинник</span>
        <span className="tabular-nums">
          Завдання {Math.min(roundIdx + 1, rounds.length)} / {rounds.length}
        </span>
      </div>
      <div className="font-display text-lg font-bold text-slate-900">{activeRound.clue}</div>
      <div className="flex justify-center">
        <svg viewBox="0 0 200 200" className="h-44 w-44">
          <circle cx="100" cy="100" r="90" fill="#F8FAFC" stroke="#0057B7" strokeWidth="6" />
          {Array.from({ length: 12 }, (_, idx) => {
            const h = idx + 1;
            const a = ((h * 30 - 90) * Math.PI) / 180;
            return (
              <text
                key={h}
                x={100 + Math.cos(a) * 70}
                y={100 + Math.sin(a) * 70 + 5}
                textAnchor="middle"
                className="fill-slate-800 font-mono text-sm font-bold"
              >
                {h}
              </text>
            );
          })}
          <line x1="100" y1="100" x2="100" y2="38" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
          <line
            x1="100"
            y1="100"
            x2={100 + Math.cos(angle) * 48}
            y2={100 + Math.sin(angle) * 48}
            stroke="#0057B7"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="100" cy="100" r="6" fill="#F59E0B" />
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {q.options.map((hr) => (
          <button
            key={hr}
            type="button"
            disabled={won}
            onClick={() => {
              setPicked(hr);
              if (hr === q.hour) {
                playSuccessChime(chimesEnabled);
                speakText(`Рівно ${hr} година`, 'uk-UA');
                if (roundIdx + 1 >= rounds.length) {
                  setWon(true);
                  playVictoryFanfare(chimesEnabled);
                  onDone(3, 15);
                } else {
                  const next = roundIdx + 1;
                  window.setTimeout(() => {
                    setRoundIdx(next);
                    setQ(makeClock(rounds[next].hour));
                    setPicked(null);
                  }, 550);
                }
              } else {
                playGentleRetryChime(chimesEnabled);
              }
            }}
            className={`min-h-[50px] rounded-2xl border-2 font-mono text-xl font-bold ${
              picked === hr
                ? hr === q.hour
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-rose-500 bg-rose-50 text-rose-900'
                : 'border-slate-200 bg-slate-50 hover:border-[#0057B7]'
            }`}
          >
            {hr}:00
          </button>
        ))}
      </div>
    </div>
  );
}



// 6. MONEY SHOP ENGINE
function ShopEngine({ game, chimesEnabled, onDone }: EngineProps) {
  const startIdx = Number(game?.payload.startIdx ?? 0);
  const customTask = game?.payload.shopTask as
    | { name: string; emoji: string; price: number; story?: string }
    | undefined;
  const fallback = SHOP_ITEMS[startIdx % SHOP_ITEMS.length];
  const item = customTask ?? fallback;

  const [paid, setPaid] = useState(0);
  const won = paid === item.price;

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-2 font-display text-lg font-bold text-slate-900">
          <ShoppingBag className="h-5 w-5 text-emerald-600" />
          Шкільна крамничка 1-Г
        </div>
        <button
          type="button"
          onClick={() => setPaid(0)}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Скинути
        </button>
      </div>

      <div className="rounded-3xl border-2 border-emerald-200 bg-emerald-50/50 p-5 text-center space-y-2">
        <div className="text-5xl">{item.emoji}</div>
        <div className="font-display text-xl sm:text-2xl font-bold text-slate-900">{item.name}</div>
        {customTask?.story && <p className="text-sm font-semibold text-slate-600">{customTask.story}</p>}
        <div className="inline-block rounded-xl bg-amber-400 px-4 py-1 font-mono text-lg font-extrabold text-slate-950">
          До сплати: {item.price} грн
        </div>
      </div>

      <div className="text-center font-mono text-base font-bold text-[#0057B7] tabular-nums">
        На касі: {paid} грн з {item.price} грн
      </div>

      <div className="grid grid-cols-4 gap-3">
        {[1, 2, 5, 10].map((v) => (
          <button
            key={v}
            type="button"
            disabled={won}
            onClick={() => {
              playSoftTap(chimesEnabled);
              const next = paid + v;
              setPaid(next);
              if (next === item.price) {
                playVictoryFanfare(chimesEnabled);
                onDone(3, 15);
              } else if (next > item.price) {
                playGentleRetryChime(chimesEnabled);
              }
            }}
            className="flex min-h-[60px] flex-col items-center justify-center rounded-2xl border-2 border-amber-300 bg-amber-50 font-mono text-sm font-extrabold hover:bg-amber-100 active:scale-95"
          >
            <Coins className="h-4 w-4 text-amber-600 mb-0.5" />
            +{v} грн
          </button>
        ))}
      </div>

      {paid > item.price && (
        <div className="text-center text-xs font-bold text-rose-600">
          Забагато! Натисни «Скинути» і набери рівно {item.price} грн.
        </div>
      )}
    </div>
  );
}



// 20. ODD ONE OUT ENGINE
function OddOneOutEngine({ game, chimesEnabled, onDone }: EngineProps) {
  const customRounds = game?.payload.rounds as
    | Array<{ prompt?: string; items: Array<{ label: string; emoji: string }>; oddIndex: number; reason: string }>
    | undefined;
  const rounds = customRounds?.length
    ? customRounds
    : [ODD_ONE_OUT_TASKS[Number(game?.payload.startIdx ?? 0) % ODD_ONE_OUT_TASKS.length]];

  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const cur = rounds[Math.min(idx, rounds.length - 1)];

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
      <div className="flex items-center justify-between">
        <div className="font-display text-lg font-bold text-slate-900">
          🕵️ {(cur as { prompt?: string }).prompt || 'Знайди зайву картку серед інших'}
        </div>
        <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 tabular-nums">
          Раунд {Math.min(idx + 1, rounds.length)} / {rounds.length}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3.5">
        {cur.items.map((it, i) => (
          <button
            key={`${idx}-${it.label}`}
            type="button"
            disabled={won}
            onClick={() => {
              setPicked(i);
              if (i === cur.oddIndex) {
                playSuccessChime(chimesEnabled);
                if (idx + 1 >= rounds.length) {
                  setWon(true);
                  playVictoryFanfare(chimesEnabled);
                  onDone(3, 15);
                } else {
                  window.setTimeout(() => {
                    setIdx((r) => r + 1);
                    setPicked(null);
                  }, 700);
                }
              } else {
                playGentleRetryChime(chimesEnabled);
              }
            }}
            className={`flex flex-col items-center gap-2 rounded-3xl border-2 p-5 transition-all ${
              picked === i
                ? i === cur.oddIndex
                  ? 'border-emerald-600 bg-emerald-50'
                  : 'border-rose-500 bg-rose-50'
                : 'border-slate-200 bg-slate-50 hover:border-[#0057B7]'
            }`}
          >
            <span className="text-4xl">{it.emoji}</span>
            <span className="font-display text-base sm:text-lg font-bold text-slate-900">{it.label}</span>
          </button>
        ))}
      </div>
      {picked === cur.oddIndex && (
        <div className="rounded-2xl bg-emerald-50 p-3.5 text-center text-sm font-bold text-emerald-900">
          ✅ {cur.reason}
        </div>
      )}
    </div>
  );
}

// 21. PIANO ENGINE
const SEQUENCES = [
  ['do', 're', 'mi', 'fa', 'sol'],
  ['sol', 'mi', 'sol', 'mi', 'do'],
  ['do', 'mi', 'sol', 'do2'],
  ['mi', 're', 'do', 're', 'mi'],
  ['do', 'fa', 'la', 'sol'],
];

function PianoEngine({ game, chimesEnabled, onDone }: EngineProps) {
  const mIdx = Number(game?.payload.melodyIdx ?? 0) % SEQUENCES.length;
  const seq = SEQUENCES[mIdx];
  const [step, setStep] = useState(0);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setStep(0);
    setDone(false);
  }, [mIdx]);

  const preview = () => {
    seq.forEach((nId, idx) => {
      const note = PIANO_NOTES.find((n) => n.id === nId);
      if (!note) return;
      setTimeout(() => {
        setActiveKey(note.id);
        playPianoNote(note.freq, chimesEnabled);
        setTimeout(() => setActiveKey(null), 250);
      }, idx * 420);
    });
  };

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 font-display text-lg font-bold">
          <Music className="h-5 w-5 text-pink-600" />
          {game?.title}
        </div>
        <button
          type="button"
          onClick={preview}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0057B7] px-4 text-xs font-bold text-white"
        >
          <Play className="h-4 w-4" /> Послухати мелодію
        </button>
      </div>

      <div className="flex flex-wrap gap-2 rounded-2xl bg-pink-50 p-4">
        {seq.map((id, i) => {
          const note = PIANO_NOTES.find((n) => n.id === id);
          return (
            <span
              key={`${id}-${i}`}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                i < step || done
                  ? 'bg-emerald-600 text-white'
                  : i === step
                    ? 'bg-[#0057B7] text-white ring-2 ring-amber-400'
                    : 'bg-white text-slate-700'
              }`}
            >
              {note?.label}
            </span>
          );
        })}
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {PIANO_NOTES.map((note) => (
          <button
            key={note.id}
            type="button"
            onClick={() => {
              setActiveKey(note.id);
              setTimeout(() => setActiveKey(null), 180);
              playPianoNote(note.freq, chimesEnabled);
              if (done) return;
              if (seq[step] === note.id) {
                const next = step + 1;
                setStep(next);
                if (next >= seq.length) {
                  setDone(true);
                  setTimeout(() => playVictoryFanfare(chimesEnabled), 250);
                  onDone(2, 15);
                }
              } else {
                setStep(0);
              }
            }}
            className={`flex min-h-[110px] flex-col items-center justify-end rounded-2xl border-b-4 pb-3 font-display text-base font-extrabold ${
              note.color
            } ${activeKey === note.id ? 'scale-95 brightness-110' : ''}`}
          >
            <Sparkles className="h-4 w-4 mb-2 opacity-75" />
            {note.label}
          </button>
        ))}
      </div>

      {done && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          Чудово зіграно! (+2 зірочки)
        </div>
      )}
    </div>
  );
}

// 22. MEMORY ENGINE
function MemoryEngine({ game, chimesEnabled, onDone }: EngineProps) {
  const customPairs = game?.payload.pairs as Array<{ id: string; left: string; right: string }> | undefined;
  const deckIdx = Number(game?.payload.deckIdx ?? 0) % MEMORY_DECKS.length;
  const pairs = useMemo(
    () => (customPairs?.length ? customPairs : MEMORY_DECKS[deckIdx].pairs),
    [customPairs, deckIdx]
  );

  const [cards, setCards] = useState(() =>
    shuffle(
      pairs.flatMap((p) => [
        { uid: `${p.id}-l`, pairId: p.id, label: p.left },
        { uid: `${p.id}-r`, pairId: p.id, label: p.right },
      ])
    )
  );
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  const clickCard = (uid: string, pairId: string) => {
    if (flipped.includes(uid) || matched.includes(pairId) || flipped.length === 2) return;
    playSoftTap(chimesEnabled);
    const next = [...flipped, uid];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const first = cards.find((c) => c.uid === next[0]);
      if (first && first.pairId === pairId) {
        const nextM = [...matched, pairId];
        setMatched(nextM);
        setFlipped([]);
        if (nextM.length === pairs.length) {
          playVictoryFanfare(chimesEnabled);
          onDone(3, 15);
        } else {
          playSuccessChime(chimesEnabled);
        }
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
      <div className="flex items-center justify-between">
        <span className="font-display text-lg font-bold">{game?.title}</span>
        <span className="font-mono text-xs font-bold text-slate-600">Ходів: {moves}</span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {cards.map((c) => {
          const open = flipped.includes(c.uid) || matched.includes(c.pairId);
          return (
            <button
              key={c.uid}
              type="button"
              onClick={() => clickCard(c.uid, c.pairId)}
              className={`min-h-[82px] rounded-2xl border p-2.5 font-display text-sm font-bold ${
                matched.includes(c.pairId)
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : open
                    ? 'border-[#0057B7] bg-blue-50 text-[#0057B7]'
                    : 'border-slate-200 bg-slate-100 text-slate-500'
              }`}
            >
              {open ? c.label : '?'}
            </button>
          );
        })}
      </div>
      {matched.length === pairs.length && (
        <div className="flex items-center justify-between rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
          <span className="inline-flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            Усі пари знайдено! (+3 зірочки)
          </span>
          <button
            type="button"
            onClick={() => {
              setCards(shuffle(cards));
              setFlipped([]);
              setMatched([]);
              setMoves(0);
            }}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs text-white"
          >
            Зіграти ще
          </button>
        </div>
      )}
    </div>
  );
}
