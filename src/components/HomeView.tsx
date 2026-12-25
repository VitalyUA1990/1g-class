import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookA,
  BookHeart,
  BookOpen,
  Cake,
  Calculator,
  CalendarDays,
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  Gamepad2,
  Globe,
  GraduationCap,
  Headphones,
  Languages,
  Library,
  NotebookPen,
  Puzzle,
  Sparkles,
  Sprout,
  Video,
  Volume2,
  Wand2,
} from 'lucide-react';
import subjectUkrainianImg from '../assets/images/subject_ukrainian_bukvar_1797090680395.jpg';
import subjectMathImg from '../assets/images/subject_math_abacus_1797090680699.jpg';
import subjectNatureImg from '../assets/images/subject_nature_ukraine_1797090680699.jpg';
import { CLASS_INFO, DICTIONARY_ENTRIES, MUDRYK_TIPS, TEXTBOOKS } from '../data/curriculum';
import { ALL_500_GAMES } from '../data/games400';
import {
  CALENDAR_EVENTS_2026_2027,
  DAY_NAMES_UK,
  ZOOM_MEETING,
} from '../data/scheduleAndCalendar';
import { ALL_TOPIC_TESTS } from '../data/textbookTests';
import {
  AppSection,
  BellSlot,
  BirthdayEntry,
  DayOfWeek,
  SpecialModuleTab,
  StudentProgress,
  SubjectId,
  WeeklySchedule,
} from '../types';
import {
  formatBirthdayDateUk,
  getDaysUntilBirthday,
  getWeekdayNameForNextBirthday,
  isBirthdayInWeek,
  sortBirthdaysByUpcoming,
} from '../utils/birthdays';
import { speakText } from '../utils/speech';
import {
  HUNTRIX_HEROES,
  HuntrixHeroAvatar,
  HuntrixPosterStage,
  HuntrixSquadCards,
} from './HuntrixTeam';
import { MediaCard } from './MediaCard';

interface HomeViewProps {
  progress: StudentProgress;
  schedule: WeeklySchedule;
  bells: BellSlot[];
  birthdays: BirthdayEntry[];
  homeworkPendingCount?: number;
  talesReadCount?: number;
  onNavigate: (
    section: AppSection,
    subject?: SubjectId,
    moduleTab?: SpecialModuleTab,
    quizSubject?: SubjectId | 'all'
  ) => void;
  onOpenTopicTest: (topicId: string) => void;
}

function getGreetingByHour(hour: number): string {
  if (hour < 12) return 'Доброго ранку, Ніко!';
  if (hour < 17) return 'Привіт, Ніко! Гарного дня!';
  return 'Доброго вечора, Ніко!';
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function getNearestHoliday() {
  const todayIso = new Date().toISOString().slice(0, 10);
  return (
    CALENDAR_EVENTS_2026_2027.find((ev) => ev.date >= todayIso) ??
    CALENDAR_EVENTS_2026_2027[0]
  );
}

export function HomeView({
  progress,
  schedule,
  bells,
  birthdays,
  homeworkPendingCount = 0,
  talesReadCount = 0,
  onNavigate,
  onOpenTopicTest,
}: HomeViewProps) {
  const [now, setNow] = useState(() => new Date());
  const [tipIndex, setTipIndex] = useState(0);
  const [copiedZoom, setCopiedZoom] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const greeting = getGreetingByHour(now.getHours());
  const formattedDate = new Intl.DateTimeFormat('uk-UA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
  const todayWeekdayName = new Intl.DateTimeFormat('uk-UA', { weekday: 'long' }).format(now);

  const jsDay = now.getDay(); // 0=Sun..6=Sat
  const isSchoolDay = jsDay >= 1 && jsDay <= 5;
  const todaySchoolDay: DayOfWeek = isSchoolDay ? (jsDay as DayOfWeek) : 1;

  const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tomorrowJsDay = tomorrowDate.getDay();
  const isTomorrowSchoolDay = tomorrowJsDay >= 1 && tomorrowJsDay <= 5;
  const tomorrowSchoolDay: DayOfWeek = isTomorrowSchoolDay ? (tomorrowJsDay as DayOfWeek) : 1;

  const todayLessons = schedule[todaySchoolDay] ?? [];
  const nextDayLessons = schedule[tomorrowSchoolDay] ?? [];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Live lesson / break / day & nearest school day status
  const liveStatus = (() => {
    if (!isSchoolDay) {
      return {
        activeLessonNumber: null as number | null,
        label: `Уроку зараз немає · Сьогодні ${todayWeekdayName}`,
        value: `Найближчий навчальний день — ${DAY_NAMES_UK[todaySchoolDay]}`,
        detail: `Перший урок у ${DAY_NAMES_UK[todaySchoolDay].toLowerCase()}: ${todayLessons[0]?.subject ?? 'Читання'}`,
      };
    }

    for (const lesson of todayLessons) {
      const slot = bells.find((b) => b.lessonNumber === lesson.lessonNumber);
      if (!slot) continue;
      const start = toMinutes(slot.start);
      const end = toMinutes(slot.end);
      if (currentMinutes >= start && currentMinutes < end) {
        return {
          activeLessonNumber: lesson.lessonNumber,
          label: `Зараз триває ${lesson.lessonNumber}-й урок`,
          value: `${lesson.subject} (до ${slot.end})`,
          detail: `Залишилося ${end - currentMinutes} хв · ${DAY_NAMES_UK[todaySchoolDay]}`,
        };
      }
    }

    for (let i = 0; i < todayLessons.length - 1; i++) {
      const curSlot = bells.find((b) => b.lessonNumber === todayLessons[i].lessonNumber);
      const nextSlot = bells.find((b) => b.lessonNumber === todayLessons[i + 1].lessonNumber);
      if (!curSlot || !nextSlot) continue;
      const breakStart = toMinutes(curSlot.end);
      const breakEnd = toMinutes(nextSlot.start);
      if (currentMinutes >= breakStart && currentMinutes < breakEnd) {
        return {
          activeLessonNumber: null as number | null,
          label: `Зараз перерва · ${DAY_NAMES_UK[todaySchoolDay]}`,
          value: `Наступний ${todayLessons[i + 1].lessonNumber}-й урок: ${todayLessons[i + 1].subject}`,
          detail: `Початок о ${nextSlot.start} (через ${breakEnd - currentMinutes} хв)`,
        };
      }
    }

    const firstSlot = bells[0];
    if (firstSlot && currentMinutes < toMinutes(firstSlot.start)) {
      return {
        activeLessonNumber: null as number | null,
        label: `Уроки ще не почалися · Сьогодні ${todayWeekdayName}`,
        value: `Перший урок о ${firstSlot.start}: ${todayLessons[0]?.subject ?? 'Читання'}`,
        detail: `Сьогодні ${todayLessons.length} ур.`,
      };
    }

    return {
      activeLessonNumber: null as number | null,
      label: `Уроку зараз немає · Сьогодні ${todayWeekdayName}`,
      value: `Найближчий навчальний день — ${DAY_NAMES_UK[tomorrowSchoolDay]}`,
      detail: `Уроки на сьогодні вже завершилися`,
    };
  })();

  const sortedBirthdays = sortBirthdaysByUpcoming(birthdays, now);
  const weeklyBirthdays = sortedBirthdays.filter((b) => isBirthdayInWeek(b.month, b.day, now));
  const nextBirthday = sortedBirthdays[0] ?? null;

  const nearestHoliday = getNearestHoliday();
  const currentTip = MUDRYK_TIPS[tipIndex];

  const handleCopyZoom = () => {
    const details = `Дані класу 1-Г (Ліцей №6)\nID: ${ZOOM_MEETING.meetingId}\nКод доступу: ${ZOOM_MEETING.passcode}`;
    navigator.clipboard?.writeText(details).catch(() => {});
    setCopiedZoom(true);
    setTimeout(() => setCopiedZoom(false), 2000);
  };

  const activeMentor = HUNTRIX_HEROES[tipIndex % HUNTRIX_HEROES.length];

  return (
    <div className="space-y-10">
      {/* HUNTR/X Hero Stage Split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-[#121633] via-[#1C2352] to-[#2B1B4A] p-6 text-white shadow-xl lg:col-span-7 lg:p-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-amber-300">
              <span>HUNTR/X Академія</span>
              <span aria-hidden="true">·</span>
              <span>Ніка (6 років)</span>
              <span aria-hidden="true">·</span>
              <span>{CLASS_INFO.className}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{CLASS_INFO.academicYear}</span>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
              {greeting}
            </h1>

            <p className="text-sm font-medium capitalize text-indigo-200">{formattedDate}</p>

            {/* Compact Live Bell Status Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs">
              <div className="inline-flex items-center gap-1.5 font-bold text-white">
                <Bell className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                <span>{liveStatus.label}:</span>
                <span className="text-amber-300">{liveStatus.value}</span>
              </div>
              <span className="text-[11px] font-medium text-indigo-200">{liveStatus.detail}</span>
            </div>

            {/* Compact Tomorrow Schedule + Birthdays This Week */}
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              {/* Box 1: Розклад уроків на завтра (невеликий компактний текст) */}
              <div className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-white p-3.5">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0057B7]">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {isTomorrowSchoolDay
                          ? `Розклад на завтра · ${DAY_NAMES_UK[tomorrowSchoolDay]}`
                          : `На ${DAY_NAMES_UK[tomorrowSchoolDay]} (завтра вихідний)`}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-slate-400 tabular-nums">
                      {nextDayLessons.length} ур.
                    </span>
                  </div>

                  <ol className="mt-2 space-y-1">
                    {nextDayLessons.map((lesson) => {
                      const slot = bells.find((b) => b.lessonNumber === lesson.lessonNumber);
                      return (
                        <li
                          key={lesson.id}
                          className="flex items-center justify-between gap-2 text-xs leading-snug text-slate-800"
                        >
                          <span className="truncate font-semibold">
                            <span className="font-mono text-[11px] text-[#0057B7]">
                              {lesson.lessonNumber}.{' '}
                            </span>
                            {lesson.subject}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                            {slot ? slot.start : ''}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        `Розклад на ${DAY_NAMES_UK[tomorrowSchoolDay]}: ${nextDayLessons
                          .map((l) => `${l.lessonNumber}-й урок — ${l.subject}`)
                          .join(', ')}`,
                        'uk-UA'
                      )
                    }
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Volume2 className="h-3 w-3 text-[#0057B7]" aria-hidden="true" />
                    Озвучити
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('schedule')}
                    className="inline-flex min-h-[30px] items-center gap-1 text-[11px] font-bold text-[#0057B7] hover:underline"
                  >
                    Весь тиждень
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Box 2: Окошечко «Іменинники тижня» */}
              <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-amber-200/70 pb-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
                      <Cake className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                      <span>Іменинники тижня</span>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-amber-800 tabular-nums">
                      {weeklyBirthdays.length}
                    </span>
                  </div>

                  <div className="mt-2 space-y-1.5">
                    {weeklyBirthdays.length > 0 ? (
                      weeklyBirthdays.slice(0, 3).map((b) => {
                        const daysLeft = getDaysUntilBirthday(b.month, b.day, now);
                        return (
                          <div
                            key={b.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-slate-900">
                                {b.name}
                              </div>
                              <div className="text-[11px] font-semibold text-[#0057B7]">
                                {formatBirthdayDateUk(b.month, b.day)} ·{' '}
                                {daysLeft === 0
                                  ? 'Сьогодні!'
                                  : daysLeft === 1
                                    ? 'Завтра'
                                    : getWeekdayNameForNextBirthday(b.month, b.day, now)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                speakText(
                                  `З днем народження, ${b.name}! Увесь перший Г клас вітає тебе!`,
                                  'uk-UA'
                                )
                              }
                              aria-label={`Привітати ${b.name}`}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-slate-900 hover:bg-amber-300"
                            >
                              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })
                    ) : (
                      <div className="rounded-xl border border-amber-200/80 bg-white px-2.5 py-2 text-[11px] font-medium text-slate-600">
                        Цього тижня днів народження немає.
                      </div>
                    )}

                    {nextBirthday && (
                      <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-[11px]">
                        <span className="text-slate-500">Найближчий: </span>
                        <span className="font-bold text-slate-900">{nextBirthday.name}</span>{' '}
                        <span className="font-semibold text-[#0057B7] tabular-nums">
                          ({formatBirthdayDateUk(nextBirthday.month, nextBirthday.day)})
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-end border-t border-amber-200/70 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('birthdays')}
                    className="inline-flex min-h-[30px] items-center gap-1 text-[11px] font-bold text-[#0057B7] hover:underline"
                  >
                    Усі свята ({birthdays.length})
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('homework')}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              <NotebookPen className="h-4 w-4" aria-hidden="true" />
              Домашні завдання
              {homeworkPendingCount > 0 && (
                <span className="rounded-lg bg-slate-950 px-1.5 py-0.5 font-mono text-xs font-extrabold text-amber-300">
                  {homeworkPendingCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tales')}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-400 whitespace-nowrap shrink-0"
            >
              <BookHeart className="h-4 w-4" aria-hidden="true" />
              Казки (130)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quizzes', undefined, undefined, 'all')}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-teal-400 px-5 py-3 text-sm font-extrabold text-slate-950 transition-colors hover:bg-teal-300 whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Тести ({ALL_TOPIC_TESTS.length})
            </button>
          </div>
        </div>

        {/* HUNTR/X Trio & Demon Hunters Stage Poster */}
        <HuntrixPosterStage />
      </section>

      {/* Dedicated HUNTR/X Squad Cards: Rumi, Mira, Zoey */}
      <HuntrixSquadCards onNavigate={onNavigate} />

      {/* Kid-Friendly Intuitive Quick Navigation Tiles */}
      <section aria-label="Швидкі розділи для дитини" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Куди підемо вчитися сьогодні, Ніко?
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Натисни на яскраву картку — усе підписано просто і зрозуміло
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            {
              title: 'Домашні завдання',
              subtitle:
                homeworkPendingCount > 0
                  ? `На завтра: ${homeworkPendingCount} завд. + фото`
                  : 'Усе зроблено + стежка 2026/2027',
              icon: NotebookPen,
              bg: 'bg-blue-50 border-blue-300 hover:border-[#0057B7]',
              iconWrap: 'bg-[#0057B7] text-white',
              action: () => onNavigate('homework'),
            },
            {
              title: 'Казкова бібліотека',
              subtitle: `130 народних казок · Прочитано ${talesReadCount}`,
              icon: BookHeart,
              bg: 'bg-rose-50 border-rose-200 hover:border-rose-500',
              iconWrap: 'bg-rose-500 text-white',
              action: () => onNavigate('tales'),
            },
            {
              title: 'Предмети',
              subtitle: 'Укр. мова, математика, ЯДС, ABC',
              icon: BookOpen,
              bg: 'bg-sky-50 border-sky-200 hover:border-sky-600',
              iconWrap: 'bg-sky-600 text-white',
              action: () => onNavigate('subjects', 'ukrainian'),
            },
            {
              title: 'Абетка і Модулі',
              subtitle: 'Букви, речення, числа, помічник',
              icon: Sparkles,
              bg: 'bg-amber-50 border-amber-200 hover:border-amber-500',
              iconWrap: 'bg-amber-400 text-slate-900',
              action: () => onNavigate('modules', undefined, 'alphabet'),
            },
            {
              title: `Тести (${ALL_TOPIC_TESTS.length} тем)`,
              subtitle: 'По 30 тестів у кожному предметі',
              icon: ClipboardCheck,
              bg: 'bg-emerald-50 border-emerald-200 hover:border-emerald-600',
              iconWrap: 'bg-emerald-600 text-white',
              action: () => onNavigate('quizzes', undefined, undefined, 'all'),
            },
            {
              title: `Ігри (${ALL_500_GAMES.length} ігор)`,
              subtitle: 'Укр. мова, Математика, English, ЯДС',
              icon: Gamepad2,
              bg: 'bg-fuchsia-50 border-fuchsia-200 hover:border-fuchsia-500',
              iconWrap: 'bg-fuchsia-600 text-white',
              action: () => onNavigate('games'),
            },
            {
              title: 'Англійська (600 слів)',
              subtitle: '25 тем із картинками і звуком',
              icon: Globe,
              bg: 'bg-teal-50 border-teal-300 hover:border-teal-600',
              iconWrap: 'bg-teal-600 text-white',
              action: () => onNavigate('english-words'),
            },
            {
              title: `Словничок (${DICTIONARY_ENTRIES.length})`,
              subtitle: 'Кольори, тварини, числа, світ',
              icon: BookA,
              bg: 'bg-violet-50 border-violet-200 hover:border-violet-600',
              iconWrap: 'bg-violet-600 text-white',
              action: () => onNavigate('dictionary'),
            },
            {
              title: `Підручники (${TEXTBOOKS.length})`,
              subtitle: 'Читати шкільні книги PDF',
              icon: Library,
              bg: 'bg-teal-50 border-teal-200 hover:border-teal-600',
              iconWrap: 'bg-teal-600 text-white',
              action: () => onNavigate('textbooks'),
            },
            {
              title: 'Розклад',
              subtitle: 'Уроки тижня і дзвінки',
              icon: Clock,
              bg: 'bg-indigo-50 border-indigo-200 hover:border-indigo-600',
              iconWrap: 'bg-indigo-600 text-white',
              action: () => onNavigate('schedule'),
            },
            {
              title: 'Дні народження',
              subtitle: `Свята нашого 1-Г класу (${birthdays.length})`,
              icon: Cake,
              bg: 'bg-pink-50 border-pink-200 hover:border-pink-500',
              iconWrap: 'bg-pink-500 text-white',
              action: () => onNavigate('birthdays'),
            },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.title}
                type="button"
                onClick={tile.action}
                className={`flex flex-col items-start gap-2.5 rounded-2xl border p-4 text-left transition-all ${tile.bg}`}
              >
                <span
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl shadow-sm ${tile.iconWrap}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <div className="font-display text-base font-bold text-slate-900">
                    {tile.title}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-slate-600">{tile.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Today Schedule, Next School Day Schedule, & Birthdays This Week */}
      <section aria-label="Розклад на сьогодні, наступний день та дні народження на тижні">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Card 1: Today */}
          <div className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-white p-6">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs font-bold text-[#0057B7]">
                    {isSchoolDay ? 'Розклад на сьогодні' : 'Найближчий навчальний день'}
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {DAY_NAMES_UK[todaySchoolDay]}
                  </h2>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  {todayLessons.length} ур.
                </span>
              </div>

              <ol className="mt-4 space-y-2">
                {todayLessons.map((lesson) => {
                  const slot = bells.find((b) => b.lessonNumber === lesson.lessonNumber);
                  const isActiveNow =
                    isSchoolDay && liveStatus.activeLessonNumber === lesson.lessonNumber;
                  return (
                    <li
                      key={lesson.id}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${
                        isActiveNow ? 'border border-[#0057B7] bg-blue-50' : 'bg-slate-50'
                      }`}
                    >
                      <span className="font-semibold text-slate-900">
                        <span className="font-mono text-xs text-[#0057B7]">
                          {lesson.lessonNumber}.{' '}
                        </span>
                        {lesson.subject}
                        {isActiveNow && (
                          <span className="ml-1.5 text-xs font-bold text-[#0057B7]">(зараз)</span>
                        )}
                      </span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {slot ? `${slot.start}–${slot.end}` : ''}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0057B7] hover:underline"
            >
              Редагувати або дивитися тиждень
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Card 2: Next School Day */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs font-bold text-slate-500">
                    {isTomorrowSchoolDay ? 'Завтра за розкладом' : 'Наступний навчальний день'}
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {DAY_NAMES_UK[tomorrowSchoolDay]}
                  </h2>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  {nextDayLessons.length} ур.
                </span>
              </div>

              <ol className="mt-4 space-y-2">
                {nextDayLessons.map((lesson) => {
                  const slot = bells.find((b) => b.lessonNumber === lesson.lessonNumber);
                  return (
                    <li
                      key={lesson.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900">
                          <span className="font-mono text-xs text-slate-400">
                            {lesson.lessonNumber}.{' '}
                          </span>
                          {lesson.subject}
                        </div>
                        {lesson.roomOrNote && (
                          <div className="truncate text-[11px] text-slate-500">
                            {lesson.roomOrNote}
                          </div>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                        {slot ? slot.start : ''}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0057B7] hover:underline"
            >
              Розклад дзвінків і тижня
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Card 3: Dedicated Weekly Birthdays Box */}
          <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/60 p-6">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-amber-200/70 pb-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <Cake className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    Іменинники 1-Г
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Дні народження цього тижня
                  </h2>
                </div>
                <span className="font-mono text-xs font-bold text-amber-800 tabular-nums">
                  {weeklyBirthdays.length}
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {weeklyBirthdays.length > 0 ? (
                  weeklyBirthdays.map((b) => {
                    const daysLeft = getDaysUntilBirthday(b.month, b.day, now);
                    return (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-white px-3.5 py-2.5"
                      >
                        <div>
                          <div className="text-sm font-bold text-slate-900">{b.name}</div>
                          <div className="text-xs font-semibold text-[#0057B7]">
                            {formatBirthdayDateUk(b.month, b.day)} ·{' '}
                            {daysLeft === 0
                              ? 'Сьогодні!'
                              : daysLeft === 1
                                ? 'Завтра'
                                : getWeekdayNameForNextBirthday(b.month, b.day, now)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            speakText(
                              `З днем народження, ${b.name}! Увесь перший Г клас вітає тебе!`,
                              'uk-UA'
                            )
                          }
                          aria-label={`Привітати ${b.name}`}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-amber-400 text-slate-900 hover:bg-amber-300"
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-white p-3.5 text-xs text-slate-600">
                    Цього тижня днів народження немає.
                  </div>
                )}

                {nextBirthday && (
                  <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 space-y-0.5">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Наступне свято попереду:
                    </div>
                    <div className="text-sm font-bold text-slate-900">{nextBirthday.name}</div>
                    <div className="text-xs font-bold text-[#0057B7] tabular-nums">
                      {formatBirthdayDateUk(nextBirthday.month, nextBirthday.day)} ·{' '}
                      {getDaysUntilBirthday(nextBirthday.month, nextBirthday.day, now) === 0
                        ? 'Сьогодні'
                        : `через ${getDaysUntilBirthday(nextBirthday.month, nextBirthday.day, now)} дн.`}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('birthdays')}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0057B7] hover:underline"
            >
              Дні народження по місяцях ({birthdays.length})
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Zoom + Nearest Holiday Row */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0057B7]">
                <Video className="h-4 w-4" aria-hidden="true" />
                Онлайн-урок у Zoom · {ZOOM_MEETING.host}
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Запланована конференція 1-Г класу
              </h2>
              <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-sm text-slate-700 tabular-nums">
                <span>ID: {ZOOM_MEETING.meetingId}</span>
                <span>Код доступу: {ZOOM_MEETING.passcode}</span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyZoom}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0057B7] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              {copiedZoom ? (
                <>
                  <Check className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  Дані скопійовано!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Копіювати ID і код доступу
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Clock className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
              Відкрити розклад
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('calendar')}
          className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-left transition-colors hover:border-amber-400 lg:col-span-5"
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-900">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Найближче свято ·{' '}
              {new Date(nearestHoliday.date).toLocaleDateString('uk-UA', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {nearestHoliday.title}
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">{nearestHoliday.description}</p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0057B7]">
            Відкрити календар 2026–2027
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </div>
        </button>
      </section>

      {/* Dedicated Tests by Subject & Section right on Home */}
      <section aria-label="Тести по кожному предмету" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0057B7]">
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Перевірка знань 1–100 балів
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Тести по кожному предмету і розділу
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              У кожному предметі — по 30 окремих тестів, у кожному тесті — 15 запитань із
              поясненнями
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('quizzes', undefined, undefined, 'all')}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0057B7] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            Усі {ALL_TOPIC_TESTS.length} тестів
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              {
                id: 'ukrainian' as SubjectId,
                title: 'Українська мова (Буквар)',
                icon: BookOpen,
                border: 'border-blue-200',
                badge: 'bg-blue-100 text-[#0057B7]',
                bar: 'bg-[#0057B7]',
              },
              {
                id: 'math' as SubjectId,
                title: 'Математика (Скворцова)',
                icon: Calculator,
                border: 'border-amber-200',
                badge: 'bg-amber-100 text-amber-900',
                bar: 'bg-amber-500',
              },
              {
                id: 'nature' as SubjectId,
                title: 'Я досліджую світ (Гільберг)',
                icon: Sprout,
                border: 'border-emerald-200',
                badge: 'bg-emerald-100 text-emerald-900',
                bar: 'bg-emerald-600',
              },
              {
                id: 'english' as SubjectId,
                title: 'Англійська мова (Карпюк)',
                icon: Languages,
                border: 'border-violet-200',
                badge: 'bg-violet-100 text-violet-900',
                bar: 'bg-violet-600',
              },
            ] as const
          ).map((subj) => {
            const Icon = subj.icon;
            const testsForSubj = ALL_TOPIC_TESTS.filter((t) => t.subject === subj.id);
            const passedCount = testsForSubj.filter(
              (t) => typeof progress.quizBestScores[t.topicId] === 'number'
            ).length;
            const previewTests = testsForSubj.slice(0, 3);
            const pct =
              testsForSubj.length > 0 ? Math.round((passedCount / testsForSubj.length) * 100) : 0;

            return (
              <div
                key={subj.id}
                className={`flex flex-col justify-between rounded-2xl border ${subj.border} bg-white p-5 space-y-4`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${subj.badge}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {subj.title}
                        </h3>
                        <p className="text-xs font-semibold text-slate-500 tabular-nums">
                          {testsForSubj.length} тестів · по 15 запитань у кожному
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-700 tabular-nums">
                      {passedCount}/{testsForSubj.length}
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full transition-all duration-300 ${subj.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Швидкий старт розділу:
                    </div>
                    {previewTests.map((pt, i) => (
                      <button
                        key={pt.topicId}
                        type="button"
                        onClick={() => onOpenTopicTest(pt.topicId)}
                        className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-1.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:border-[#0057B7] hover:bg-blue-50"
                      >
                        <span className="truncate">
                          {i + 1}. {pt.topicTitle}
                        </span>
                        <span className="shrink-0 font-bold text-[#0057B7]">
                          {typeof progress.quizBestScores[pt.topicId] === 'number'
                            ? `${progress.quizBestScores[pt.topicId]}/100`
                            : 'Старт'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('quizzes', subj.id, undefined, subj.id)}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-900 hover:bg-amber-300"
                >
                  Відкрити всі {testsForSubj.length} тестів з предмета
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6 Special Interactive Modules */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Інтерактивні навчальні модулі (6 модулів)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Абетка, озвучка по предметах, складання речень, розумний помічник, числа та аудіогра
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate('modules', undefined, 'teach-me')}
            className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-white p-5 text-left transition-colors hover:border-[#0057B7]"
          >
            <div>
              <Sparkles className="h-7 w-7 text-[#0057B7]" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900">«Навчи мене»</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Пояснення й жива озвучка тем з української мови, математики, ЯДС та англійської.
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0057B7]">
              Відкрити <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('modules', undefined, 'alphabet')}
            className="flex flex-col justify-between rounded-2xl border border-violet-200 bg-white p-5 text-left transition-colors hover:border-violet-500"
          >
            <div>
              <GraduationCap className="h-7 w-7 text-violet-600" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900">«Абетка і ABC»</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Усі 33 українські букви та 26 англійських літер з прикладами слів і озвученням.
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0057B7]">
              Вчити букви <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('modules', undefined, 'build-sentence')}
            className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-white p-5 text-left transition-colors hover:border-amber-500"
          >
            <div>
              <Puzzle className="h-7 w-7 text-amber-600" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                «Збери речення»
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Складай речення з окремих слів по кожному предмету з перевіркою й озвученням.
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0057B7]">
              Складати речення <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('modules', undefined, 'smart-helper')}
            className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-white p-5 text-left transition-colors hover:border-emerald-500"
          >
            <div>
              <Wand2 className="h-7 w-7 text-emerald-600" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                «Розумний помічник»
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Мініуроки по кожній темі підручника з прикладами та інтерактивними парами.
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0057B7]">
              Обрати урок <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('modules', undefined, 'numbers-lab')}
            className="flex flex-col justify-between rounded-2xl border border-sky-200 bg-white p-5 text-left transition-colors hover:border-sky-500"
          >
            <div>
              <Calculator className="h-7 w-7 text-sky-600" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900">«Числа 0–20»</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Натискай на числа, бач наочні яблучка, вчи склад числа і додавання/віднімання.
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0057B7]">
              Рахувати <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('modules', undefined, 'audio-explorer')}
            className="flex flex-col justify-between rounded-2xl border border-rose-200 bg-white p-5 text-left transition-colors hover:border-rose-500"
          >
            <div>
              <Headphones className="h-7 w-7 text-rose-600" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                «Слухай і знаходь»
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Мудрик вимовляє слово українською чи англійською — а ти знаходь правильну картинку!
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0057B7]">
              Грати зі звуком <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      </section>

      {/* HUNTR/X Daily Tip from Rumi, Mira & Zoey */}
      <section className="rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-[#141A3B] via-[#1C2454] to-[#271B47] p-6 text-white shadow-md sm:p-7">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <HuntrixHeroAvatar heroId={activeMentor.id} sizeClass="h-24 w-24" />

          <div className="flex-1 space-y-1.5">
            <div className="text-xs font-bold text-amber-300">
              Порада від {activeMentor.name} (HUNTR/X) · {tipIndex + 1} / {MUDRYK_TIPS.length}
            </div>
            <p className="text-base font-medium leading-relaxed text-white">{currentTip}</p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => speakText(currentTip, 'uk-UA')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20 whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-4 w-4 text-teal-300" aria-hidden="true" />
              Озвучити
            </button>
            <button
              type="button"
              onClick={() => setTipIndex((prev) => (prev + 1) % MUDRYK_TIPS.length)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              Наступна порада
            </button>
          </div>
        </div>
      </section>

      {/* Progress Summary Strip */}
      <section aria-label="Успіхи учня">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-medium text-slate-500">Пройдено уроків</div>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {progress.completedLessons.length}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-medium text-slate-500">Зірочки та бали</div>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-amber-600">
              {progress.starsEarned} ★ · {progress.points}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-medium text-slate-500">Вивчено слів</div>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {progress.learnedWords.length} / {DICTIONARY_ENTRIES.length}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('quizzes', undefined, undefined, 'all')}
            className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#0057B7]"
          >
            <div className="text-xs font-medium text-slate-500">Складено тестів</div>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0057B7]">
              {Object.keys(progress.quizBestScores).length} / {ALL_TOPIC_TESTS.length}
            </div>
          </button>
        </div>
      </section>

      {/* 4 Main Subjects Grid */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate('subjects', 'ukrainian')}
          className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-colors hover:border-[#0057B7]"
        >
          <div className="h-44 w-full overflow-hidden bg-slate-100">
            <MediaCard
              src={subjectUkrainianImg}
              alt="Українська мова і Буквар"
              fallbackTitle="Українська мова"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </div>
          <div className="p-6">
            <h3 className="font-display text-xl font-bold text-slate-900">
              Українська мова (Буквар)
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Абетка, звуки, склади, наголоси, правила правопису та диктанти.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('subjects', 'math')}
          className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-colors hover:border-[#0057B7]"
        >
          <div className="h-44 w-full overflow-hidden bg-slate-100">
            <MediaCard
              src={subjectMathImg}
              alt="Математика для 1 класу"
              fallbackTitle="Математика"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </div>
          <div className="p-6">
            <h3 className="font-display text-xl font-bold text-slate-900">Математика</h3>
            <p className="mt-1 text-sm text-slate-600">
              Рахівничка, склад числа, задачі, геометрія, годинник і гроші.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('subjects', 'nature')}
          className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-colors hover:border-[#0057B7]"
        >
          <div className="h-44 w-full overflow-hidden bg-slate-100">
            <MediaCard
              src={subjectNatureImg}
              alt="Я досліджую світ"
              fallbackTitle="Я досліджую світ"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </div>
          <div className="p-6">
            <h3 className="font-display text-xl font-bold text-slate-900">Я досліджую світ</h3>
            <p className="mt-1 text-sm text-slate-600">
              Природа, тварини, рослини, органи чуття, безпека та Україна.
            </p>
          </div>
        </button>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-gradient-to-br from-blue-50 via-white to-amber-50 p-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0057B7]">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Додаткові розділи навчання
            </div>
            <h3 className="font-display text-xl font-bold text-slate-900">
              Підручники PDF, Словничок та Ігри
            </h3>
            <p className="text-sm text-slate-600">
              Усі {TEXTBOOKS.length} шкільних підручників доступні офлайн, а також ілюстрований
              словничок на {DICTIONARY_ENTRIES.length} слів та {ALL_500_GAMES.length} дитячих навчальних ігор.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('textbooks')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0057B7] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Відкрити PDF підручники
            </button>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Gamepad2 className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Навчальні ігри
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
