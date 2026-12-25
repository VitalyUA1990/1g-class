import { useState } from 'react';
import { Crown, Music2, Sparkles, Swords, Volume2 } from 'lucide-react';
import { AppSection, SpecialModuleTab, SubjectId } from '../types';
import { speakText } from '../utils/speech';

export const HUNTRIX_POSTER_MAIN = './assets/aistudio/image_a22981ed.png';
export const HUNTRIX_POSTER_SQUAD = './assets/aistudio/image_5ac147e8.png';

export type HuntrixHeroId = 'rumi' | 'mira' | 'zoey';

export interface HuntrixHeroProfile {
  id: HuntrixHeroId;
  name: string;
  englishName: string;
  role: string;
  specialty: string;
  quoteForNika: string;
  cheerAudio: string;
  accentHex: string;
  cardBorder: string;
  badgeClass: string;
  btnClass: string;
  ringClass: string;
  transformOrigin: string;
  scale: number;
  targetSection: AppSection;
  targetSubject?: SubjectId;
  targetModule?: SpecialModuleTab;
  actionLabel: string;
}

export const HUNTRIX_HEROES: HuntrixHeroProfile[] = [
  {
    id: 'rumi',
    name: 'Румі',
    englishName: 'Rumi',
    role: 'Лідерка та головний голос HUNTR/X',
    specialty: 'Читання, Буквар, 130 казок і домашні завдання',
    quoteForNika:
      '«Ніко, твій голос і знання — найсильніша магія! Читай сміливо, і сцена знань підкориться тобі!»',
    cheerAudio:
      'Привіт, Ніко! Я Румі з гурту Хантрікс. Ти чудово читаєш і вже майже зібрала всі зірочки! Вперед до нових сторінок!',
    accentHex: '#FACC15',
    cardBorder: 'border-amber-300/80',
    badgeClass: 'bg-amber-400 text-slate-950',
    btnClass: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
    ringClass: 'ring-amber-400',
    transformOrigin: '46% 29%',
    scale: 2.65,
    targetSection: 'tales',
    actionLabel: 'Казки й читання з Румі',
  },
  {
    id: 'mira',
    name: 'Міра',
    englishName: 'Mira',
    role: 'Головна танцівниця і стратег бою',
    specialty: 'Математика, логіка, тести та 500 ігор',
    quoteForNika:
      '«Ніко, тримай ритм! Кожна розв’язана задачка та пройдена гра — це перемога команди HUNTR/X!»',
    cheerAudio:
      'Привіт, Ніко! Це Міра. Порахуємо числа й пройдемо найцікавіші ігри разом? Я знаю, ти впораєшся на всі сто!',
    accentHex: '#FB7185',
    cardBorder: 'border-rose-300/80',
    badgeClass: 'bg-rose-500 text-white',
    btnClass: 'bg-rose-500 text-white hover:bg-rose-600',
    ringClass: 'ring-rose-400',
    transformOrigin: '68% 28%',
    scale: 2.75,
    targetSection: 'games',
    actionLabel: 'Грати в ігри з Мірою',
  },
  {
    id: 'zoey',
    name: 'Зої',
    englishName: 'Zoey',
    role: 'Авторка текстів і дослідниця світу',
    specialty: 'Я досліджую світ, English, Словничок та Абетка',
    quoteForNika:
      '«Ніко, будь допитливою! Кожне нове слово українською чи англійською відкриває для тебе цілий світ!»',
    cheerAudio:
      'Гей, Ніко! Це Зої. Нумо вивчати нові слова, природу та англійську разом! Ти найкрутіша учениця першого Г класу!',
    accentHex: '#2DD4BF',
    cardBorder: 'border-teal-300/80',
    badgeClass: 'bg-teal-500 text-slate-950',
    btnClass: 'bg-teal-500 text-slate-950 hover:bg-teal-400',
    ringClass: 'ring-teal-400',
    transformOrigin: '21% 34%',
    scale: 2.75,
    targetSection: 'subjects',
    targetSubject: 'nature',
    actionLabel: 'Відкривати світ із Зої',
  },
];

export function getHeroById(id: HuntrixHeroId): HuntrixHeroProfile {
  return HUNTRIX_HEROES.find((h) => h.id === id) ?? HUNTRIX_HEROES[0];
}

export function HuntrixHeroAvatar({
  heroId,
  sizeClass = 'h-16 w-16',
  roundedClass = 'rounded-2xl',
}: {
  heroId: HuntrixHeroId;
  sizeClass?: string;
  roundedClass?: string;
}) {
  const hero = getHeroById(heroId);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#161B3A] ring-2 ${hero.ringClass} ${sizeClass} ${roundedClass}`}
    >
      {imgFailed ? (
        <div className="flex h-full w-full items-center justify-center font-display text-lg font-extrabold text-white">
          {hero.name[0]}
        </div>
      ) : (
        <img
          src={HUNTRIX_POSTER_MAIN}
          alt={`${hero.name} (${hero.englishName}) — героїня HUNTR/X`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top"
          style={{
            transform: `scale(${hero.scale})`,
            transformOrigin: hero.transformOrigin,
          }}
        />
      )}
    </div>
  );
}

export function HuntrixPosterStage() {
  const [posterMode, setPosterMode] = useState<'trio' | 'hunters'>('trio');
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-indigo-400/30 bg-[#121633] text-white shadow-xl lg:col-span-5">
      <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#181E47]">
        {failed ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
            <Swords className="h-10 w-10 text-amber-400" aria-hidden="true" />
            <div className="font-display text-xl font-bold">HUNTR/X · Румі, Міра і Зої</div>
          </div>
        ) : posterMode === 'trio' ? (
          <img
            src={HUNTRIX_POSTER_MAIN}
            alt="Героїні HUNTR/X: Зої, Румі та Міра"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
            style={{
              objectPosition: '47% 14%',
              transform: 'scale(1.13)',
              transformOrigin: '47% 18%',
            }}
          />
        ) : (
          <img
            src={HUNTRIX_POSTER_SQUAD}
            alt="K-Pop Demon Hunters: Румі, Міра, Зої та друзі"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
            style={{
              objectPosition: '50% 42%',
              transform: 'scale(1.66)',
              transformOrigin: '50% 45%',
            }}
          />
        )}

        {/* Measured bottom gradient scrim for legible overlay */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0D1026] via-[#0D1026]/75 to-transparent" />

        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              HUNTR/X · Зіркова команда Ніки
            </div>
            <div className="font-display text-base font-bold text-white">
              Зої · Румі · Міра
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              speakText(
                'Привіт, Ніко! Ми Румі, Міра та Зої з команди Хантрікс. Ти справжня зірка першого Г класу!',
                'uk-UA'
              )
            }
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-400 px-3 text-xs font-extrabold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            Голос тріо
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3">
        <div className="flex items-center gap-1 rounded-xl bg-white/10 p-1">
          <button
            type="button"
            onClick={() => setPosterMode('trio')}
            className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap ${
              posterMode === 'trio'
                ? 'bg-amber-400 text-slate-950'
                : 'text-indigo-100 hover:bg-white/10'
            }`}
          >
            Тріо HUNTR/X
          </button>
          <button
            type="button"
            onClick={() => setPosterMode('hunters')}
            className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap ${
              posterMode === 'hunters'
                ? 'bg-rose-500 text-white'
                : 'text-indigo-100 hover:bg-white/10'
            }`}
          >
            Афіша Demon Hunters
          </button>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-200">
          <Music2 className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
          1-Г · Ліцей №6
        </span>
      </div>
    </div>
  );
}

export function HuntrixSquadCards({
  onNavigate,
}: {
  onNavigate: (
    section: AppSection,
    subject?: SubjectId,
    moduleTab?: SpecialModuleTab,
    quizSubject?: SubjectId | 'all'
  ) => void;
}) {
  return (
    <section aria-label="Героїні HUNTR/X: Румі, Міра та Зої" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
            <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
            Твої наставниці на сцені знань
          </div>
          <h2 className="mt-0.5 font-display text-2xl font-bold text-slate-900">
            Команда HUNTR/X поруч із Нікою: Румі, Міра і Зої
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {HUNTRIX_HEROES.map((hero) => (
          <div
            key={hero.id}
            className={`flex flex-col justify-between rounded-3xl border ${hero.cardBorder} bg-white p-5 shadow-sm transition-transform hover:-translate-y-0.5`}
          >
            <div className="space-y-3.5">
              <div className="flex items-center gap-3.5">
                <HuntrixHeroAvatar heroId={hero.id} sizeClass="h-20 w-20" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {hero.name}
                    </h3>
                    <span className="text-xs font-bold text-slate-400">{hero.englishName}</span>
                  </div>
                  <p className="text-xs font-bold text-indigo-700">{hero.role}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">{hero.specialty}</p>
                </div>
              </div>

              <p className="rounded-2xl bg-indigo-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                {hero.quoteForNika}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => speakText(hero.cheerAudio, 'uk-UA')}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                <Volume2 className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                Голос
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate(hero.targetSection, hero.targetSubject, hero.targetModule)
                }
                className={`inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl px-3.5 text-xs font-extrabold transition-colors whitespace-nowrap ${hero.btnClass}`}
              >
                {hero.actionLabel}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
