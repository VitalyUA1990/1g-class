import { Award, BookCheck, Medal, Star, Trophy } from 'lucide-react';
import { DICTIONARY_ENTRIES } from '../data/curriculum';
import { StudentProgress, SubjectId } from '../types';
import { HuntrixHeroAvatar } from './HuntrixTeam';

interface AchievementsViewProps {
  progress: StudentProgress;
  totalTopicsCount: number;
}

const SUBJECT_NAMES: Record<SubjectId, string> = {
  ukrainian: 'Українська мова',
  math: 'Математика',
  nature: 'Я досліджую світ',
  english: 'Англійська мова',
};

export function AchievementsView({ progress, totalTopicsCount }: AchievementsViewProps) {
  const topicsTestedCount = Object.keys(progress.quizBestScores).length;
  const bestScoresValues = Object.values(progress.quizBestScores);
  const avgScore =
    bestScoresValues.length > 0
      ? Math.round(bestScoresValues.reduce((sum, v) => sum + v, 0) / bestScoresValues.length)
      : 0;
  const highNinetyCount = bestScoresValues.filter((score) => score >= 90).length;

  const badges = [
    {
      id: 'first-star',
      title: 'Перша зірочка',
      desc: 'Заробити першу зірочку за навчання або гру',
      unlocked: progress.starsEarned >= 1,
      icon: Star,
    },
    {
      id: 'word-explorer',
      title: 'Друг словничка',
      desc: 'Вивчити щонайменше 5 слів зі словничка',
      unlocked: progress.learnedWords.length >= 5,
      icon: BookCheck,
    },
    {
      id: 'sentence-master',
      title: 'Майстер речень',
      desc: 'Скласти 3 речення у модулі «Збери речення»',
      unlocked: progress.sentencesBuilt >= 3,
      icon: Award,
    },
    {
      id: 'smart-student',
      title: 'Учень Розумного помічника',
      desc: 'Завершити мініурок із підсумковою грою',
      unlocked: progress.smartLessonsCompleted >= 1,
      icon: Medal,
    },
    {
      id: 'gamer',
      title: 'Ігровий дослідник',
      desc: 'Зіграти щонайменше 5 навчальних ігор',
      unlocked: progress.gamesPlayed >= 5,
      icon: Trophy,
    },
    {
      id: 'topic-tester',
      title: 'Знавець підручників',
      desc: 'Скласти тести з 5 різних тем підручників',
      unlocked: topicsTestedCount >= 5,
      icon: Award,
    },
    {
      id: 'excellent-90',
      title: 'Відмінник 90+',
      desc: 'Отримати 90 або більше балів у тесті',
      unlocked: highNinetyCount >= 1,
      icon: Medal,
    },
    {
      id: 'superstar',
      title: 'Суперзірка 1-Г',
      desc: 'Набрати 150 балів успішності',
      unlocked: progress.points >= 150,
      icon: Trophy,
    },
  ];

  const subjectStats = (['ukrainian', 'math', 'nature', 'english'] as SubjectId[]).map((sub) => {
    const attempts = progress.quizHistory.filter((h) => h.subject === sub);
    const avg =
      attempts.length > 0
        ? Math.round(attempts.reduce((s, a) => s + a.score100, 0) / attempts.length)
        : 0;
    return {
      subject: sub,
      label: SUBJECT_NAMES[sub],
      attemptsCount: attempts.length,
      avgScore: avg,
    };
  });

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-[#121633] via-[#1C2352] to-[#2B1B4A] p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-bold text-amber-300">
              HUNTR/X Зал слави · Румі, Міра та Зої пишаються тобою!
            </div>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-white sm:text-3xl">
              Досягнення та зірочки Ніки · 1-Г
            </h1>
            <p className="mt-1 text-sm text-indigo-200">
              Усі бали, нагороди, фото домашніх робіт та історія тестів Ніки збережені офлайн на пристрої
            </p>
          </div>
          <div className="flex items-center -space-x-2 shrink-0">
            <HuntrixHeroAvatar heroId="zoey" sizeClass="h-14 w-14" roundedClass="rounded-full" />
            <HuntrixHeroAvatar heroId="rumi" sizeClass="h-16 w-16" roundedClass="rounded-full" />
            <HuntrixHeroAvatar heroId="mira" sizeClass="h-14 w-14" roundedClass="rounded-full" />
          </div>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-blue-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Загальні бали</div>
          <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-[#0057B7]">
            {progress.points}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="text-xs font-medium text-amber-900">Зірочки</div>
          <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-amber-600">
            {progress.starsEarned} ★
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Складено тем підручників</div>
          <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {topicsTestedCount} / {totalTopicsCount}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Середній бал (1–100)</div>
          <div className="mt-1.5 font-mono text-3xl font-bold tabular-nums text-emerald-700">
            {avgScore > 0 ? avgScore : '—'}
          </div>
        </div>
      </div>

      {/* Badges */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Нагороди учня</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-5 ${
                  badge.unlocked
                    ? 'border-amber-300 bg-amber-50/60'
                    : 'border-slate-200 bg-slate-50 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon
                    className={`h-7 w-7 ${badge.unlocked ? 'text-amber-500' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-xs font-bold ${
                      badge.unlocked ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {badge.unlocked ? 'Отримано' : 'Попереду'}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-slate-900">
                  {badge.title}
                </h3>
                <p className="mt-1 text-xs text-slate-600">{badge.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Activity & Subject Stats */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Статистика за предметами</h2>
          <div className="space-y-3">
            {subjectStats.map((st) => (
              <div
                key={st.subject}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">{st.label}</div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    Спроб тестування: {st.attemptsCount}
                  </div>
                </div>
                <div className="font-mono text-base font-bold tabular-nums text-[#0057B7]">
                  {st.avgScore > 0 ? `${st.avgScore} / 100` : '—'}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Активність навчання</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Вивчено слів</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {progress.learnedWords.length} / {DICTIONARY_ENTRIES.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Складено речень</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {progress.sentencesBuilt}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Уроків помічника</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {progress.smartLessonsCompleted}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Навчальних ігор</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {progress.gamesPlayed}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Full Test History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">Історія результатів тестів</h2>
        {progress.quizHistory.length === 0 ? (
          <p className="text-sm text-slate-500">
            Ти ще не складав тестів за темами підручників. Перейди до розділу «Тести», щоб спробувати!
          </p>
        ) : (
          <div className="space-y-2.5">
            {progress.quizHistory.slice(0, 30).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div>
                  <div className="text-xs font-bold text-[#0057B7]">{item.textbookTitle}</div>
                  <div className="text-sm font-bold text-slate-900">{item.topicTitle}</div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {new Date(item.dateIso).toLocaleString('uk-UA', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-lg font-bold text-emerald-700">{item.score100} / 100</div>
                  <div className="text-xs text-slate-600">
                    {item.correctCount} з {item.totalCount} правильно
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
