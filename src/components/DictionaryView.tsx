import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Search, Trash2, Volume2 } from 'lucide-react';
import { DICTIONARY_ENTRIES } from '../data/curriculum';
import { DictionaryCategory, DictionaryEntry } from '../types';
import { playSoftTap, playSuccessChime } from '../utils/soundEffects';
import { speakText } from '../utils/speech';
import { HuntrixHeroAvatar } from './HuntrixTeam';

const WORDS_PER_PAGE = 24;

interface DictionaryViewProps {
  learnedWords: string[];
  customWords: DictionaryEntry[];
  chimesEnabled: boolean;
  onToggleLearned: (wordId: string) => void;
  onSaveCustomWords: (words: DictionaryEntry[]) => void;
}

const CATEGORIES: Array<'Усі' | DictionaryCategory> = [
  'Усі',
  'Кольори',
  'Числа',
  'Тварини',
  'Природа',
  'Школа',
  'Сім’я',
  'Їжа',
  'Україна і світ',
];

const CATEGORY_EMOJI: Record<'Усі' | DictionaryCategory, string> = {
  Усі: '📚',
  Кольори: '🎨',
  Числа: '🔢',
  Тварини: '🦊',
  Природа: '🌿',
  Школа: '🏫',
  'Сім’я': '👨‍👩‍👧',
  Їжа: '🍎',
  'Україна і світ': '🇺🇦',
};

export function DictionaryView({
  learnedWords,
  customWords,
  chimesEnabled,
  onToggleLearned,
  onSaveCustomWords,
}: DictionaryViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Усі' | DictionaryCategory>('Усі');
  const [page, setPage] = useState(1);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newWord, setNewWord] = useState('');
  const [newSyllables, setNewSyllables] = useState('');
  const [newEnglish, setNewEnglish] = useState('');
  const [newEmoji, setNewEmoji] = useState('📘');
  const [newCategory, setNewCategory] = useState<DictionaryCategory>('Школа');
  const [newHint, setNewHint] = useState('');
  const [newExample, setNewExample] = useState('');

  const allEntries = useMemo(() => [...DICTIONARY_ENTRIES, ...customWords], [customWords]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { Усі: allEntries.length };
    for (const item of allEntries) {
      map[item.category] = (map[item.category] ?? 0) + 1;
    }
    return map;
  }, [allEntries]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return allEntries.filter((entry) => {
      const matchesCategory = category === 'Усі' || entry.category === category;
      const matchesQuery =
        normalized.length === 0 ||
        entry.word.toLowerCase().includes(normalized) ||
        entry.english.toLowerCase().includes(normalized) ||
        entry.syllables.toLowerCase().includes(normalized) ||
        entry.hint.toLowerCase().includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [allEntries, category, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / WORDS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageEntries = useMemo(() => {
    const start = (safePage - 1) * WORDS_PER_PAGE;
    return filtered.slice(start, start + WORDS_PER_PAGE);
  }, [filtered, safePage]);

  const handleAddWord = () => {
    if (!newWord.trim()) return;
    const entry: DictionaryEntry = {
      id: `cw-${Date.now()}`,
      word: newWord.trim(),
      syllables: newSyllables.trim() || newWord.trim().toLowerCase(),
      stressedWord: newWord.trim(),
      english: newEnglish.trim() || '—',
      emoji: newEmoji.trim() || '📘',
      category: newCategory,
      example: newExample.trim() || `Слово «${newWord.trim()}» зі словничка 1-Г класу.`,
      hint: newHint.trim() || 'Додано вчителем або батьками.',
    };
    onSaveCustomWords([...customWords, entry]);
    setNewWord('');
    setNewSyllables('');
    setNewEnglish('');
    setNewHint('');
    setNewExample('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-[#121633] via-[#1C2352] to-[#2B1B4A] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <HuntrixHeroAvatar heroId="zoey" sizeClass="h-16 w-16 sm:h-20 sm:w-20" />
            <div>
              <div className="text-xs font-bold text-teal-300">
                HUNTR/X Словник Зої · Укр. мова та English
              </div>
              <h1 className="mt-0.5 font-display text-2xl font-bold text-white sm:text-3xl">
                Ілюстрований словничок Ніки
              </h1>
              <p className="mt-1 text-sm text-indigo-200 tabular-nums">
                Усі кольори, числа, тварини, природа, школа, їжа та Україна · Ніка вивчила{' '}
                <strong className="text-amber-300">{learnedWords.length}</strong> із {allEntries.length} слів
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative block w-full sm:w-64">
              <span className="sr-only">Пошук у словничку</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-indigo-200"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Пошук (укр або English)..."
                className="min-h-[44px] w-full rounded-xl border border-white/20 bg-white/10 pr-4 pl-10 text-sm text-white placeholder:text-indigo-200 focus:border-amber-300 focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Додати слово
            </button>
          </div>
        </div>
      </div>

      {showAddForm && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Додати нове слово або картинку до словничка
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="Слово українською"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <input
              type="text"
              value={newSyllables}
              onChange={(e) => setNewSyllables(e.target.value)}
              placeholder="По складах (напр. шко-ла)"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <input
              type="text"
              value={newEnglish}
              onChange={(e) => setNewEnglish(e.target.value)}
              placeholder="Переклад англійською"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <input
              type="text"
              value={newEmoji}
              onChange={(e) => setNewEmoji(e.target.value)}
              placeholder="Картинка (емодзі)"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as DictionaryCategory)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              {CATEGORIES.filter((c) => c !== 'Усі').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newHint}
              onChange={(e) => setNewHint(e.target.value)}
              placeholder="Пояснення для дитини"
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newExample}
              onChange={(e) => setNewExample(e.target.value)}
              placeholder="Приклад речення..."
              className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <button
              type="button"
              onClick={handleAddWord}
              className="min-h-[42px] rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white"
            >
              Зберегти слово
            </button>
          </div>
        </div>
      )}

      {/* Spacious Category Grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {CATEGORIES.map((cat) => {
          const isActive = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                playSoftTap(chimesEnabled);
                setCategory(cat);
                setPage(1);
              }}
              className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                isActive
                  ? 'border-[#0057B7] bg-[#0057B7] text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <span aria-hidden="true">{CATEGORY_EMOJI[cat]}</span>
                <span className="truncate">{cat}</span>
              </span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {categoryCounts[cat] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          За запитом «{query}» слів не знайдено. Спробуйте очистити пошук або вибрати категорію «Усі».
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pageEntries.map((entry) => {
            const isLearned = learnedWords.includes(entry.id);
            const isCustom = entry.id.startsWith('cw-');
            return (
              <article
                key={entry.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 transition-colors hover:border-blue-200"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#0057B7]">{entry.category}</span>
                    <span className="font-mono font-semibold text-slate-600">EN: {entry.english}</span>
                  </div>

                  <div className="flex items-center gap-4">
                    {entry.colorHex ? (
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 shadow-inner"
                        style={{ backgroundColor: entry.colorHex }}
                        aria-hidden="true"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-3xl">
                        {entry.emoji}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="font-display text-2xl font-bold text-slate-900 truncate">
                        {entry.stressedWord}
                      </h2>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-[#0057B7]">
                        Склади: {entry.syllables}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700">{entry.hint}</p>
                  <p className="border-t border-slate-100 pt-2 text-xs italic text-slate-500">
                    «{entry.example}»
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap(chimesEnabled);
                      speakText(`${entry.word}. ${entry.hint}. ${entry.example}`, 'uk-UA');
                    }}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Volume2 className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
                    УКР
                  </button>
                  {entry.english && entry.english !== '—' && (
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap(chimesEnabled);
                        speakText(entry.english, 'en-US');
                      }}
                      title={`Вимовити англійською: ${entry.english}`}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      EN
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!isLearned) playSuccessChime(chimesEnabled);
                      onToggleLearned(entry.id);
                    }}
                    className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      isLearned
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {isLearned ? 'Вивчено' : 'Знаю'}
                  </button>
                  {isCustom && (
                    <button
                      type="button"
                      onClick={() =>
                        onSaveCustomWords(customWords.filter((w) => w.id !== entry.id))
                      }
                      aria-label="Видалити слово"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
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
            <span className="text-xs font-bold text-slate-600 tabular-nums">
              Сторінка {safePage} з {totalPages} · Слова {(safePage - 1) * WORDS_PER_PAGE + 1}–
              {Math.min(safePage * WORDS_PER_PAGE, filtered.length)} з {filtered.length}
            </span>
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
        </>
      )}
    </div>
  );
}
