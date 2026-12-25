import { useState } from 'react';
import { CalendarDays, Volume2 } from 'lucide-react';
import { CALENDAR_EVENTS_2026_2027 } from '../data/scheduleAndCalendar';
import { CalendarEvent } from '../types';
import { speakText } from '../utils/speech';

export function CalendarView() {
  const [filter, setFilter] = useState<'all' | CalendarEvent['category']>('all');

  const filtered =
    filter === 'all'
      ? CALENDAR_EVENTS_2026_2027
      : CALENDAR_EVENTS_2026_2027.filter((ev) => ev.category === filter);

  const todayIso = new Date().toISOString().slice(0, 10);

  const categoryLabel = (cat: CalendarEvent['category']) => {
    if (cat === 'state') return 'Державне свято';
    if (cat === 'folk') return 'Народне свято';
    return 'Шкільна подія';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Навчальний календар 2026–2027
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Державні, народні та шкільні свята і канікули 1-Г класу Ліцею №6
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
          {(
            [
              { id: 'all', label: 'Усі події' },
              { id: 'school', label: 'Шкільні' },
              { id: 'state', label: 'Державні' },
              { id: 'folk', label: 'Народні' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-[#0057B7] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((event) => {
          const isUpcoming = event.date >= todayIso;
          const dateFormatted = new Date(event.date).toLocaleDateString('uk-UA', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });
          return (
            <article
              key={event.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 ${
                isUpcoming
                  ? 'border-blue-200 bg-white'
                  : 'border-slate-200 bg-slate-50/80'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#0057B7]">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    {dateFormatted}
                  </span>
                  <span className="font-semibold text-slate-500">
                    {categoryLabel(event.category)}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900">{event.title}</h2>
                <p className="text-sm leading-relaxed text-slate-600">{event.description}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-amber-700">
                  {isUpcoming ? 'Попереду в 2026/2027' : 'Подія цього навчального року'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    speakText(`${dateFormatted}. ${event.title}. ${event.description}`, 'uk-UA')
                  }
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#0057B7]" aria-hidden="true" />
                  Слухати
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
