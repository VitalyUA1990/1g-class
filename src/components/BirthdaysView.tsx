import { useState } from 'react';
import { Cake, Edit3, Plus, RotateCcw, Trash2, Upload, Volume2 } from 'lucide-react';
import { DEFAULT_BIRTHDAYS } from '../data/scheduleAndCalendar';
import { BirthdayEntry } from '../types';
import {
  formatBirthdayDateUk,
  getDaysUntilBirthday,
  getWeekdayNameForNextBirthday,
  isBirthdayInWeek,
  MONTHS_UK_GENITIVE,
  MONTHS_UK_NOMINATIVE,
  sortBirthdaysByUpcoming,
} from '../utils/birthdays';
import { playSuccessChime, playVictoryFanfare } from '../utils/soundEffects';
import { speakText } from '../utils/speech';

interface BirthdaysViewProps {
  birthdays: BirthdayEntry[];
  chimesEnabled: boolean;
  onSaveBirthdays: (next: BirthdayEntry[]) => void;
}

function getMaxDaysInMonth(month: number): number {
  if (month === 2) return 29;
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function parseBulkLines(raw: string): BirthdayEntry[] {
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const created: BirthdayEntry[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const numericMatch = line.match(/^(.*?)[—\-–,\s]+(\d{1,2})[./](\d{1,2})(?:[./]\d{2,4})?$/);
    if (numericMatch) {
      const name = numericMatch[1].trim();
      const day = Math.min(31, Math.max(1, Number(numericMatch[2])));
      const month = Math.min(12, Math.max(1, Number(numericMatch[3])));
      if (name) {
        created.push({
          id: `bday-bulk-${Date.now()}-${i}`,
          name,
          role: 'student',
          month,
          day: Math.min(day, getMaxDaysInMonth(month)),
        });
        continue;
      }
    }

    const lower = line.toLowerCase();
    for (let mIdx = 0; mIdx < MONTHS_UK_GENITIVE.length; mIdx++) {
      const mWord = MONTHS_UK_GENITIVE[mIdx];
      const textMatch = lower.match(new RegExp(`^(.*?)[—\\-–,\\s]+(\\d{1,2})\\s+${mWord}`));
      if (textMatch) {
        const rawName = line.slice(0, textMatch[1].length).trim();
        const day = Math.min(getMaxDaysInMonth(mIdx + 1), Math.max(1, Number(textMatch[2])));
        if (rawName) {
          created.push({
            id: `bday-bulk-${Date.now()}-${i}`,
            name: rawName,
            role: 'student',
            month: mIdx + 1,
            day,
          });
        }
        break;
      }
    }
  }
  return created;
}

export function BirthdaysView({
  birthdays,
  chimesEnabled,
  onSaveBirthdays,
}: BirthdaysViewProps) {
  const [filterMode, setFilterMode] = useState<'monthly' | 'upcoming' | 'week'>('monthly');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [roleInput, setRoleInput] = useState<'student' | 'teacher'>('student');
  const [monthInput, setMonthInput] = useState(new Date().getMonth() + 1);
  const [dayInput, setDayInput] = useState(new Date().getDate());
  const [wishInput, setWishInput] = useState('');
  const [bulkText, setBulkText] = useState('');

  const now = new Date();
  const sorted = sortBirthdaysByUpcoming(birthdays, now);
  const thisWeekBirthdays = sorted.filter((b) => isBirthdayInWeek(b.month, b.day, now));

  const resetForm = () => {
    setEditingId(null);
    setNameInput('');
    setRoleInput('student');
    setMonthInput(now.getMonth() + 1);
    setDayInput(now.getDate());
    setWishInput('');
  };

  const handleSaveEntry = () => {
    const cleanName = nameInput.trim();
    if (!cleanName) return;
    const safeDay = Math.min(Math.max(1, dayInput), getMaxDaysInMonth(monthInput));

    if (editingId) {
      onSaveBirthdays(
        birthdays.map((b) =>
          b.id === editingId
            ? {
                ...b,
                name: cleanName,
                role: roleInput,
                month: monthInput,
                day: safeDay,
                wish: wishInput.trim() || undefined,
              }
            : b
        )
      );
    } else {
      const entry: BirthdayEntry = {
        id: `bday-${Date.now()}`,
        name: cleanName,
        role: roleInput,
        month: monthInput,
        day: safeDay,
        wish: wishInput.trim() || undefined,
      };
      onSaveBirthdays([...birthdays, entry]);
    }

    playSuccessChime(chimesEnabled);
    resetForm();
    setShowAddForm(false);
  };

  const handleStartEdit = (entry: BirthdayEntry) => {
    setEditingId(entry.id);
    setNameInput(entry.name);
    setRoleInput(entry.role);
    setMonthInput(entry.month);
    setDayInput(entry.day);
    setWishInput(entry.wish ?? '');
    setShowAddForm(true);
    setShowBulkImport(false);
  };

  const handleBulkImport = () => {
    const parsed = parseBulkLines(bulkText);
    if (parsed.length === 0) return;
    onSaveBirthdays([...birthdays, ...parsed]);
    playVictoryFanfare(chimesEnabled);
    setBulkText('');
    setShowBulkImport(false);
  };

  const handleSpeakGreeting = (entry: BirthdayEntry) => {
    playVictoryFanfare(chimesEnabled);
    const wishText =
      entry.wish ||
      'Бажаємо радості, вірних друзів, яскравих відкриттів та гарних успіхів у першому класі!';
    speakText(
      `З днем народження, ${entry.name}! Увесь перший Г клас та Ліцей номер шість щиро вітають тебе! ${wishText}`,
      'uk-UA'
    );
  };

  const formatCountdown = (days: number): string => {
    if (days === 0) return 'Сьогодні свято!';
    if (days === 1) return 'Завтра';
    return `Через ${days} дн.`;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Дні народження 1-Г класу
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Іменинники цього тижня та календар класу по місяцях · Усього: {birthdays.length}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSaveBirthdays(DEFAULT_BIRTHDAYS)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Список 1-Г
          </button>
          <button
            type="button"
            onClick={() => {
              setShowBulkImport((v) => !v);
              setShowAddForm(false);
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
            Додати списком
          </button>
          <button
            type="button"
            onClick={() => {
              if (showAddForm && editingId) {
                resetForm();
              } else {
                setShowAddForm((v) => !v);
                resetForm();
              }
              setShowBulkImport(false);
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0057B7] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Додати іменинника
          </button>
        </div>
      </div>

      {/* Add / Edit Single Form */}
      {showAddForm && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            {editingId ? 'Редагувати дані іменинника' : 'Додати день народження учня або вчителя'}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Ім’я та прізвище"
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <select
              value={roleInput}
              onChange={(e) => setRoleInput(e.target.value as 'student' | 'teacher')}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="student">Учень / учениця 1-Г</option>
              <option value="teacher">Класний керівник / вчитель</option>
            </select>
            <select
              value={monthInput}
              onChange={(e) => {
                const nextMonth = Number(e.target.value);
                setMonthInput(nextMonth);
                setDayInput((d) => Math.min(d, getMaxDaysInMonth(nextMonth)));
              }}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              {MONTHS_UK_NOMINATIVE.map((mName, idx) => (
                <option key={mName} value={idx + 1}>
                  {mName}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={getMaxDaysInMonth(monthInput)}
              value={dayInput}
              onChange={(e) => setDayInput(Number(e.target.value))}
              placeholder="Число"
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm tabular-nums"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={wishInput}
              onChange={(e) => setWishInput(e.target.value)}
              placeholder="Побажання для привітання (необов’язково)"
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveEntry}
                className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                {editingId ? 'Оновити' : 'Зберегти'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowAddForm(false);
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700"
              >
                Скасувати
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Import Form */}
      {showBulkImport && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Швидке додавання списку класу
          </h2>
          <p className="text-xs text-slate-700">
            Вставте по одному учню в рядок у форматі «Ім’я - ДД.ММ» або «Ім’я - ДД місяця».
          </p>
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={'Софійка Мельник - 15.12\nАртем Коваль - 03.05'}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleBulkImport}
              className="min-h-[42px] rounded-xl bg-[#0057B7] px-5 text-xs font-bold text-white hover:bg-blue-800"
            >
              Додати всіх зі списку
            </button>
            <button
              type="button"
              onClick={() => setShowBulkImport(false)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700"
            >
              Закрити
            </button>
          </div>
        </div>
      )}

      {/* This Week's Birthdays Spotlight */}
      <section className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-blue-50/40 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cake className="h-6 w-6 text-amber-600" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-slate-900">
              Дні народження цього тижня
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            Іменинників: {thisWeekBirthdays.length}
          </span>
        </div>

        {thisWeekBirthdays.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Цього тижня днів народження немає — найближчий іменинник:{' '}
            {sorted[0] ? (
              <span className="font-bold text-[#0057B7]">
                {sorted[0].name} ({formatBirthdayDateUk(sorted[0].month, sorted[0].day)})
              </span>
            ) : (
              '—'
            )}
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {thisWeekBirthdays.map((entry) => {
              const daysLeft = getDaysUntilBirthday(entry.month, entry.day, now);
              return (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between rounded-2xl border border-amber-300 bg-white p-5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-[#0057B7]">
                        {formatBirthdayDateUk(entry.month, entry.day)} ·{' '}
                        {getWeekdayNameForNextBirthday(entry.month, entry.day, now)}
                      </span>
                      <span className="text-amber-700">{formatCountdown(daysLeft)}</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900">{entry.name}</h3>
                    <p className="text-xs text-slate-600">
                      {entry.wish || 'Вітаємо зі святом від усього 1-Г класу!'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSpeakGreeting(entry)}
                    className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-900 hover:bg-amber-300"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Привітати голосом
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* View Mode Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setFilterMode('monthly')}
          className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
            filterMode === 'monthly' ? 'bg-white text-[#0057B7] shadow-sm' : 'text-slate-600'
          }`}
        >
          По місяцях (Січень–Грудень)
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('upcoming')}
          className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
            filterMode === 'upcoming' ? 'bg-white text-[#0057B7] shadow-sm' : 'text-slate-600'
          }`}
        >
          Найближчі ({sorted.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('week')}
          className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
            filterMode === 'week' ? 'bg-white text-[#0057B7] shadow-sm' : 'text-slate-600'
          }`}
        >
          Цей тиждень ({thisWeekBirthdays.length})
        </button>
      </div>

      {/* MONTHLY VIEW (All 12 Months) */}
      {filterMode === 'monthly' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MONTHS_UK_NOMINATIVE.map((monthTitle, idx) => {
            const monthNum = idx + 1;
            const monthItems = birthdays
              .filter((b) => b.month === monthNum)
              .sort((a, b) => a.day - b.day);
            const isCurrentMonth = now.getMonth() + 1 === monthNum;

            return (
              <section
                key={monthTitle}
                className={`rounded-2xl border p-5 ${
                  isCurrentMonth
                    ? 'border-[#0057B7] bg-blue-50/30'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <h3 className="font-display text-lg font-bold text-[#0057B7]">{monthTitle}</h3>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {monthItems.length > 0 ? monthItems.length : '0'}
                  </span>
                </div>

                {monthItems.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">Немає іменинників.</p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {monthItems.map((entry) => {
                      const inWeek = isBirthdayInWeek(entry.month, entry.day, now);
                      return (
                        <li
                          key={entry.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                            inWeek
                              ? 'border-amber-300 bg-amber-50'
                              : 'border-slate-100 bg-slate-50/70'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900">
                              <span className="font-mono text-xs text-[#0057B7] tabular-nums">
                                {pad2(entry.day)}.{pad2(entry.month)}
                              </span>{' '}
                              — {entry.name}
                            </div>
                            {entry.role === 'teacher' && (
                              <div className="text-[11px] font-semibold text-amber-800">
                                Класний керівник
                              </div>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSpeakGreeting(entry)}
                              aria-label={`Привітати ${entry.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0057B7] hover:bg-blue-50"
                            >
                              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(entry)}
                              aria-label={`Редагувати ${entry.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onSaveBirthdays(birthdays.filter((b) => b.id !== entry.id))
                              }
                              aria-label={`Видалити ${entry.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* UPCOMING OR WEEK CARDS */}
      {filterMode !== 'monthly' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(filterMode === 'week' ? thisWeekBirthdays : sorted).map((entry) => {
            const daysLeft = getDaysUntilBirthday(entry.month, entry.day, now);
            const inThisWeek = isBirthdayInWeek(entry.month, entry.day, now);
            return (
              <article
                key={entry.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  inThisWeek ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0057B7]">
                      {pad2(entry.day)}.{pad2(entry.month)} ·{' '}
                      {formatBirthdayDateUk(entry.month, entry.day)}
                    </span>
                    <span className="font-semibold text-slate-500 tabular-nums">
                      {formatCountdown(daysLeft)}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{entry.name}</h3>
                  <div className="text-xs font-medium text-slate-500">
                    {entry.role === 'teacher' ? 'Класний керівник / Вчитель' : 'Учень 1-Г класу'}
                  </div>
                  {entry.wish && <p className="text-xs text-slate-700">«{entry.wish}»</p>}
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => handleSpeakGreeting(entry)}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#0057B7]" aria-hidden="true" />
                    Привітати
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(entry)}
                    aria-label="Редагувати"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveBirthdays(birthdays.filter((b) => b.id !== entry.id))}
                    aria-label="Видалити"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
