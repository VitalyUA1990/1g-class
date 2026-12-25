import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Gamepad2,
  Search,
  Shuffle,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  ADVENTURE_RANKS,
  ALL_500_GAMES,
  DIFFICULTY_META,
  DifficultyLevel,
  GAME_CATEGORIES_400,
  GAME_ENGINE_META,
  GameCategory,
  GameEngine,
} from '../data/games400';
import { playSoftTap } from '../utils/soundEffects';
import { HuntrixHeroAvatar } from './HuntrixTeam';
import { ParameterizedGamePlayer } from './games/ParameterizedGames';

interface GamesViewProps {
  starsEarned: number;
  gamesPlayed: number;
  chimesEnabled: boolean;
  activeGameId: string | null;
  onSelectGame: (gameId: string | null) => void;
  onRewardStar: (stars: number, points?: number) => void;
}

const COMPLETED_STORAGE_KEY = 'class1g_completed_games_v1';
const ITEMS_PER_PAGE = 24;

function loadCompletedGameIds(): string[] {
  try {
    const raw = localStorage.getItem(COMPLETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function GamesView({
  starsEarned,
  gamesPlayed,
  chimesEnabled,
  activeGameId,
  onSelectGame,
  onRewardStar,
}: GamesViewProps) {
  const [category, setCategory] = useState<GameCategory>('all');
  const [subGroup, setSubGroup] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [engineFilter, setEngineFilter] = useState<GameEngine | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompletedGameIds());
  const [gameVictory, setGameVictory] = useState<{ gameId: string; stars: number } | null>(null);

  useEffect(() => {
    setGameVictory(null);
  }, [activeGameId]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(completedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedIds]);

  const markCompleted = (gameId: string) => {
    setCompletedIds((prev) => (prev.includes(gameId) ? prev : [...prev, gameId]));
  };

  const handleGameRewardAndVictory = (stars: number, points?: number) => {
    onRewardStar(stars, points);
    if (activeGameId) {
      setGameVictory({ gameId: activeGameId, stars });
    }
  };

  // Current Adventure Rank & Progress toward next rank
  const { currentRank, nextRank, rankPct } = useMemo(() => {
    const count = completedIds.length;
    let cur = ADVENTURE_RANKS[0];
    let nxt = ADVENTURE_RANKS[1] ?? null;
    for (let i = 0; i < ADVENTURE_RANKS.length; i++) {
      if (count >= ADVENTURE_RANKS[i].minGames) {
        cur = ADVENTURE_RANKS[i];
        nxt = ADVENTURE_RANKS[i + 1] ?? null;
      }
    }
    const baseMin = cur.minGames;
    const pct = nxt
      ? Math.min(100, Math.round(((count - baseMin) / Math.max(1, nxt.minGames - baseMin)) * 100))
      : 100;
    return { currentRank: cur, nextRank: nxt, rankPct: pct };
  }, [completedIds.length]);

  // Category-level list
  const categoryGames = useMemo(
    () =>
      category === 'all'
        ? ALL_500_GAMES
        : ALL_500_GAMES.filter((g) => g.category === category),
    [category]
  );

  // Sub-groups (topics) available in active category
  const subGroups = useMemo(() => {
    const map = new Map<string, number>();
    for (const g of categoryGames) {
      map.set(g.subGroup, (map.get(g.subGroup) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [categoryGames]);

  // Engines available in active category
  const availableEngines = useMemo(() => {
    const map = new Map<GameEngine, number>();
    for (const g of categoryGames) {
      map.set(g.engine, (map.get(g.engine) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([engineId, count]) => ({
        engineId,
        count,
        meta: GAME_ENGINE_META[engineId],
      }))
      .sort((a, b) => b.count - a.count);
  }, [categoryGames]);

  // Filtered list (category + subgroup + difficulty + engine + search)
  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categoryGames.filter((g) => {
      if (subGroup !== 'all' && g.subGroup !== subGroup) return false;
      if (difficultyFilter !== 'all' && g.difficulty !== difficultyFilter) return false;
      if (engineFilter !== 'all' && g.engine !== engineFilter) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.shortDesc.toLowerCase().includes(q) ||
        g.subGroup.toLowerCase().includes(q) ||
        g.location.toLowerCase().includes(q) ||
        GAME_ENGINE_META[g.engine].label.toLowerCase().includes(q) ||
        String(g.number) === q.replace('#', '').replace('№', '')
      );
    });
  }, [categoryGames, subGroup, difficultyFilter, engineFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredGames.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);

  const pageGames = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredGames.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredGames, safePage]);

  const activeGame = useMemo(
    () => (activeGameId ? ALL_500_GAMES.find((g) => g.id === activeGameId) ?? null : null),
    [activeGameId]
  );

  const handleSelectCategory = (nextCat: GameCategory) => {
    playSoftTap(chimesEnabled);
    setCategory(nextCat);
    setSubGroup('all');
    setEngineFilter('all');
    setPage(1);
  };

  const handleSelectSubGroup = (nextSub: string) => {
    playSoftTap(chimesEnabled);
    setSubGroup(nextSub);
    setPage(1);
  };

  const handlePlayRandom = () => {
    playSoftTap(chimesEnabled);
    const pool = filteredGames.length > 0 ? filteredGames : ALL_500_GAMES;
    const unplayed = pool.filter((g) => !completedIds.includes(g.id));
    const source = unplayed.length > 0 ? unplayed : pool;
    const pick = source[Math.floor(Math.random() * source.length)];
    onSelectGame(pick.id);
  };

  const handlePlayRecommended = () => {
    playSoftTap(chimesEnabled);
    const pool = filteredGames.length > 0 ? filteredGames : ALL_500_GAMES;
    const nextUnplayed = pool.find((g) => !completedIds.includes(g.id)) ?? pool[0];
    onSelectGame(nextUnplayed.id);
  };

  const handleNextGame = () => {
    playSoftTap(chimesEnabled);
    const pool = filteredGames.length > 0 ? filteredGames : ALL_500_GAMES;
    if (!activeGame) {
      onSelectGame(pool[0].id);
      return;
    }
    const idxInPool = pool.findIndex((g) => g.id === activeGame.id);
    if (idxInPool >= 0) {
      const next = pool[(idxInPool + 1) % pool.length];
      onSelectGame(next.id);
    } else {
      const idx = ALL_500_GAMES.findIndex((g) => g.id === activeGame.id);
      const next = ALL_500_GAMES[(idx + 1) % ALL_500_GAMES.length];
      onSelectGame(next.id);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* HUNTR/X Game Arena Header */}
      <div className="rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-[#121633] via-[#1C2352] to-[#2B1B4A] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <HuntrixHeroAvatar heroId="mira" sizeClass="h-16 w-16 sm:h-20 sm:w-20" />
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-rose-300">
                <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                HUNTR/X Ігрова арена Міри, Румі та Зої · {ALL_500_GAMES.length} ігор · {availableEngines.length} механік
              </div>
              <h1 className="mt-0.5 font-display text-2xl font-bold text-white sm:text-3xl">
                {activeGame
                  ? `${activeGame.emoji} №${activeGame.number} · ${activeGame.title}`
                  : `Ігри для Ніки · HUNTR/X (${ALL_500_GAMES.length})`}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-indigo-200 tabular-nums">
                <span>Зірочки: <strong className="text-amber-300">{starsEarned}</strong></span>
                <span aria-hidden="true">·</span>
                <span>Зіграно: {gamesPlayed}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Пройдено: {completedIds.length} з {ALL_500_GAMES.length}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeGame ? (
              <button
                type="button"
                onClick={() => {
                  playSoftTap(chimesEnabled);
                  onSelectGame(null);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Усі {ALL_500_GAMES.length} ігор
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handlePlayRecommended}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-teal-300"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  Наступна пригода
                </button>
                <button
                  type="button"
                  onClick={handlePlayRandom}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  <Shuffle className="h-4 w-4" aria-hidden="true" />
                  Випадкова гра
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* HUB: 4 SUBJECT GROUPS (125 EACH = 500 TOTAL) */}
      {!activeGame && (
        <div className="space-y-5">
          {/* Adventure Rank Progress Banner */}
          <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-rose-50 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-2xl shadow-sm"
                aria-hidden="true"
              >
                {currentRank.emoji}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-800">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  Твій ранг у команді HUNTR/X: <span className="text-slate-900">{currentRank.title}</span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {nextRank
                    ? `Ще ${nextRank.minGames - completedIds.length} ігор до рангу «${nextRank.emoji} ${nextRank.title}»`
                    : currentRank.rewardText}
                </p>
              </div>
            </div>
            <div className="w-full sm:w-64 space-y-1">
              <div className="flex justify-between text-[11px] font-bold text-slate-500 tabular-nums">
                <span>Прогрес до наступного звання</span>
                <span>{rankPct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-rose-500 to-teal-500 transition-all duration-300"
                  style={{ width: `${rankPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* 4 Subject Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {GAME_CATEGORIES_400.map((cat) => {
              const count =
                cat.id === 'all'
                  ? ALL_500_GAMES.length
                  : ALL_500_GAMES.filter((g) => g.category === cat.id).length;
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'border-[#121633] bg-[#121633] text-amber-300 shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
                  }`}
                >
                  <span aria-hidden="true">{cat.emoji}</span>
                  <span>{cat.label}</span>
                  <span
                    className={`rounded-lg px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick-access Real-Physics Arcade Games Strip */}
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-[#121633] via-[#1C2352] to-[#2B1B4A] p-3.5 text-white">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-amber-300">
                ⚡ Фізичні та 8-біт Dendy аркади (усі за завданнями з підручників):
              </span>
              {engineFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap(chimesEnabled);
                    setEngineFilter('all');
                    setPage(1);
                  }}
                  className="text-teal-300 underline hover:text-white"
                >
                  Показати всі 500
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'battleship', label: 'Морський бій', emoji: '🚢' },
                  { id: 'retro-shooter', label: 'Літачок 8-біт', emoji: '✈️' },
                  { id: 'retro-pacman', label: 'Пак-Лабіринт', emoji: '👾' },
                  { id: 'retro-racer', label: 'Гонки 8-біт', emoji: '🏎️' },
                  { id: 'retro-frogger', label: 'Стрибунець', emoji: '🐸' },
                  { id: 'billiards', label: 'Більярд', emoji: '🎱' },
                  { id: 'air-hockey', label: 'Аерохокей', emoji: '🏒' },
                  { id: 'tetris-blocks', label: 'Тетріс', emoji: '🧱' },
                  { id: 'brick-breaker', label: 'Арканоїд', emoji: '🏓' },
                  { id: 'slingshot', label: 'Рогатка', emoji: '🎯' },
                ] as const
              ).map((item) => {
                const active = engineFilter === item.id;
                const count = ALL_500_GAMES.filter((g) => g.engine === item.id).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playSoftTap(chimesEnabled);
                      setCategory('all');
                      setSubGroup('all');
                      setEngineFilter(active ? 'all' : item.id);
                      setPage(1);
                    }}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition-colors ${
                      active
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
                    }`}
                  >
                    <span aria-hidden="true">{item.emoji}</span>
                    <span>{item.label}</span>
                    <span className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${active ? 'bg-slate-950/15 text-slate-950' : 'bg-white/15 text-amber-300'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search + Difficulty + Mechanic + Topic Filter Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={`Пошук за назвою, темою, грою або № (1–${ALL_500_GAMES.length})...`}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0057B7] focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setPage(1);
                    }}
                    aria-label="Очистити пошук"
                    className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Difficulty filter buttons */}
                <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap(chimesEnabled);
                      setDifficultyFilter('all');
                      setPage(1);
                    }}
                    className={`min-h-[34px] rounded-lg px-2.5 text-xs font-bold ${
                      difficultyFilter === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    Усі рівні
                  </button>
                  {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        playSoftTap(chimesEnabled);
                        setDifficultyFilter(lvl);
                        setPage(1);
                      }}
                      className={`min-h-[34px] rounded-lg px-2.5 text-xs font-bold ${
                        difficultyFilter === lvl
                          ? 'bg-[#0057B7] text-white'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      {DIFFICULTY_META[lvl].stars}
                    </button>
                  ))}
                </div>

                {/* Engine/mechanic selector */}
                <select
                  aria-label="Фільтр за типом гри"
                  value={engineFilter}
                  onChange={(e) => {
                    playSoftTap(chimesEnabled);
                    setEngineFilter(e.target.value as GameEngine | 'all');
                    setPage(1);
                  }}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 focus:border-[#0057B7] focus:bg-white focus:outline-none"
                >
                  <option value="all">Усі механіки ({availableEngines.length})</option>
                  {availableEngines.map((eng) => (
                    <option key={eng.engineId} value={eng.engineId}>
                      {eng.meta.emoji} {eng.meta.label} ({eng.count})
                    </option>
                  ))}
                </select>

                <span className="text-xs font-bold text-slate-600 tabular-nums whitespace-nowrap pl-1">
                  Знайдено: <span className="text-[#0057B7]">{filteredGames.length}</span>
                </span>
              </div>
            </div>

            {/* Curriculum Topic (Sub-group) filter chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectSubGroup('all')}
                className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                  subGroup === 'all'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Усі теми ({categoryGames.length})
              </button>
              {subGroups.map((sg) => {
                const isSelected = subGroup === sg.name;
                return (
                  <button
                    key={sg.name}
                    type="button"
                    onClick={() => handleSelectSubGroup(sg.name)}
                    className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border-[#0057B7] bg-blue-50 text-[#0057B7]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {sg.name} ({sg.count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Games Grid (24 per page for fast tablet/phone rendering) */}
          {pageGames.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <Sparkles className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">
                За обраними фільтрами ігор не знайдено.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setSubGroup('all');
                  setDifficultyFilter('all');
                  setEngineFilter('all');
                  setSearchQuery('');
                  setPage(1);
                }}
                className="inline-flex min-h-[42px] items-center rounded-xl bg-[#0057B7] px-4 text-xs font-bold text-white"
              >
                Скинути фільтри · Усі {ALL_500_GAMES.length} ігор
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {pageGames.map((game) => {
                const isDone = completedIds.includes(game.id);
                const engMeta = GAME_ENGINE_META[game.engine];
                const diffMeta = DIFFICULTY_META[game.difficulty];
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      playSoftTap(chimesEnabled);
                      onSelectGame(game.id);
                    }}
                    className={`flex min-h-[112px] items-center gap-4 rounded-2xl border bg-white p-4 text-left transition-all active:scale-[0.98] ${game.cardBorder}`}
                  >
                    <span
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl ${game.iconBg}`}
                      aria-hidden="true"
                    >
                      {game.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-slate-500 tabular-nums truncate">
                          №{game.number} · {game.subGroup}
                        </span>
                        {isDone ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Пройдено
                          </span>
                        ) : (
                          <span className={`shrink-0 ${diffMeta.badgeClass}`}>
                            {diffMeta.stars}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-0.5 font-display text-base font-bold text-slate-900 truncate">
                        {game.title}
                      </h2>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                        {game.shortDesc}
                      </p>
                      <div className="mt-1.5 text-[11px] font-semibold text-slate-400 truncate">
                        {engMeta.emoji} {engMeta.label} · {game.location}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  playSoftTap(chimesEnabled);
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Попередня
              </button>

              <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                <span className="text-xs font-bold text-slate-600">
                  Сторінка {safePage} з {totalPages}
                </span>
                <span className="hidden sm:inline text-xs text-slate-400">
                  · Ігри {(safePage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(safePage * ITEMS_PER_PAGE, filteredGames.length)}
                </span>
              </div>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  playSoftTap(chimesEnabled);
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0057B7] px-4 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-40"
              >
                Наступна
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ACTIVE GAME PLAYER */}
      {activeGame && (
        <div className="space-y-4">
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-blue-50/50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-700">
            <span>
              Тема: <strong className="text-[#0057B7]">{activeGame.subGroup}</strong>
            </span>
            <span>{activeGame.shortDesc}</span>
          </div>

          <ParameterizedGamePlayer
            game={activeGame}
            chimesEnabled={chimesEnabled}
            onRewardStar={handleGameRewardAndVictory}
            onMarkCompleted={markCompleted}
          />

          {/* Bottom-only Victory Banner with Next Game action */}
          {gameVictory?.gameId === activeGame.id && (
            <div className="mx-auto max-w-2xl rounded-3xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Перемога! Ти впоралася, Ніко!
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Молодець, Ніко! Отримано +{gameVictory.stars} ★
                  </h2>
                  <p className="text-xs font-semibold text-slate-600">
                    {currentRank.emoji} Звання: {currentRank.title} · Пройдено ігор: {completedIds.length}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap(chimesEnabled);
                      onSelectGame(null);
                    }}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    До списку
                  </button>
                  <button
                    type="button"
                    onClick={handleNextGame}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 shadow-sm"
                  >
                    Наступна гра
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
