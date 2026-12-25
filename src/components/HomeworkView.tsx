import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Crown,
  Gift,
  History,
  Image as ImageIcon,
  Lock,
  Medal,
  NotebookPen,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import { DAY_NAMES_UK } from '../data/scheduleAndCalendar';
import { DayOfWeek, HomeworkSettings, HomeworkTask, WeeklySchedule } from '../types';
import {
  compressPhotoToDataUrl,
  deleteHomeworkPhoto,
  loadAllHomeworkPhotos,
  saveHomeworkPhoto,
} from '../utils/homeworkDb';
import {
  buildScheduleTasksForDate,
  computeAcademicYearProgress,
  doesSubjectRequirePhoto,
  formatUkrainianDate,
  getNextSchoolDateInfo,
  isExcludedHomeworkSubject,
  isHomeworkTaskCompleted,
} from '../utils/homeworkHelpers';
import {
  playGentleRetryChime,
  playSoftTap,
  playSuccessChime,
  playVictoryFanfare,
} from '../utils/soundEffects';
import { speakText } from '../utils/speech';
import { HuntrixHeroAvatar } from './HuntrixTeam';

interface HomeworkViewProps {
  schedule: WeeklySchedule;
  tasks: HomeworkTask[];
  settings: HomeworkSettings;
  chimesEnabled: boolean;
  onSaveTasks: (next: HomeworkTask[]) => void;
  onSaveSettings: (next: HomeworkSettings) => void;
  onRewardStar: (stars: number, points?: number) => void;
}

type HomeworkTab = 'tomorrow' | 'trail' | 'history';

const TRAIL_STATIONS = [
  { pct: 0, label: 'Старт 1-Г', icon: '🎒', note: 'Вересень' },
  { pct: 12, label: 'Перші букви', icon: '📖', note: 'Осінь' },
  { pct: 25, label: 'Зоряний чверть-крок', icon: '⭐', note: 'Кінець I чверті' },
  { pct: 38, label: 'Зимові свята', icon: '🎁', note: 'Грудень' },
  { pct: 50, label: 'Екватор року!', icon: '🏅', note: 'Середина шляху' },
  { pct: 62, label: 'Весняні квіти', icon: '🌷', note: 'Березень' },
  { pct: 75, label: 'Майже фініш', icon: '🚀', note: 'Квітень' },
  { pct: 88, label: 'Скарбничка знань', icon: '💎', note: 'Травень' },
  { pct: 100, label: 'Фініш 1 класу!', icon: '🏆', note: 'Канікули!' },
];

export function HomeworkView({
  schedule,
  tasks,
  settings,
  chimesEnabled,
  onSaveTasks,
  onSaveSettings,
  onRewardStar,
}: HomeworkViewProps) {
  const [activeTab, setActiveTab] = useState<HomeworkTab>('tomorrow');
  const nextSchool = useMemo(() => getNextSchoolDateInfo(new Date()), []);

  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [previewPhoto, setPreviewPhoto] = useState<{ title: string; url: string } | null>(null);
  const [celebrationOpen, setCelebrationOpen] = useState(false);

  // Parent Mode state
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [parentSelectedDay, setParentSelectedDay] = useState<DayOfWeek>(nextSchool.schoolDay);
  const [newTaskSubject, setNewTaskSubject] = useState('');
  const [newTaskText, setNewTaskText] = useState('');

  const fileInputCameraRef = useRef<HTMLInputElement | null>(null);
  const fileInputGalleryRef = useRef<HTMLInputElement | null>(null);
  const pendingPhotoTaskIdRef = useRef<string | null>(null);

  // Auto-ensure next school day tasks exist based on schedule (excluding PE!)
  const nextDayScheduledSubjects = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const lesson of schedule[nextSchool.schoolDay] ?? []) {
      if (isExcludedHomeworkSubject(lesson.subject)) continue;
      const key = lesson.subject.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(lesson.subject);
      }
    }
    return list;
  }, [schedule, nextSchool.schoolDay]);

  const [customSubjectNotice, setCustomSubjectNotice] = useState('');

  const nextDayTasks = useMemo(
    () => buildScheduleTasksForDate(nextSchool.dateIso, nextSchool.schoolDay, schedule, tasks),
    [nextSchool.dateIso, nextSchool.schoolDay, schedule, tasks]
  );

  // Persist initial generated schedule cards if missing
  useEffect(() => {
    const existingIds = new Set(tasks.map((t) => t.id));
    const missing = nextDayTasks.filter((t) => !existingIds.has(t.id));
    if (missing.length > 0) {
      onSaveTasks([...tasks, ...missing]);
    }
  }, [nextDayTasks, tasks, onSaveTasks]);

  // Load saved local photos from IndexedDB
  useEffect(() => {
    const photoTaskIds = tasks.filter((t) => t.hasPhoto).map((t) => t.id);
    if (photoTaskIds.length === 0) return;
    let cancelled = false;
    loadAllHomeworkPhotos(photoTaskIds).then((map) => {
      if (!cancelled) {
        setPhotoUrls((prev) => ({ ...prev, ...map }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [tasks]);

  const completedNextCount = nextDayTasks.filter(isHomeworkTaskCompleted).length;
  const allNextCompleted = nextDayTasks.length > 0 && completedNextCount === nextDayTasks.length;

  // Trigger animated reward when all daily tasks are completed (checked + photo) for the first time on this date
  useEffect(() => {
    if (
      allNextCompleted &&
      !settings.celebratedDates.includes(nextSchool.dateIso)
    ) {
      onSaveSettings({
        ...settings,
        celebratedDates: [...settings.celebratedDates, nextSchool.dateIso],
      });
      onRewardStar(5, 30);
      playVictoryFanfare(chimesEnabled);
      setCelebrationOpen(true);
    }
  }, [allNextCompleted, settings, nextSchool.dateIso, chimesEnabled, onSaveSettings, onRewardStar]);

  const upsertTasksForDate = (dateIso: string, updatedDayTasks: HomeworkTask[]) => {
    const others = tasks.filter((t) => t.dateIso !== dateIso);
    onSaveTasks([...others, ...updatedDayTasks]);
  };

  const handleToggleChecked = (taskId: string) => {
    playSoftTap(chimesEnabled);
    const updated = nextDayTasks.map((t) => {
      if (t.id !== taskId) return t;
      const nextChecked = !t.checkedDone;
      const needsPhoto = doesSubjectRequirePhoto(t.subject);
      const nowComplete = nextChecked && (!needsPhoto || t.hasPhoto);
      if (nowComplete) playSuccessChime(chimesEnabled);
      return {
        ...t,
        checkedDone: nextChecked,
        completedAt: nowComplete ? new Date().toISOString() : undefined,
      };
    });
    upsertTasksForDate(nextSchool.dateIso, updated);
  };

  const handleRequestPhoto = (taskId: string, mode: 'camera' | 'gallery') => {
    pendingPhotoTaskIdRef.current = taskId;
    if (mode === 'camera') {
      fileInputCameraRef.current?.click();
    } else {
      fileInputGalleryRef.current?.click();
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const taskId = pendingPhotoTaskIdRef.current;
    if (!file || !taskId) return;

    const dataUrl = await compressPhotoToDataUrl(file);
    await saveHomeworkPhoto(taskId, dataUrl);
    setPhotoUrls((prev) => ({ ...prev, [taskId]: dataUrl }));

    const updated = nextDayTasks.map((t) => {
      if (t.id !== taskId) return t;
      const nowComplete = t.checkedDone && true;
      return {
        ...t,
        hasPhoto: true,
        photoUpdatedAt: new Date().toISOString(),
        completedAt: nowComplete ? new Date().toISOString() : t.completedAt,
      };
    });
    upsertTasksForDate(nextSchool.dateIso, updated);
    playSuccessChime(chimesEnabled);
  };

  const handleDeletePhoto = async (taskId: string) => {
    await deleteHomeworkPhoto(taskId);
    setPhotoUrls((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });
    const updated = nextDayTasks.map((t) =>
      t.id === taskId
        ? { ...t, hasPhoto: false, photoUpdatedAt: undefined, completedAt: undefined }
        : t
    );
    upsertTasksForDate(nextSchool.dateIso, updated);
  };

  const handleUpdateAssignmentText = (taskId: string, text: string) => {
    const updated = nextDayTasks.map((t) =>
      t.id === taskId ? { ...t, assignmentText: text } : t
    );
    upsertTasksForDate(nextSchool.dateIso, updated);
  };

  const handleAddCustomTask = () => {
    const subj = newTaskSubject.trim();
    const txt = newTaskText.trim();
    if (!subj || !txt) return;
    if (isExcludedHomeworkSubject(subj)) {
      setCustomSubjectNotice('Фізкультура виключена з домашніх завдань.');
      playGentleRetryChime(chimesEnabled);
      return;
    }
    const matchesSchedule = nextDayScheduledSubjects.some(
      (s) => s.trim().toLowerCase() === subj.toLowerCase()
    );
    if (!matchesSchedule) {
      setCustomSubjectNotice(
        `Предмета «${subj}» немає у розкладі на ${nextSchool.dayName.toLowerCase()}. Оберіть урок зі списку вище.`
      );
      playGentleRetryChime(chimesEnabled);
      return;
    }
    setCustomSubjectNotice('');
    const created: HomeworkTask = {
      id: `hw-custom-${Date.now()}`,
      dateIso: nextSchool.dateIso,
      schoolDay: nextSchool.schoolDay,
      lessonNumber: nextDayTasks.length + 1,
      subject: subj,
      assignmentText: txt,
      checkedDone: false,
      hasPhoto: false,
      isCustom: true,
    };
    upsertTasksForDate(nextSchool.dateIso, [...nextDayTasks, created]);
    setNewTaskSubject('');
    setNewTaskText('');
    playSuccessChime(chimesEnabled);
  };

  const handleDeleteCustomTask = async (taskId: string) => {
    await deleteHomeworkPhoto(taskId);
    upsertTasksForDate(
      nextSchool.dateIso,
      nextDayTasks.filter((t) => t.id !== taskId)
    );
  };

  const handleUnlockParent = () => {
    if (pinInput.trim() === settings.parentPin) {
      setParentUnlocked(true);
      setShowPinPrompt(false);
      setPinError(false);
      setPinInput('');
      playSuccessChime(chimesEnabled);
    } else {
      setPinError(true);
      playGentleRetryChime(chimesEnabled);
    }
  };

  // History grouped by date (only tasks that have photo or completion)
  const historyGroups = useMemo(() => {
    const relevant = tasks.filter(
      (t) => !isExcludedHomeworkSubject(t.subject) && (t.checkedDone || t.hasPhoto)
    );
    const byDate = new Map<string, HomeworkTask[]>();
    for (const item of relevant) {
      const list = byDate.get(item.dateIso) ?? [];
      list.push(item);
      byDate.set(item.dateIso, list);
    }
    return Array.from(byDate.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([dateIso, items]) => ({
        dateIso,
        items: items.sort((a, b) => a.lessonNumber - b.lessonNumber),
        completedCount: items.filter(isHomeworkTaskCompleted).length,
      }));
  }, [tasks]);

  const totalCompletedAllTime = useMemo(
    () => tasks.filter((t) => !isExcludedHomeworkSubject(t.subject) && isHomeworkTaskCompleted(t)).length,
    [tasks]
  );

  const yearTrail = useMemo(
    () =>
      computeAcademicYearProgress(
        settings.academicYearStartDate,
        settings.academicYearEndDate,
        new Date()
      ),
    [settings.academicYearStartDate, settings.academicYearEndDate]
  );

  return (
    <div className="space-y-6">
      {/* Hidden native inputs for camera capture and gallery selection */}
      <input
        ref={fileInputCameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={fileInputGalleryRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Top HUNTR/X Header + Parent Mode Toggle */}
      <div className="rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-[#121633] via-[#1C2352] to-[#2B1B4A] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <HuntrixHeroAvatar heroId="rumi" sizeClass="h-16 w-16 sm:h-20 sm:w-20" />
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
                <NotebookPen className="h-4 w-4" aria-hidden="true" />
                HUNTR/X Щоденник Ніки · Румі й команда допомагають
              </div>
              <h1 className="mt-0.5 font-display text-2xl font-bold text-white sm:text-3xl">
                Домашні завдання для Ніки
              </h1>
              <p className="mt-1 text-sm text-indigo-200">
                Показано лише предмети за розкладом на {nextSchool.dayName.toLowerCase()} · Потрібні відмітка і фото (у т.ч. Читання й Англійська) · Фізкультура виключена
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {parentUnlocked ? (
              <button
                type="button"
                onClick={() => setParentUnlocked(false)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-teal-300"
              >
                <Unlock className="h-4 w-4" aria-hidden="true" />
                Батьківський режим активний (Закрити)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowPinPrompt((v) => !v)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                <Lock className="h-4 w-4 text-amber-300" aria-hidden="true" />
                Батьківський режим
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Parent PIN Unlock Prompt */}
      {showPinPrompt && !parentUnlocked && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
              Вхід для батьків Ніки
            </div>
            <button
              type="button"
              onClick={() => setShowPinPrompt(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Скасувати
            </button>
          </div>
          <p className="text-xs text-slate-600">
            Введіть код батьківського доступу (за замовчуванням: <strong className="font-mono">{settings.parentPin}</strong>), щоб записувати завдання або змінити дату кінця навчального року.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleUnlockParent();
              }}
              placeholder="PIN-код"
              className="min-h-[44px] w-40 rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm font-bold"
            />
            <button
              type="button"
              onClick={handleUnlockParent}
              className="min-h-[44px] rounded-xl bg-[#0057B7] px-5 text-xs font-bold text-white hover:bg-blue-800"
            >
              Увійти
            </button>
            {pinError && (
              <span className="text-xs font-bold text-rose-600">
                Невірний код. Спробуйте ще раз!
              </span>
            )}
          </div>
        </div>
      )}

      {/* Parent Mode Panel */}
      {parentUnlocked && (
        <div className="rounded-3xl border-2 border-blue-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Панель батьків · Налаштування для Ніки
              </h2>
              <p className="text-xs text-slate-500">
                Редагуйте завдання на наступний день, додавайте додаткові вправи та задайте дату закінчення 2026/2027 року
              </p>
            </div>
          </div>

          {/* Academic Year End Date + Parent PIN Settings */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Початок 2026/2027 року
              </label>
              <input
                type="date"
                value={settings.academicYearStartDate}
                onChange={(e) =>
                  onSaveSettings({ ...settings, academicYearStartDate: e.target.value })
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Кінець 2026/2027 навчального року
              </label>
              <input
                type="date"
                value={settings.academicYearEndDate}
                onChange={(e) =>
                  onSaveSettings({ ...settings, academicYearEndDate: e.target.value })
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                PIN-код батьківського режиму
              </label>
              <input
                type="text"
                maxLength={8}
                value={settings.parentPin}
                onChange={(e) =>
                  onSaveSettings({ ...settings, parentPin: e.target.value || '1234' })
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm font-bold"
              />
            </div>
          </div>

          {/* Add Extra Homework Task (Strictly limited to scheduled lessons for next day) */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-800">
              Додати завдання за розкладом на {nextSchool.dayName.toLowerCase()} ({nextSchool.formattedDate})
            </h3>
            <p className="text-xs text-slate-500">
              Оберіть предмет, який точно є у розкладі цього дня (якщо уроку немає — домашка за нього не показується):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {nextDayScheduledSubjects.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => {
                    setNewTaskSubject(subj);
                    setCustomSubjectNotice('');
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                    newTaskSubject === subj
                      ? 'border-[#0057B7] bg-blue-50 text-[#0057B7]'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                value={newTaskSubject}
                onChange={(e) => {
                  setNewTaskSubject(e.target.value);
                  setCustomSubjectNotice('');
                }}
                placeholder="Оберіть предмет із розкладу вище"
                className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm sm:col-span-4"
              />
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="Що саме потрібно виконати Ніці..."
                className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm sm:col-span-6"
              />
              <button
                type="button"
                onClick={handleAddCustomTask}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0057B7] px-4 text-xs font-bold text-white hover:bg-blue-800 sm:col-span-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Додати
              </button>
            </div>
            {customSubjectNotice && (
              <p className="text-xs font-bold text-rose-600">{customSubjectNotice}</p>
            )}
          </div>

          {/* Quick Preview of Weekly Lessons without PE */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div className="text-xs font-bold text-slate-600">
              Предмети розкладу без фізкультури (для орієнтира):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {([1, 2, 3, 4, 5] as DayOfWeek[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setParentSelectedDay(d)}
                  className={`min-h-[36px] rounded-xl px-3 text-xs font-bold ${
                    parentSelectedDay === d
                      ? 'bg-[#0057B7] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {DAY_NAMES_UK[d]}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate-700">
              {(schedule[parentSelectedDay] ?? [])
                .filter((l) => !isExcludedHomeworkSubject(l.subject))
                .map((l) => (
                  <span
                    key={l.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold"
                  >
                    {l.lessonNumber}. {l.subject}
                  </span>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1.5">
        <button
          type="button"
          onClick={() => {
            playSoftTap(chimesEnabled);
            setActiveTab('tomorrow');
          }}
          className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
            activeTab === 'tomorrow'
              ? 'bg-white text-[#0057B7] shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Calendar className="h-4 w-4" aria-hidden="true" />
          Наступний день ({completedNextCount}/{nextDayTasks.length})
        </button>
        <button
          type="button"
          onClick={() => {
            playSoftTap(chimesEnabled);
            setActiveTab('trail');
          }}
          className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
            activeTab === 'trail'
              ? 'bg-white text-amber-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
          Стежка року 2026/2027 ({yearTrail.percent}%)
        </button>
        <button
          type="button"
          onClick={() => {
            playSoftTap(chimesEnabled);
            setActiveTab('history');
          }}
          className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
            activeTab === 'history'
              ? 'bg-white text-emerald-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          Історія і фото ({historyGroups.length})
        </button>
      </div>

      {/* TAB 1: NEXT SCHOOL DAY HOMEWORK */}
      {activeTab === 'tomorrow' && (
        <div className="space-y-5">
          {/* Next School Day Status & Rules Card */}
          <div className="rounded-3xl border border-blue-200 bg-gradient-to-r from-blue-50 via-white to-amber-50 p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#0057B7]">
                  Наступний навчальний день за календарем
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  {nextSchool.dayName} · {nextSchool.formattedDate}
                </h2>
                <p className="text-xs font-medium text-slate-600">
                  Ніко, тут показані <strong>лише уроки за розкладом</strong> на {nextSchool.dayName.toLowerCase()}. Кожне завдання (у тому числі <strong>Читання</strong> та <strong>Англійська мова</strong>) зараховується після <strong>відмітки</strong> та <strong>фото роботи</strong>!
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `Привіт, Ніко! На ${nextSchool.dayName} у тебе ${nextDayTasks.length} домашніх завдань: ${nextDayTasks
                        .map((t) => `${t.subject}: ${t.assignmentText}`)
                        .join('. ')}`,
                      'uk-UA'
                    )
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Volume2 className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
                  Озвучити
                </button>
                <div className="rounded-2xl border border-blue-200 bg-white px-4 py-2 text-center">
                  <div className="font-mono text-xl font-extrabold text-[#0057B7] tabular-nums">
                    {completedNextCount}/{nextDayTasks.length}
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">Зараховано</div>
                </div>
              </div>
            </div>

            <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0057B7] to-emerald-500 transition-all duration-300"
                style={{
                  width: `${
                    nextDayTasks.length > 0
                      ? Math.round((completedNextCount / nextDayTasks.length) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {/* All Tasks Completed Trophy Banner */}
          {allNextCompleted && (
            <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-r from-amber-50 via-yellow-50 to-emerald-50 p-6 shadow-sm">
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-slate-900 shadow-sm animate-gentle-float">
                  <Trophy className="h-9 w-9" aria-hidden="true" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <Medal className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    Усі завдання на {nextSchool.dayName.toLowerCase()} виконано!
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    Молодець, Ніко! Ти впоралася на всі 100%!
                  </h3>
                  <p className="text-xs font-medium text-slate-700">
                    Ніка отримала золотий кубок дня та +5 зірочок у свою скарбничку!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCelebrationOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-amber-400 px-5 text-xs font-extrabold text-slate-900 hover:bg-amber-300"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Переглянути нагороду
                </button>
              </div>
            </div>
          )}

          {/* Subject Task Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {nextDayTasks.map((task) => {
              const requiresPhoto = doesSubjectRequirePhoto(task.subject);
              const completed = isHomeworkTaskCompleted(task);
              const photoUrl = photoUrls[task.id];

              return (
                <div
                  key={task.id}
                  className={`flex flex-col justify-between rounded-3xl border-2 p-5 transition-colors ${
                    completed
                      ? 'border-emerald-400 bg-emerald-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-extrabold ${
                            completed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-blue-50 text-[#0057B7] border border-blue-200'
                          }`}
                        >
                          {task.lessonNumber}
                        </span>
                        <div>
                          <h3 className="font-display text-lg font-bold text-slate-900">
                            {task.subject}
                          </h3>
                          <div className="text-xs font-semibold text-slate-500">
                            {completed
                              ? 'Зараховано для Ніки!'
                              : !task.checkedDone && !task.hasPhoto
                                ? 'Потрібна відмітка та фото роботи'
                                : !task.checkedDone
                                  ? 'Залишилось поставити відмітку'
                                  : 'Залишилось сфотографувати роботу'}
                          </div>
                        </div>
                      </div>

                      {task.isCustom && parentUnlocked && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteCustomTask(task.id)}
                          aria-label="Видалити завдання"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {/* Assignment description (editable in Parent Mode) */}
                    {parentUnlocked ? (
                      <textarea
                        rows={2}
                        value={task.assignmentText}
                        onChange={(e) => handleUpdateAssignmentText(task.id, e.target.value)}
                        className="w-full rounded-xl border border-blue-200 bg-blue-50/30 p-3 text-sm font-medium text-slate-800 focus:border-[#0057B7] focus:outline-none"
                      />
                    ) : (
                      <p className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800">
                        {task.assignmentText}
                      </p>
                    )}

                    {/* Requirement Status Line */}
                    <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          task.checkedDone ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        1. Відмітка: {task.checkedDone ? 'Є' : 'Немає'}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          task.hasPhoto ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        <Camera className="h-4 w-4" aria-hidden="true" />
                        2. Фото: {task.hasPhoto ? 'Збережено' : 'Немає'}
                      </span>
                    </div>

                    {/* Saved Photo Preview (shown only when subject uses photos or a legacy photo exists) */}
                    {photoUrl && (
                      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto({ title: task.subject, url: photoUrl })}
                          className="block w-full text-left"
                        >
                          <img
                            src={photoUrl}
                            alt={`Виконана робота Ніки з предмета ${task.subject}`}
                            className="h-40 w-full object-cover"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePhoto(task.id)}
                          aria-label="Видалити фото роботи"
                          className="absolute top-2 right-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900/75 text-white hover:bg-rose-600"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Interactive Controls: Checkmark + (Camera Photo for non-reading subjects) */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => handleToggleChecked(task.id)}
                      className={`inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-extrabold transition-colors ${
                        task.checkedDone
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      {task.checkedDone ? 'Виконано ✓' : 'Відмітити виконання'}
                    </button>

                    {requiresPhoto && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRequestPhoto(task.id, 'camera')}
                          className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#0057B7] px-3.5 text-xs font-bold text-white hover:bg-blue-800"
                        >
                          <Camera className="h-4 w-4" aria-hidden="true" />
                          Фотографувати роботу
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRequestPhoto(task.id, 'gallery')}
                          aria-label="Обрати фото з пристрою"
                          className="inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        >
                          <ImageIcon className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: ACADEMIC YEAR 2026/2027 PROGRESS TRAIL */}
      {activeTab === 'trail' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-amber-300 bg-gradient-to-br from-amber-50 via-white to-sky-50 p-6 sm:p-7 space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <Crown className="h-4 w-4 text-amber-500" aria-hidden="true" />
                  Велика стежка до кінця 2026/2027 навчального року
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Подорож Ніки до літніх канікул!
                </h2>
                <p className="text-xs font-medium text-slate-600">
                  Дата фінішу: <strong>{formatUkrainianDate(settings.academicYearEndDate)}</strong>{' '}
                  (можна змінити в Батьківському режимі)
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl border border-blue-200 bg-white px-3.5 py-2.5">
                  <div className="font-mono text-xl font-extrabold text-[#0057B7] tabular-nums">
                    {yearTrail.percent}%
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">Пройдено</div>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-white px-3.5 py-2.5">
                  <div className="font-mono text-xl font-extrabold text-amber-600 tabular-nums">
                    {yearTrail.daysRemaining}
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">Днів до фінішу</div>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-white px-3.5 py-2.5">
                  <div className="font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
                    {totalCompletedAllTime}
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">Домашок</div>
                </div>
              </div>
            </div>

            {/* Bright Stepping Trail Bar */}
            <div className="space-y-2">
              <div className="relative h-5 w-full overflow-hidden rounded-full border border-amber-200 bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0057B7] via-amber-400 to-emerald-500 transition-all duration-500"
                  style={{ width: `${Math.max(4, yearTrail.percent)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-600 tabular-nums">
                <span>Старт: {formatUkrainianDate(settings.academicYearStartDate)}</span>
                <span>
                  Днів позаду: {yearTrail.daysPassed} з {yearTrail.daysTotal}
                </span>
                <span>Фініш: {formatUkrainianDate(settings.academicYearEndDate)}</span>
              </div>
            </div>

            {/* Visual Milestone Stations */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
              {TRAIL_STATIONS.map((st, idx) => {
                const reached = yearTrail.percent >= st.pct;
                const isNext =
                  !reached &&
                  (idx === 0 || yearTrail.percent >= TRAIL_STATIONS[idx - 1].pct);

                return (
                  <div
                    key={st.label}
                    className={`flex items-center gap-3 rounded-2xl border-2 p-4 transition-all ${
                      reached
                        ? 'border-emerald-400 bg-emerald-50/70'
                        : isNext
                          ? 'border-amber-400 bg-amber-50'
                          : 'border-slate-200 bg-white/80 opacity-80'
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${
                        reached
                          ? 'bg-emerald-600 text-white'
                          : isNext
                            ? 'bg-amber-400 text-slate-900'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                      aria-hidden="true"
                    >
                      {st.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-slate-500">{st.note}</span>
                        <span className="font-mono tabular-nums text-[#0057B7]">{st.pct}%</span>
                      </div>
                      <div className="font-display text-sm font-bold text-slate-900 truncate">
                        {st.label}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] font-bold">
                        {reached ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            Станцію пройдено, Ніко!
                          </span>
                        ) : isNext ? (
                          <span className="inline-flex items-center gap-1 text-amber-800">
                            <Gift className="h-3.5 w-3.5 text-rose-500" />
                            Наступна мета Ніки
                          </span>
                        ) : (
                          <span className="text-slate-400">Попереду на стежці</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl border border-blue-100 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Award className="h-8 w-8 text-amber-500 shrink-0" aria-hidden="true" />
                <div className="text-xs sm:text-sm font-semibold text-slate-700">
                  Ніко, ти вже виконала <strong className="text-[#0057B7]">{totalCompletedAllTime}</strong> домашніх завдань та здобула{' '}
                  <strong className="text-amber-600">{settings.celebratedDates.length}</strong> денних кубків!
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    `Ніко, до кінця першого класу залишилося ${yearTrail.daysRemaining} днів! Ти вже пройшла ${yearTrail.percent} відсотків великої стежки знань. Молодець!`,
                    'uk-UA'
                  )
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0057B7] px-4 text-xs font-bold text-white hover:bg-blue-800"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Озвучити стежку
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HISTORY & SAVED PHOTOS */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {historyGroups.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-2">
              <BookOpen className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Історія виконаних робіт поки порожня
              </h2>
              <p className="text-sm text-slate-600">
                Коли Ніка поставить відмітку про виконання або зробить фото роботи, усе збережеться тут.
              </p>
            </div>
          ) : (
            historyGroups.map((group) => (
              <div
                key={group.dateIso}
                className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {formatUkrainianDate(group.dateIso)}
                    </h3>
                    <div className="text-xs font-semibold text-slate-500 tabular-nums">
                      Зараховано: {group.completedCount} з {group.items.length} завдань
                    </div>
                  </div>
                  {group.completedCount === group.items.length && group.items.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900">
                      <Trophy className="h-4 w-4 text-amber-600" aria-hidden="true" />
                      Кубок дня Ніки
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((item) => {
                    const url = photoUrls[item.id];
                    const done = isHomeworkTaskCompleted(item);
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-slate-900">
                            {item.subject}
                          </span>
                          <span
                            className={`text-[11px] font-bold ${
                              done ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {done ? 'Зараховано ✓' : 'Частково'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">{item.assignmentText}</p>
                        {url && (
                          <button
                            type="button"
                            onClick={() => setPreviewPhoto({ title: item.subject, url })}
                            className="block w-full overflow-hidden rounded-xl border border-slate-200 bg-white"
                          >
                            <img
                              src={url}
                              alt={`Фото домашньої роботи Ніки: ${item.subject}`}
                              className="h-32 w-full object-cover"
                            />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Animated Celebration Modal for Nika */}
      {celebrationOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
        >
          <div className="w-full max-w-md rounded-3xl border-4 border-amber-400 bg-white p-6 sm:p-8 text-center shadow-2xl space-y-5">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-900 shadow-lg animate-gentle-float">
              <Trophy className="h-14 w-14" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                <Medal className="h-4 w-4 text-amber-500" aria-hidden="true" />
                Золотий кубок дня
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Молодець, Ніко! Ти впоралася!
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Усі домашні завдання виконані! Ти отримуєш золотий кубок, зірочку та медаль старанної першокласниці 1-Г!
              </p>
            </div>
            <div className="flex justify-center gap-3 text-3xl" aria-hidden="true">
              <span>🏆</span>
              <span>⭐</span>
              <span>🥇</span>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() =>
                  speakText(
                    'Ура! Молодець, Ніко! Ти впоралася з усіма домашніми завданнями і отримуєш золотий кубок та зірочку!',
                    'uk-UA'
                  )
                }
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#0057B7] px-5 text-sm font-bold text-white hover:bg-blue-800"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Послухати привітання
              </button>
              <button
                type="button"
                onClick={() => setCelebrationOpen(false)}
                className="min-h-[46px] rounded-2xl bg-amber-400 px-5 text-sm font-extrabold text-slate-900 hover:bg-amber-300"
              >
                Ура! Дякую!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Photo Preview Modal */}
      {previewPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
        >
          <div className="relative max-h-[90dvh] w-full max-w-2xl overflow-hidden rounded-3xl bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Робота Ніки · {previewPhoto.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                aria-label="Закрити фото"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <img
              src={previewPhoto.url}
              alt={previewPhoto.title}
              className="max-h-[75dvh] w-full rounded-2xl object-contain bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
