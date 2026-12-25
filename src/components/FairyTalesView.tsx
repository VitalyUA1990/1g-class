import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookHeart,
  BookOpen,
  CheckCircle2,
  Heart,
  Search,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { FAIRY_TALES_30 } from '../data/fairyTales30';
import { FairyTale, FairyTalesState } from '../types';
import {
  playGentleRetryChime,
  playSoftTap,
  playSuccessChime,
  playVictoryFanfare,
} from '../utils/soundEffects';
import { speakText, stopSpeaking } from '../utils/speech';
import { HuntrixHeroAvatar } from './HuntrixTeam';

interface FairyTalesViewProps {
  state: FairyTalesState;
  chimesEnabled: boolean;
  backSignal?: number;
  onTaleOpenChange?: (isOpen: boolean) => void;
  onUpdateState: (next: FairyTalesState) => void;
  onRewardStar: (stars: number, points?: number) => void;
}

type TaleFilter =
  | 'all'
  | 'Казки про тварин'
  | 'Чарівні казки'
  | 'Побутові та мудрі казки'
  | 'favorites'
  | 'unread';

function TaleSceneIllustration({ tale }: { tale: FairyTale }) {
  const palette: Record<
    FairyTale['sceneTheme'],
    { sky: string; hill1: string; hill2: string; accent: string }
  > = {
    forest: { sky: '#E0F2FE', hill1: '#86EFAC', hill2: '#4ADE80', accent: '#15803D' },
    hut: { sky: '#FEF3C7', hill1: '#FDE68A', hill2: '#86EFAC', accent: '#B45309' },
    river: { sky: '#DBEAFE', hill1: '#93C5FD', hill2: '#6EE7B7', accent: '#0369A1' },
    castle: { sky: '#EDE9FE', hill1: '#C4B5FD', hill2: '#A7F3D0', accent: '#6D28D9' },
    meadow: { sky: '#FEF9C3', hill1: '#BBF7D0', hill2: '#86EFAC', accent: '#059669' },
    winter: { sky: '#E0F2FE', hill1: '#F1F5F9', hill2: '#E2E8F0', accent: '#0284C7' },
  };
  const p = palette[tale.sceneTheme];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <svg viewBox="0 0 360 140" className="h-36 w-full" aria-hidden="true">
        <rect width="360" height="140" fill={p.sky} />
        <circle cx="305" cy="34" r="18" fill="#FBBF24" opacity="0.85" />
        <circle cx="72" cy="30" r="14" fill="#FFFFFF" opacity="0.8" />
        <circle cx="92" cy="30" r="18" fill="#FFFFFF" opacity="0.8" />
        <circle cx="114" cy="32" r="13" fill="#FFFFFF" opacity="0.8" />
        <path d="M0 102 Q90 70 180 98 T360 92 L360 140 L0 140 Z" fill={p.hill1} />
        <path d="M0 118 Q110 92 230 114 T360 108 L360 140 L0 140 Z" fill={p.hill2} />
        {tale.sceneTheme === 'forest' && (
          <g fill={p.accent} opacity="0.85">
            <polygon points="48,108 62,62 76,108" />
            <polygon points="300,104 316,58 332,104" />
          </g>
        )}
        {tale.sceneTheme === 'hut' && (
          <g>
            <rect x="38" y="72" width="44" height="32" rx="4" fill="#F59E0B" />
            <polygon points="32,74 60,50 88,74" fill="#B45309" />
            <rect x="54" y="84" width="12" height="20" fill="#78350F" />
          </g>
        )}
        {tale.sceneTheme === 'castle' && (
          <g fill={p.accent} opacity="0.75">
            <rect x="26" y="64" width="22" height="44" rx="2" />
            <polygon points="23,64 37,42 51,64" />
            <rect x="54" y="74" width="28" height="34" rx="2" />
          </g>
        )}
        {tale.sceneTheme === 'winter' && (
          <g fill="#FFFFFF">
            <circle cx="140" cy="40" r="3" />
            <circle cx="210" cy="25" r="3.5" />
            <circle cx="255" cy="52" r="2.5" />
            <circle cx="48" cy="58" r="3" />
          </g>
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-6">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/90 text-4xl shadow-md">
          {tale.mainHeroEmoji}
        </span>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/85 text-2xl shadow-sm">
          {tale.secondaryEmoji}
        </span>
      </div>
    </div>
  );
}

export function FairyTalesView({
  state,
  chimesEnabled,
  backSignal = 0,
  onTaleOpenChange,
  onUpdateState,
  onRewardStar,
}: FairyTalesViewProps) {
  const [filter, setFilter] = useState<TaleFilter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [activeTaleId, setActiveTaleId] = useState<string | null>(null);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [readingAudio, setReadingAudio] = useState(false);
  const TALES_PER_PAGE = 24;

  const lastBackRef = useRef(backSignal);

  useEffect(() => {
    onTaleOpenChange?.(activeTaleId !== null);
  }, [activeTaleId, onTaleOpenChange]);

  useEffect(() => {
    if (backSignal > lastBackRef.current) {
      lastBackRef.current = backSignal;
      if (activeTaleId !== null) {
        stopSpeaking();
        setReadingAudio(false);
        setActiveTaleId(null);
      }
    }
  }, [backSignal, activeTaleId]);

  const activeTale = useMemo(
    () => (activeTaleId ? FAIRY_TALES_30.find((t) => t.id === activeTaleId) ?? null : null),
    [activeTaleId]
  );

  const filteredTales = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAIRY_TALES_30.filter((tale) => {
      if (filter === 'favorites' && !state.favoriteTaleIds.includes(tale.id)) return false;
      if (filter === 'unread' && state.readTaleIds.includes(tale.id)) return false;
      if (
        filter !== 'all' &&
        filter !== 'favorites' &&
        filter !== 'unread' &&
        tale.category !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tale.title.toLowerCase().includes(q) ||
        tale.category.toLowerCase().includes(q) ||
        (tale.origin?.toLowerCase().includes(q) ?? false) ||
        String(tale.number) === q
      );
    });
  }, [filter, query, state.favoriteTaleIds, state.readTaleIds]);

  const totalPages = Math.max(1, Math.ceil(filteredTales.length / TALES_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageTales = useMemo(
    () => filteredTales.slice((safePage - 1) * TALES_PER_PAGE, safePage * TALES_PER_PAGE),
    [filteredTales, safePage]
  );

  const openTale = (id: string) => {
    playSoftTap(chimesEnabled);
    stopSpeaking();
    setReadingAudio(false);
    setPickedOption(null);
    setActiveTaleId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleFavorite = (id: string) => {
    playSoftTap(chimesEnabled);
    const exists = state.favoriteTaleIds.includes(id);
    onUpdateState({
      ...state,
      favoriteTaleIds: exists
        ? state.favoriteTaleIds.filter((x) => x !== id)
        : [...state.favoriteTaleIds, id],
    });
  };

  const toggleBookmark = (taleId: string, paragraphIndex: number) => {
    playSuccessChime(chimesEnabled);
    const current = state.bookmarks[taleId];
    const nextBookmarks = { ...state.bookmarks };
    if (current === paragraphIndex) {
      delete nextBookmarks[taleId];
    } else {
      nextBookmarks[taleId] = paragraphIndex;
    }
    onUpdateState({
      ...state,
      bookmarks: nextBookmarks,
    });
  };

  const markAsRead = (taleId: string) => {
    if (state.readTaleIds.includes(taleId)) return;
    playVictoryFanfare(chimesEnabled);
    onUpdateState({
      ...state,
      readTaleIds: [...state.readTaleIds, taleId],
    });
    onRewardStar(2, 15);
  };

  const handleReadFullTale = (tale: FairyTale) => {
    if (readingAudio) {
      stopSpeaking();
      setReadingAudio(false);
      return;
    }
    setReadingAudio(true);
    const text = `Казка ${tale.title} для Ніки. ${tale.paragraphs.join(' ')} Мораль казки: ${tale.moral}`;
    speakText(text, 'uk-UA');
  };

  const fontSizeClass =
    state.fontSize === 'xl'
      ? 'text-xl leading-relaxed'
      : state.fontSize === 'lg'
        ? 'text-lg leading-relaxed'
        : 'text-base leading-relaxed';

  // READER VIEW
  if (activeTale) {
    const isRead = state.readTaleIds.includes(activeTale.id);
    const isFav = state.favoriteTaleIds.includes(activeTale.id);
    const bookmarkIdx = state.bookmarks[activeTale.id];
    const activeIndex = FAIRY_TALES_30.findIndex((t) => t.id === activeTale.id);
    const nextTale = FAIRY_TALES_30[(activeIndex + 1) % FAIRY_TALES_30.length];

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setReadingAudio(false);
              setActiveTaleId(null);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Усі {FAIRY_TALES_30.length} казок
          </button>

          {/* Font Size & Favorite Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1">
              {(
                [
                  { id: 'md' as const, label: 'А' },
                  { id: 'lg' as const, label: 'А+' },
                  { id: 'xl' as const, label: 'А++' },
                ] as const
              ).map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => onUpdateState({ ...state, fontSize: sz.id })}
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs font-extrabold ${
                    state.fontSize === sz.id
                      ? 'bg-[#0057B7] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => toggleFavorite(activeTale.id)}
              aria-label="Додати в улюблені казки"
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                isFav
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
              {isFav ? 'Улюблена' : 'В улюблені'}
            </button>
          </div>
        </div>

        {/* Tale Header & Illustration */}
        <article className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#0057B7]">
              <span>Казка №{activeTale.number}</span>
              <span aria-hidden="true">·</span>
              <span>{activeTale.origin ?? 'Українська народна'}</span>
              <span aria-hidden="true">·</span>
              <span>{activeTale.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeTale.readingMinutes} хв читання</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {activeTale.title}
            </h1>
          </div>

          <TaleSceneIllustration tale={activeTale} />

          {/* Audio Controls + Bookmark Jump */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5">
            <button
              type="button"
              onClick={() => handleReadFullTale(activeTale)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-bold text-white ${
                readingAudio ? 'bg-slate-900' : 'bg-[#0057B7] hover:bg-blue-800'
              }`}
            >
              {readingAudio ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
                  Зупинити читання
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Прочитати казку Ніці вголос
                </>
              )}
            </button>

            {typeof bookmarkIdx === 'number' && (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                <Bookmark className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                Закладка на абзаці {bookmarkIdx + 1}
              </div>
            )}
          </div>

          {/* Story Paragraphs with Bookmark & Audio per paragraph */}
          <div className="space-y-4">
            {activeTale.paragraphs.map((para, idx) => {
              const isBookmarked = bookmarkIdx === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border p-4 transition-colors ${
                    isBookmarked
                      ? 'border-amber-400 bg-amber-50/70'
                      : 'border-slate-100 bg-slate-50/50'
                  }`}
                >
                  <p className={`text-slate-900 ${fontSizeClass}`}>{para}</p>
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-400">
                      Частина {idx + 1} з {activeTale.paragraphs.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => speakText(para, 'uk-UA')}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#0057B7]" aria-hidden="true" />
                        Послухати
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(activeTale.id, idx)}
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-xs font-bold ${
                          isBookmarked
                            ? 'border-amber-400 bg-amber-400 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        {isBookmarked ? 'Закладка ✓' : 'Закладка'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Moral */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 space-y-1">
            <div className="text-xs font-bold text-amber-900">Мудрість казки для Ніки:</div>
            <p className="text-sm font-bold text-slate-900">{activeTale.moral}</p>
          </div>

          {/* Nika's Question after reading */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0057B7]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Запитання від Мудрика для Ніки
            </div>
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
              {activeTale.nikaQuestion.prompt}
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {activeTale.nikaQuestion.options.map((opt, idx) => {
                const isSelected = pickedOption === idx;
                const isRight = idx === activeTale.nikaQuestion.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setPickedOption(idx);
                      if (isRight) {
                        markAsRead(activeTale.id);
                      } else {
                        playGentleRetryChime(chimesEnabled);
                      }
                    }}
                    className={`min-h-[46px] rounded-xl border-2 px-3 py-2 text-xs sm:text-sm font-bold transition-colors ${
                      isSelected
                        ? isRight
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                          : 'border-rose-500 bg-rose-50 text-rose-900'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-[#0057B7]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {pickedOption === activeTale.nikaQuestion.correctIndex && (
              <div className="text-xs font-bold text-emerald-700">
                Молодець, Ніко! Ти уважно прочитала казку і дала правильну відповідь!
              </div>
            )}
          </div>

          {/* Complete & Next Tale Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => markAsRead(activeTale.id)}
              className={`inline-flex min-h-[46px] items-center gap-2 rounded-2xl px-5 text-xs sm:text-sm font-bold ${
                isRead
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {isRead ? 'Казку прочитано (+2 ★)' : 'Позначити як прочитану (+2 ★)'}
            </button>

            <button
              type="button"
              onClick={() => openTale(nextTale.id)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#0057B7] px-5 text-xs sm:text-sm font-bold text-white hover:bg-blue-800"
            >
              Наступна казка: {nextTale.title}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </article>
      </div>
    );
  }

  // LIBRARY GRID VIEW
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-[#121633] via-[#1C2352] to-[#2B1B4A] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <HuntrixHeroAvatar heroId="rumi" sizeClass="h-16 w-16 sm:h-20 sm:w-20" />
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
                <BookHeart className="h-4 w-4" aria-hidden="true" />
                Казкова читальня Румі (HUNTR/X) · 100% офлайн
              </div>
              <h1 className="mt-0.5 font-display text-2xl font-bold text-white sm:text-3xl">
                {FAIRY_TALES_30.length} народних та класичних казок для Ніки
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-indigo-200 tabular-nums">
                <span>
                  Прочитано: <strong className="text-amber-300">{state.readTaleIds.length}</strong> з{' '}
                  {FAIRY_TALES_30.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>Улюблених: {state.favoriteTaleIds.length}</span>
                <span aria-hidden="true">·</span>
                <span>Із закладками: {Object.keys(state.bookmarks).length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={`Пошук казки за назвою, автором (Грімм, Андерсен...) або номером (1–${FAIRY_TALES_30.length})...`}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0057B7] focus:bg-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setPage(1);
              }}
              aria-label="Очистити пошук"
              className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all' as const, label: `Усі (${FAIRY_TALES_30.length})` },
              { id: 'Казки про тварин' as const, label: 'Про тварин' },
              { id: 'Чарівні казки' as const, label: 'Чарівні' },
              { id: 'Побутові та мудрі казки' as const, label: 'Мудрі та побутові' },
              { id: 'favorites' as const, label: `Улюблені (${state.favoriteTaleIds.length})` },
              { id: 'unread' as const, label: 'Ще не прочитані' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playSoftTap(chimesEnabled);
                setFilter(tab.id);
                setPage(1);
              }}
              className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                filter === tab.id
                  ? 'border-[#0057B7] bg-[#0057B7] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tales Grid */}
      {filteredTales.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <BookOpen className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700">
            За цим фільтром казок не знайдено.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pageTales.map((tale) => {
              const isRead = state.readTaleIds.includes(tale.id);
              const isFav = state.favoriteTaleIds.includes(tale.id);
              const hasBookmark = typeof state.bookmarks[tale.id] === 'number';
              return (
                <button
                  key={tale.id}
                  type="button"
                  onClick={() => openTale(tale.id)}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-[#0057B7] active:scale-[0.99]"
                >
                  <div className="space-y-3">
                    <TaleSceneIllustration tale={tale} />
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-slate-500 truncate">
                          №{tale.number} · {tale.origin ?? 'Українська народна'}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {hasBookmark && (
                            <Bookmark className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          )}
                          {isFav && <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />}
                          {isRead && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                        </div>
                      </div>
                      <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                        {tale.title}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {tale.paragraphs[0]}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-bold text-[#0057B7]">
                    <span>{isRead ? 'Прочитано · Відкрити знову' : 'Читати казку'}</span>
                    <span>{tale.readingMinutes} хв</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 disabled:opacity-40 hover:bg-slate-50"
              >
                ← Попередня
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setPage(num);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`min-h-[42px] min-w-[42px] rounded-xl font-mono text-xs font-extrabold ${
                    num === safePage
                      ? 'bg-[#0057B7] text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 disabled:opacity-40 hover:bg-slate-50"
              >
                Наступна →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
