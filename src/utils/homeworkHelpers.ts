import { DAY_NAMES_UK } from '../data/scheduleAndCalendar';
import { DayOfWeek, HomeworkTask, WeeklySchedule } from '../types';

export function isExcludedHomeworkSubject(subject: string): boolean {
  const s = subject.trim().toLowerCase();
  return (
    s.includes('фіз-ра') ||
    s.includes('фізра') ||
    s.includes('фізкульт') ||
    s.includes('фізична культура')
  );
}

export function formatDateIsoLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatUkrainianDate(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return dateIso;
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

/**
 * Automatically detects the next school day based on the calendar:
 * Mon -> Tue, Tue -> Wed, Wed -> Thu, Thu -> Fri, Fri/Sat/Sun -> next Monday.
 */
export function getNextSchoolDateInfo(now: Date = new Date()): {
  dateIso: string;
  schoolDay: DayOfWeek;
  dayName: string;
  formattedDate: string;
} {
  const jsDay = now.getDay(); // 0=Sun..6=Sat
  let offsetDays = 1;
  if (jsDay === 5) offsetDays = 3; // Friday -> Monday
  else if (jsDay === 6) offsetDays = 2; // Saturday -> Monday
  else if (jsDay === 0) offsetDays = 1; // Sunday -> Monday

  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  const targetJsDay = target.getDay();
  const schoolDay: DayOfWeek =
    targetJsDay >= 1 && targetJsDay <= 5 ? (targetJsDay as DayOfWeek) : 1;
  const dateIso = formatDateIsoLocal(target);

  return {
    dateIso,
    schoolDay,
    dayName: DAY_NAMES_UK[schoolDay],
    formattedDate: formatUkrainianDate(dateIso),
  };
}

export function getDefaultAssignmentForSubject(subject: string, roomOrNote?: string): string {
  const s = subject.toLowerCase();
  if (s.includes('читан')) return 'Прочитати сторінку в Букварі та переказати своїми словами.';
  if (s.includes('письм')) return 'Акуратно написати рядочки в прописах або зошиті.';
  if (s.includes('математ')) return 'Виконати приклади та завдання за темою уроку.';
  if (s.includes('англій')) return 'Повторити нові англійські слова та вимову вголос.';
  if (s.includes('ядс') || s.includes('досліджу')) {
    return 'Обговорити тему природи з підручника та підготувати відповідь.';
  }
  if (s.includes('малюван')) return 'Підготувати альбом, олівці або фарби та завершити малюнок.';
  if (s.includes('прац')) return 'Підготувати кольоровий папір, ножиці й клей для творчої роботи.';
  return roomOrNote
    ? `Підготуватися до уроку (${roomOrNote}).`
    : 'Виконати завдання вчителя та підготувати підручник.';
}

/**
 * Ensures homework cards exist for a target school date from the current WeeklySchedule,
 * completely excluding Physical Education (Фіз-ра / Фізкультура).
 */
export function buildScheduleTasksForDate(
  dateIso: string,
  schoolDay: DayOfWeek,
  schedule: WeeklySchedule,
  existingTasks: HomeworkTask[]
): HomeworkTask[] {
  const dayLessons = (schedule[schoolDay] ?? []).filter(
    (lesson) => !isExcludedHomeworkSubject(lesson.subject)
  );
  const scheduledSubjects = new Set(
    dayLessons.map((lesson) => lesson.subject.trim().toLowerCase())
  );

  const existingForDate = existingTasks.filter((t) => t.dateIso === dateIso);
  // Strictly show only tasks whose subject actually appears in this day's schedule
  const customTasks = existingForDate.filter(
    (t) => t.isCustom && scheduledSubjects.has(t.subject.trim().toLowerCase())
  );

  const generated: HomeworkTask[] = dayLessons.map((lesson) => {
    const stableId = `hw-${dateIso}-${lesson.id}`;
    const prev =
      existingForDate.find((t) => t.id === stableId) ??
      existingForDate.find(
        (t) => !t.isCustom && t.lessonNumber === lesson.lessonNumber && t.subject === lesson.subject
      );

    if (prev) {
      return {
        ...prev,
        id: stableId,
        subject: lesson.subject,
        lessonNumber: lesson.lessonNumber,
      };
    }

    return {
      id: stableId,
      dateIso,
      schoolDay,
      lessonNumber: lesson.lessonNumber,
      subject: lesson.subject,
      assignmentText: getDefaultAssignmentForSubject(lesson.subject, lesson.roomOrNote),
      checkedDone: false,
      hasPhoto: false,
      isCustom: false,
    };
  });

  const merged = [...generated, ...customTasks].sort((a, b) => a.lessonNumber - b.lessonNumber);
  return merged;
}

export function doesSubjectRequirePhoto(subject: string): boolean {
  if (isExcludedHomeworkSubject(subject)) return false;
  // All homework subjects, including Reading (Читання) and English (Англійська мова), require a photo
  return true;
}

export function isHomeworkTaskCompleted(task: HomeworkTask): boolean {
  if (!doesSubjectRequirePhoto(task.subject)) {
    return task.checkedDone;
  }
  return task.checkedDone && task.hasPhoto;
}

export function computeAcademicYearProgress(
  startIso: string,
  endIso: string,
  now: Date = new Date()
): {
  percent: number;
  daysPassed: number;
  daysTotal: number;
  daysRemaining: number;
  isFinished: boolean;
} {
  const parse = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y || 2026, (m || 9) - 1, d || 1).getTime();
  };
  const startMs = parse(startIso);
  const endMs = Math.max(startMs + 86_400_000, parse(endIso));
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 86_400_000;

  const daysTotal = Math.max(1, Math.round((endMs - startMs) / dayMs));
  const rawPassed = Math.round((todayMs - startMs) / dayMs);
  const daysPassed = Math.max(0, Math.min(daysTotal, rawPassed));
  const daysRemaining = Math.max(0, Math.round((endMs - todayMs) / dayMs));
  const percent = Math.max(0, Math.min(100, Math.round((daysPassed / daysTotal) * 100)));

  return {
    percent,
    daysPassed,
    daysTotal,
    daysRemaining,
    isFinished: todayMs >= endMs,
  };
}
