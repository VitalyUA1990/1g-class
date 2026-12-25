import { useEffect, useState } from 'react';
import { Bell, Calendar, Check, Edit3, Plus, RotateCcw, Trash2, Video } from 'lucide-react';
import {
  DAY_NAMES_UK,
  DEFAULT_BELL_SLOTS,
  DEFAULT_WEEKLY_SCHEDULE,
  ZOOM_MEETING,
} from '../data/scheduleAndCalendar';
import { BellSlot, DayOfWeek, ScheduleLesson, WeeklySchedule } from '../types';

interface ScheduleViewProps {
  schedule: WeeklySchedule;
  bells: BellSlot[];
  onSaveSchedule: (next: WeeklySchedule) => void;
  onSaveBells: (next: BellSlot[]) => void;
  onOpenSchedulePdf: () => void;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function ScheduleView({
  schedule,
  bells,
  onSaveSchedule,
  onSaveBells,
  onOpenSchedulePdf,
}: ScheduleViewProps) {
  const [now, setNow] = useState(() => new Date());
  const [editMode, setEditMode] = useState(false);
  const [selectedEditDay, setSelectedEditDay] = useState<DayOfWeek>(1);
  const [newSubject, setNewSubject] = useState('');
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const jsDay = now.getDay(); // 0=Sun..6=Sat
  const isSchoolDay = jsDay >= 1 && jsDay <= 5;
  const todaySchoolDay: DayOfWeek = isSchoolDay ? (jsDay as DayOfWeek) : 1;
  const tomorrowSchoolDay: DayOfWeek =
    jsDay >= 1 && jsDay < 5 ? ((jsDay + 1) as DayOfWeek) : 1;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const liveStatus = (() => {
    if (!isSchoolDay) {
      return {
        kind: 'weekend' as const,
        headline: 'Сьогодні вихідний день — можна відпочити або погратися в навчальні ігри!',
        detail: `Наступний навчальний день: ${DAY_NAMES_UK[todaySchoolDay]}`,
        activeLessonNumber: null as number | null,
      };
    }

    const todayLessons = schedule[todaySchoolDay] ?? [];
    for (const lesson of todayLessons) {
      const slot = bells.find((b) => b.lessonNumber === lesson.lessonNumber);
      if (!slot) continue;
      const start = toMinutes(slot.start);
      const end = toMinutes(slot.end);
      if (currentMinutes >= start && currentMinutes < end) {
        return {
          kind: 'lesson' as const,
          headline: `Зараз триває ${lesson.lessonNumber}-й урок: ${lesson.subject}`,
          detail: `До кінця уроку залишилося ${end - currentMinutes} хв (до ${slot.end})`,
          activeLessonNumber: lesson.lessonNumber,
        };
      }
    }

    // Check break between lessons
    for (let i = 0; i < todayLessons.length - 1; i++) {
      const curSlot = bells.find((b) => b.lessonNumber === todayLessons[i].lessonNumber);
      const nextSlot = bells.find((b) => b.lessonNumber === todayLessons[i + 1].lessonNumber);
      if (!curSlot || !nextSlot) continue;
      const breakStart = toMinutes(curSlot.end);
      const breakEnd = toMinutes(nextSlot.start);
      if (currentMinutes >= breakStart && currentMinutes < breakEnd) {
        return {
          kind: 'break' as const,
          headline: `Зараз перерва! Наступний урок: ${todayLessons[i + 1].subject}`,
          detail: `До початку ${todayLessons[i + 1].lessonNumber}-го уроку: ${breakEnd - currentMinutes} хв (о ${nextSlot.start})`,
          activeLessonNumber: null,
        };
      }
    }

    const firstSlot = bells[0];
    if (firstSlot && currentMinutes < toMinutes(firstSlot.start)) {
      return {
        kind: 'before' as const,
        headline: 'Уроки ще не почалися',
        detail: `Перший урок розпочнеться о ${firstSlot.start}`,
        activeLessonNumber: null,
      };
    }

    return {
      kind: 'after' as const,
      headline: 'Уроки на сьогодні вже завершилися',
      detail: `Можна готуватися до завтра (${DAY_NAMES_UK[tomorrowSchoolDay]})`,
      activeLessonNumber: null,
    };
  })();

  const handleUpdateLesson = (day: DayOfWeek, id: string, subject: string, roomOrNote: string) => {
    const updatedDay = schedule[day].map((item) =>
      item.id === id ? { ...item, subject, roomOrNote } : item
    );
    onSaveSchedule({ ...schedule, [day]: updatedDay });
  };

  const handleDeleteLesson = (day: DayOfWeek, id: string) => {
    const filtered = schedule[day]
      .filter((item) => item.id !== id)
      .map((item, idx) => ({ ...item, lessonNumber: idx + 1 }));
    onSaveSchedule({ ...schedule, [day]: filtered });
  };

  const handleAddLesson = () => {
    if (!newSubject.trim()) return;
    const dayLessons = schedule[selectedEditDay];
    const nextNum = dayLessons.length + 1;
    const item: ScheduleLesson = {
      id: `custom-${Date.now()}`,
      lessonNumber: nextNum,
      subject: newSubject.trim(),
      roomOrNote: newNote.trim() || undefined,
    };
    onSaveSchedule({ ...schedule, [selectedEditDay]: [...dayLessons, item] });
    setNewSubject('');
    setNewNote('');
  };

  const handleResetDefaults = () => {
    onSaveSchedule(DEFAULT_WEEKLY_SCHEDULE);
    onSaveBells(DEFAULT_BELL_SLOTS);
  };

  const renderDayCard = (day: DayOfWeek, titlePrefix: string, highlightCurrent: boolean) => {
    const lessons = schedule[day] ?? [];
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <div className="text-xs font-bold text-[#0057B7]">{titlePrefix}</div>
            <h2 className="font-display text-xl font-bold text-slate-900">{DAY_NAMES_UK[day]}</h2>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
            Уроків: {lessons.length}
          </span>
        </div>

        <div className="space-y-2.5">
          {lessons.map((lesson) => {
            const slot = bells.find((b) => b.lessonNumber === lesson.lessonNumber);
            const isNow = highlightCurrent && liveStatus.activeLessonNumber === lesson.lessonNumber;
            return (
              <div
                key={lesson.id}
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                  isNow
                    ? 'border-[#0057B7] bg-blue-50'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold tabular-nums ${
                      isNow ? 'bg-[#0057B7] text-white' : 'bg-white text-slate-800 border border-slate-200'
                    }`}
                  >
                    {lesson.lessonNumber}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{lesson.subject}</div>
                    {lesson.roomOrNote && (
                      <div className="text-xs text-slate-500">{lesson.roomOrNote}</div>
                    )}
                  </div>
                </div>
                <div className="text-right font-mono text-xs font-semibold tabular-nums text-slate-600">
                  {slot ? `${slot.start}–${slot.end}` : '—'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Розклад уроків 1-Г класу
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Автоматичне визначення уроку та перерви · Можна редагувати під зміни в школі
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSchedulePdf}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Calendar className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
            Оригінал PDF
          </button>
          <button
            type="button"
            onClick={() => setEditMode((e) => !e)}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              editMode
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-[#0057B7] text-white hover:bg-blue-800'
            }`}
          >
            {editMode ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Готово
              </>
            ) : (
              <>
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                Редагувати розклад
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Status Banner */}
      <div
        className={`flex flex-col items-start justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
          liveStatus.kind === 'lesson'
            ? 'border-blue-200 bg-blue-50'
            : liveStatus.kind === 'break'
              ? 'border-amber-300 bg-amber-50'
              : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-start gap-3">
          <Bell className="mt-0.5 h-6 w-6 shrink-0 text-[#0057B7]" aria-hidden="true" />
          <div>
            <div className="font-display text-lg font-bold text-slate-900">
              {liveStatus.headline}
            </div>
            <div className="mt-0.5 text-sm text-slate-700 tabular-nums">{liveStatus.detail}</div>
          </div>
        </div>

        <div className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-[#0057B7] whitespace-nowrap shrink-0">
          <Video className="h-4 w-4" aria-hidden="true" />
          ID: {ZOOM_MEETING.meetingId} · Код: {ZOOM_MEETING.passcode}
        </div>
      </div>

      {/* Editor Panel */}
      {editMode && (
        <div className="rounded-2xl border border-blue-200 bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Редактор розкладу та дзвінків
            </h2>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Відновити розклад з PDF
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {([1, 2, 3, 4, 5] as DayOfWeek[]).map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedEditDay(day)}
                className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold ${
                  selectedEditDay === day
                    ? 'bg-[#0057B7] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {DAY_NAMES_UK[day]}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {schedule[selectedEditDay].map((lesson) => (
              <div
                key={lesson.id}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center"
              >
                <span className="font-mono text-sm font-bold text-slate-600 sm:w-8">
                  {lesson.lessonNumber}.
                </span>
                <input
                  type="text"
                  value={lesson.subject}
                  onChange={(e) =>
                    handleUpdateLesson(
                      selectedEditDay,
                      lesson.id,
                      e.target.value,
                      lesson.roomOrNote ?? ''
                    )
                  }
                  className="min-h-[40px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold"
                />
                <input
                  type="text"
                  value={lesson.roomOrNote ?? ''}
                  placeholder="Примітка (підручник / форма)"
                  onChange={(e) =>
                    handleUpdateLesson(
                      selectedEditDay,
                      lesson.id,
                      lesson.subject,
                      e.target.value
                    )
                  }
                  className="min-h-[40px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                />
                <button
                  type="button"
                  onClick={() => handleDeleteLesson(selectedEditDay, lesson.id)}
                  aria-label="Видалити урок"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-3 text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-dashed border-slate-300 p-3 sm:flex-row">
            <input
              type="text"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="Назва нового уроку..."
              className="min-h-[42px] flex-1 rounded-lg border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Підказка (необов’язково)"
              className="min-h-[42px] flex-1 rounded-lg border border-slate-200 px-3 text-sm"
            />
            <button
              type="button"
              onClick={handleAddLesson}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#0057B7] px-4 text-xs font-bold text-white hover:bg-blue-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Додати урок
            </button>
          </div>

          {/* Bell Times Editor */}
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate-800">Розклад дзвінків</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
              {bells.map((slot) => (
                <div key={slot.lessonNumber} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-bold text-slate-600">{slot.lessonNumber} урок</div>
                  <div className="mt-1.5 flex items-center gap-1">
                    <input
                      type="time"
                      value={slot.start}
                      onChange={(e) =>
                        onSaveBells(
                          bells.map((b) =>
                            b.lessonNumber === slot.lessonNumber ? { ...b, start: e.target.value } : b
                          )
                        )
                      }
                      className="w-full rounded border border-slate-200 bg-white px-1.5 py-1 text-xs font-mono"
                    />
                    <input
                      type="time"
                      value={slot.end}
                      onChange={(e) =>
                        onSaveBells(
                          bells.map((b) =>
                            b.lessonNumber === slot.lessonNumber ? { ...b, end: e.target.value } : b
                          )
                        )
                      }
                      className="w-full rounded border border-slate-200 bg-white px-1.5 py-1 text-xs font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Today and Tomorrow */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {renderDayCard(todaySchoolDay, isSchoolDay ? 'Сьогодні' : 'Найближчий день', isSchoolDay)}
        {renderDayCard(tomorrowSchoolDay, 'Завтра', false)}
      </div>

      {/* Full Week Overview */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Увесь навчальний тиждень</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          {([1, 2, 3, 4, 5] as DayOfWeek[]).map((day) => (
            <div key={day} className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="border-b border-slate-100 pb-2 font-display text-base font-bold text-[#0057B7]">
                {DAY_NAMES_UK[day]}
              </h3>
              <ol className="mt-3 space-y-2 text-sm">
                {(schedule[day] ?? []).map((lesson) => {
                  const slot = bells.find((b) => b.lessonNumber === lesson.lessonNumber);
                  return (
                    <li key={lesson.id} className="flex items-start justify-between gap-2">
                      <span className="font-medium text-slate-800">
                        <span className="font-mono text-xs text-slate-400">
                          {lesson.lessonNumber}.{' '}
                        </span>
                        {lesson.subject}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-500">
                        {slot?.start ?? ''}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
