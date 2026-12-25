import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Hammer,
  KeyRound,
  Link2,
  Lock,
  RotateCcw,
  Search,
  Train,
  Unlock,
  Volume2,
} from 'lucide-react';
import {
  playGentleRetryChime,
  playSoftTap,
  playSuccessChime,
  playVictoryFanfare,
} from '../../utils/soundEffects';
import { speakText } from '../../utils/speech';

export interface EngineBuilderProps {
  title: string;
  chimesEnabled: boolean;
  payload: Record<string, unknown>;
  onDone: (stars?: number, pts?: number) => void;
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ============================================================================
// 1. ПОТЯГ ПОСЛІДОВНОСТЕЙ І РЕЧЕНЬ (SentenceTrainEngine)
// ============================================================================
export interface TrainRound {
  prompt: string;
  cars: string[]; // exact order
  speakResult?: string;
}

export interface SentenceTrainPayload {
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  rounds: TrainRound[]; // 1..3 trains
}

export function SentenceTrainEngine({ title, chimesEnabled, payload, onDone }: EngineBuilderProps) {
  const cfg = payload as unknown as SentenceTrainPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const rounds = cfg.rounds?.length ? cfg.rounds : [{ prompt: 'Збери потяг:', cars: ['1', '2', '3', '4'] }];

  const [roundIdx, setRoundIdx] = useState(0);
  const current = rounds[roundIdx] ?? rounds[0];

  const [placedCount, setPlacedCount] = useState(0);
  const [pool, setPool] = useState<Array<{ uid: number; text: string; used: boolean }>>(() =>
    shuffleArr(current.cars.map((text, uid) => ({ uid, text, used: false })))
  );
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Чіпляй вагони по порядку за локомотивом!');

  const loadRound = (idx: number) => {
    const r = rounds[idx];
    setRoundIdx(idx);
    setPlacedCount(0);
    setPool(shuffleArr(r.cars.map((text, uid) => ({ uid, text, used: false }))));
  };

  const reset = () => {
    setWon(false);
    loadRound(0);
    setFeedback('Потяг на станції! Чіпляй перший вагон.');
  };

  const pickWagon = (uid: number, text: string) => {
    if (won) return;
    const expected = current.cars[placedCount];
    if (text === expected) {
      playSuccessChime(chimesEnabled);
      speakText(text, lang);
      const nextPlaced = placedCount + 1;
      setPool((prev) => prev.map((w) => (w.uid === uid ? { ...w, used: true } : w)));
      setPlacedCount(nextPlaced);

      if (nextPlaced >= current.cars.length) {
        if (current.speakResult) speakText(current.speakResult, lang);
        if (roundIdx + 1 < rounds.length) {
          setFeedback('Чудово! Потяг рушив! Готуємо наступний потяг...');
          window.setTimeout(() => {
            loadRound(roundIdx + 1);
            setFeedback('Наступний потяг готовий! Чіпляй вагони по порядку.');
          }, 850);
        } else {
          setWon(true);
          playVictoryFanfare(chimesEnabled);
          setFeedback('Ту-тууу! Усі вагони причеплено в ідеальному порядку!');
          onDone(3, 20);
        }
      } else {
        setFeedback(`Вагон «${text}» причеплено! Шукай наступний.`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`Подумай: зараз черга іншого вагона, не «${text}»!`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-[#0057B7]">
            <Train className="mr-1 inline h-4 w-4" />
            Потяг порядку · {title}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">{current.prompt}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-blue-50 px-3 py-1 text-xs font-bold text-[#0057B7] tabular-nums">
            Потяг {roundIdx + 1} / {rounds.length}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Railway Track with Locomotive + Cars */}
      <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-b from-sky-50 to-amber-50 p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2 pb-2 border-b-4 border-dashed border-slate-400">
          <div className="flex h-14 items-center justify-center rounded-2xl bg-slate-900 px-3 text-2xl text-white shadow-sm">
            🚂
          </div>
          {current.cars.map((carText, idx) => {
            const attached = idx < placedCount;
            return (
              <div
                key={idx}
                className={`flex min-h-[52px] min-w-[60px] items-center justify-center rounded-2xl border-2 px-3 py-2 text-sm font-extrabold transition-all ${
                  attached
                    ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm'
                    : idx === placedCount
                      ? 'border-amber-500 bg-amber-100 text-amber-900 animate-pulse'
                      : 'border-dashed border-slate-300 bg-white/70 text-slate-300'
                }`}
              >
                {attached ? carText : `${idx + 1}?`}
              </div>
            );
          })}
        </div>

        {/* Waiting Wagons */}
        <div className="flex flex-wrap justify-center gap-2.5">
          {pool.map((w) => (
            <button
              key={w.uid}
              type="button"
              disabled={w.used}
              onClick={() => pickWagon(w.uid, w.text)}
              className={`min-h-[48px] rounded-2xl border-2 px-4 py-2 text-sm sm:text-base font-extrabold transition-all ${
                w.used
                  ? 'border-slate-200 bg-slate-100 text-slate-300 opacity-40'
                  : 'border-blue-300 bg-white text-slate-900 shadow-sm hover:border-[#0057B7] hover:bg-blue-50 active:scale-95'
              }`}
            >
              🚃 {w.text}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 2. БУДІВНИЦТВО: ДІМ, МІСТ, ВЕЖА (BuilderTowerEngine)
// ============================================================================
export interface BuilderStep {
  blockName: string;
  blockEmoji: string;
  question: string;
  options: string[];
  correctIdx: number;
}

export interface BuilderTowerPayload {
  instruction: string;
  structureName: string;
  lang?: 'uk-UA' | 'en-US';
  steps: BuilderStep[]; // 5..8 steps
}

export function BuilderTowerEngine({ title, chimesEnabled, payload, onDone }: EngineBuilderProps) {
  const cfg = payload as unknown as BuilderTowerPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const steps = cfg.steps?.length
    ? cfg.steps
    : [{ blockName: 'Фундамент', blockEmoji: '🧱', question: '2 + 2 = ?', options: ['3', '4', '5'], correctIdx: 1 }];

  const [builtIdx, setBuiltIdx] = useState(0);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Виконай завдання, щоб покласти наступний блок будівлі!');

  const current = steps[Math.min(builtIdx, steps.length - 1)];

  const reset = () => {
    setBuiltIdx(0);
    setWon(false);
    setFeedback('Починаємо будівництво з першого блока!');
  };

  const answerStep = (optIdx: number) => {
    if (won) return;
    if (optIdx === current.correctIdx) {
      playSuccessChime(chimesEnabled);
      const next = builtIdx + 1;
      setBuiltIdx(next);
      if (next >= steps.length) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback(`Ура! «${cfg.structureName}» повністю збудовано!`);
        onDone(3, 20);
      } else {
        setFeedback(`Блок «${current.blockName}» встановлено! Будуємо далі.`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback('Ой, ця цеглинка хитнулась! Спробуй інший варіант.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-amber-700">
            <Hammer className="mr-1 inline h-4 w-4" />
            Будівництво · {title}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950 tabular-nums">
            Етап {Math.min(builtIdx, steps.length)} / {steps.length}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 items-stretch">
        {/* Visual Tower / Bridge Blueprint */}
        <div className="rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-sky-50 to-amber-50 p-4 flex flex-col-reverse justify-start gap-1.5 min-h-[220px]">
          <div className="h-3 w-full rounded-full bg-emerald-500" aria-hidden="true" />
          {steps.map((st, idx) => {
            const isBuilt = idx < builtIdx;
            const isNext = idx === builtIdx && !won;
            return (
              <div
                key={idx}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-extrabold transition-all ${
                  isBuilt
                    ? 'border-amber-500 bg-amber-400 text-slate-950 shadow-sm'
                    : isNext
                      ? 'border-dashed border-blue-400 bg-white text-[#0057B7]'
                      : 'border-dashed border-slate-200 bg-white/40 text-slate-300'
                }`}
              >
                <span>
                  {st.blockEmoji} {st.blockName}
                </span>
                <span>{isBuilt ? '✅' : isNext ? '🔨' : '⬜'}</span>
              </div>
            );
          })}
          {won && (
            <div className="text-center text-sm font-extrabold text-emerald-700 pb-1">
              🚩 Готово: {cfg.structureName}!
            </div>
          )}
        </div>

        {/* Active Construction Task */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">
                Наступний блок: {current.blockEmoji} {current.blockName}
              </span>
              <button
                type="button"
                onClick={() => speakText(current.question, lang)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-slate-200 text-[#0057B7]"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 rounded-2xl bg-white border border-slate-200 p-4 text-center font-display text-xl font-bold text-slate-900">
              {current.question}
            </div>
          </div>

          <div className="grid gap-2">
            {current.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={won}
                onClick={() => answerStep(idx)}
                className="min-h-[46px] rounded-xl border-2 border-slate-200 bg-white px-4 py-2 text-sm font-extrabold text-slate-900 hover:border-[#0057B7] hover:bg-blue-50 active:scale-[0.98]"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 3. ПОРЯТУНОК ПЕРСОНАЖІВ (HeroRescueEngine)
// ============================================================================
export interface RescueLock {
  colorName: string;
  question: string;
  options: string[];
  correctIdx: number;
}

export interface HeroRescuePayload {
  instruction: string;
  trappedEmoji: string;
  trappedName: string;
  lang?: 'uk-UA' | 'en-US';
  locks: RescueLock[]; // 4..6 locks
}

export function HeroRescueEngine({ title, chimesEnabled, payload, onDone }: EngineBuilderProps) {
  const cfg = payload as unknown as HeroRescuePayload;
  const lang = cfg.lang ?? 'uk-UA';
  const locks = cfg.locks?.length
    ? cfg.locks
    : [{ colorName: 'Золотий замок', question: '1 + 1 = ?', options: ['1', '2', '3'], correctIdx: 1 }];

  const [unlockedCount, setUnlockedCount] = useState(0);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState(`Відкрий усі замки, щоб врятувати героя: ${cfg.trappedName}!`);

  const activeLock = locks[Math.min(unlockedCount, locks.length - 1)];

  const reset = () => {
    setUnlockedCount(0);
    setWon(false);
    setFeedback(`Допоможи визволити ${cfg.trappedName}!`);
  };

  const tryKey = (idx: number) => {
    if (won) return;
    if (idx === activeLock.correctIdx) {
      playSuccessChime(chimesEnabled);
      const next = unlockedCount + 1;
      setUnlockedCount(next);
      if (next >= locks.length) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback(`Свобода! ${cfg.trappedEmoji} ${cfg.trappedName} врятовано!`);
        onDone(3, 20);
      } else {
        setFeedback(`Клац! ${activeLock.colorName} відкрито! Залишилось ${locks.length - next}.`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback('Цей ключик не підійшов до замка! Спробуй інший.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-rose-600">
            <KeyRound className="mr-1 inline h-4 w-4" />
            Порятунок героя · {title}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* Trapped Hero Cage + Padlocks Row */}
      <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-b from-indigo-50 to-white p-4 text-center space-y-3">
        <div className="mx-auto inline-flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-indigo-300 bg-white text-6xl shadow-sm">
          {cfg.trappedEmoji}
        </div>
        <div className="text-sm font-extrabold text-slate-800">
          {won ? `🎉 ${cfg.trappedName} на волі і дякує тобі!` : `${cfg.trappedName} чекає на допомогу`}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {locks.map((l, idx) => {
            const isOpen = idx < unlockedCount;
            const isNow = idx === unlockedCount && !won;
            return (
              <div
                key={idx}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  isOpen
                    ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                    : isNow
                      ? 'border-amber-500 bg-amber-100 text-amber-950 ring-2 ring-amber-300'
                      : 'border-slate-200 bg-slate-100 text-slate-500'
                }`}
              >
                {isOpen ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                {l.colorName}
              </div>
            );
          })}
        </div>
      </div>

      {/* Key Puzzle */}
      {!won && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0057B7]">
              Ключ до: {activeLock.colorName}
            </span>
            <button
              type="button"
              onClick={() => speakText(activeLock.question, lang)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0057B7]"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
          <div className="text-center font-display text-lg sm:text-xl font-bold text-slate-900">
            {activeLock.question}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {activeLock.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => tryKey(idx)}
                className="min-h-[48px] rounded-2xl border-2 border-amber-300 bg-white px-3 py-2 text-sm font-extrabold text-slate-900 hover:border-[#0057B7] hover:bg-blue-50 active:scale-95"
              >
                🗝️ {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 4. ПОЛЮВАННЯ НА ПОМИЛКИ (BugHunterEngine)
// ============================================================================
export interface BugItem {
  text: string;
  isError: boolean;
  correction?: string;
}

export interface BugHunterPayload {
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  items: BugItem[]; // 8..16 items, 3..6 errors
}

export function BugHunterEngine({ title, chimesEnabled, payload, onDone }: EngineBuilderProps) {
  const cfg = payload as unknown as BugHunterPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const [items, setItems] = useState(() => shuffleArr(cfg.items || []));
  const [fixedIdx, setFixedIdx] = useState<number[]>([]);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Знайди всі помилки на картках і натисни на них лупою!');

  const totalErrors = useMemo(() => items.filter((i) => i.isError).length, [items]);

  const reset = () => {
    setItems(shuffleArr(cfg.items || []));
    setFixedIdx([]);
    setWon(false);
    setFeedback('Зошит детектива готовий! Шукай помилки!');
  };

  const inspectItem = (idx: number) => {
    if (won || fixedIdx.includes(idx)) return;
    const item = items[idx];
    if (item.isError) {
      playSuccessChime(chimesEnabled);
      if (item.correction) speakText(item.correction, lang);
      const next = [...fixedIdx, idx];
      setFixedIdx(next);
      setFeedback(
        item.correction
          ? `Помилку спіймано! Правильно: «${item.correction}» (${next.length}/${totalErrors})`
          : `Помилку знайдено! (${next.length}/${totalErrors})`
      );
      if (next.length >= totalErrors) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Усі помилки знайдено і виправлено! Чудовий детектив!');
        onDone(3, 20);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback(`«${item.text}» написано правильно — шукай саме помилку!`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-rose-600">
            <Search className="mr-1 inline h-4 w-4" />
            Полювання на помилки · {title}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-rose-100 px-3 py-1 text-xs font-bold text-rose-900 tabular-nums">
            🐞 Знайдено: {fixedIdx.length} / {totalErrors}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {items.map((item, idx) => {
          const isCaught = fixedIdx.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={isCaught}
              onClick={() => inspectItem(idx)}
              className={`min-h-[68px] flex flex-col items-center justify-center rounded-2xl border-2 p-2.5 text-center transition-all ${
                isCaught
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                  : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-rose-400 hover:bg-rose-50/40 active:scale-95'
              }`}
            >
              <span className="text-sm sm:text-base font-extrabold leading-snug">
                {isCaught ? `✅ ${item.correction || item.text}` : item.text}
              </span>
              {!isCaught && (
                <span className="mt-1 text-[10px] font-bold text-slate-400">🔍 Перевірити</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 5. ПАЗЛИ ЗНАНЬ (PuzzleAssembleEngine)
// ============================================================================
export interface PuzzlePiece {
  id: string;
  slotClue: string;
  pieceLabel: string;
  emoji?: string;
}

export interface PuzzleAssemblePayload {
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  pieces: PuzzlePiece[]; // 4..9 pieces
}

export function PuzzleAssembleEngine({ title, chimesEnabled, payload, onDone }: EngineBuilderProps) {
  const cfg = payload as unknown as PuzzleAssemblePayload;
  const lang = cfg.lang ?? 'uk-UA';
  const slots = cfg.pieces || [];
  const [tray, setTray] = useState(() => shuffleArr(slots));
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [lockedIds, setLockedIds] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Спочатку натисни на деталь пазла знизу, а потім на відповідну клітинку!');

  const reset = () => {
    setTray(shuffleArr(slots));
    setSelectedPieceId(null);
    setLockedIds([]);
    setWon(false);
    setFeedback('Нова мозаїка! Складай деталі на свої місця.');
  };

  const placeOnSlot = (slotId: string) => {
    if (won || lockedIds.includes(slotId)) return;
    if (!selectedPieceId) {
      playSoftTap(chimesEnabled);
      setFeedback('Обери спочатку деталь пазла з лотка знизу!');
      return;
    }
    if (selectedPieceId === slotId) {
      playSuccessChime(chimesEnabled);
      const slot = slots.find((s) => s.id === slotId);
      if (slot) speakText(slot.pieceLabel, lang);
      const next = [...lockedIds, slotId];
      setLockedIds(next);
      setSelectedPieceId(null);
      setFeedback(`Пазл став на місце! (${next.length}/${slots.length})`);
      if (next.length >= slots.length) {
        setWon(true);
        playVictoryFanfare(chimesEnabled);
        setFeedback('Картину-пазл складено повністю!');
        onDone(3, 20);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback('Цей пазл сюди не підходить — спробуй іншу клітинку!');
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-violet-700">🧩 Пазли знань · {title}</div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-violet-100 px-3 py-1 text-xs font-bold text-violet-950 tabular-nums">
            {lockedIds.length} / {slots.length}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Puzzle Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-2xl border-2 border-violet-200 bg-violet-50/50 p-3">
        {slots.map((slot) => {
          const done = lockedIds.includes(slot.id);
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => placeOnSlot(slot.id)}
              className={`min-h-[82px] flex flex-col items-center justify-center rounded-2xl border-2 p-2 text-center transition-all ${
                done
                  ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-sm'
                  : selectedPieceId
                    ? 'border-dashed border-violet-400 bg-white text-slate-800 hover:border-[#0057B7]'
                    : 'border-dashed border-slate-300 bg-white/80 text-slate-700'
              }`}
            >
              <span className="text-xs font-bold text-slate-500">{slot.slotClue}</span>
              <span className="mt-1 text-sm sm:text-base font-extrabold">
                {done ? `${slot.emoji || '🧩'} ${slot.pieceLabel}` : '❔'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tray Pieces */}
      <div className="flex flex-wrap justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
        {tray.map((p) => {
          const used = lockedIds.includes(p.id);
          const selected = selectedPieceId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              disabled={used}
              onClick={() => {
                playSoftTap(chimesEnabled);
                setSelectedPieceId(p.id);
              }}
              className={`min-h-[46px] rounded-xl border-2 px-3.5 py-2 text-sm font-extrabold transition-all ${
                used
                  ? 'border-slate-200 bg-slate-100 text-slate-300 opacity-35'
                  : selected
                    ? 'border-[#0057B7] bg-[#0057B7] text-white shadow-sm scale-105'
                    : 'border-violet-300 bg-white text-slate-900 hover:bg-violet-50'
              }`}
            >
              {p.emoji ? `${p.emoji} ` : ''}
              {p.pieceLabel}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}

// ============================================================================
// 6. З’ЄДНАЙ ПАРИ (PairConnectEngine — підтримка 6..16 пар у 1-2 раунди)
// ============================================================================
export interface PairConnectionItem {
  id: string;
  left: string;
  right: string;
  speakLeft?: string;
}

export interface PairConnectPayload {
  instruction: string;
  lang?: 'uk-UA' | 'en-US';
  pairs: PairConnectionItem[]; // 5..12 pairs (auto-chunks by 5..6 per round)
}

export function PairConnectEngine({ title, chimesEnabled, payload, onDone }: EngineBuilderProps) {
  const cfg = payload as unknown as PairConnectPayload;
  const lang = cfg.lang ?? 'uk-UA';
  const allPairs = cfg.pairs || [];
  const chunkSize = allPairs.length > 6 ? Math.ceil(allPairs.length / 2) : allPairs.length;

  const rounds = useMemo(() => {
    const res: PairConnectionItem[][] = [];
    for (let i = 0; i < allPairs.length; i += chunkSize) {
      res.push(allPairs.slice(i, i + chunkSize));
    }
    return res.length ? res : [[]];
  }, [allPairs, chunkSize]);

  const [roundIdx, setRoundIdx] = useState(0);
  const currentPairs = rounds[roundIdx] ?? [];

  const [leftList, setLeftList] = useState(() => currentPairs);
  const [rightList, setRightList] = useState(() => shuffleArr(currentPairs));
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState('Обери картку зліва, а потім знайди її пару справа!');

  const startRound = (idx: number) => {
    const r = rounds[idx] ?? [];
    setRoundIdx(idx);
    setLeftList(r);
    setRightList(shuffleArr(r));
    setSelectedLeft(null);
    setMatchedIds([]);
  };

  const reset = () => {
    setWon(false);
    startRound(0);
    setFeedback('Поєднуємо всі пари!');
  };

  const clickRight = (rightId: string) => {
    if (won || matchedIds.includes(rightId)) return;
    if (!selectedLeft) {
      playSoftTap(chimesEnabled);
      setFeedback('Спочатку обери картку у лівому стовпчику!');
      return;
    }
    if (selectedLeft === rightId) {
      playSuccessChime(chimesEnabled);
      const next = [...matchedIds, rightId];
      setMatchedIds(next);
      setSelectedLeft(null);
      if (next.length >= currentPairs.length) {
        if (roundIdx + 1 < rounds.length) {
          setFeedback('Чудово! Переходимо до наступної серії пар...');
          window.setTimeout(() => {
            startRound(roundIdx + 1);
            setFeedback('Нова серія пар! Продовжуй!');
          }, 700);
        } else {
          setWon(true);
          playVictoryFanfare(chimesEnabled);
          setFeedback('Усі пари з’єднано бездоганно!');
          onDone(3, 20);
        }
      } else {
        setFeedback(`Є пара! (${next.length}/${currentPairs.length})`);
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setFeedback('Ці картки не є парою! Спробуй іншу.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-[#0057B7]">
            <Link2 className="mr-1 inline h-4 w-4" />
            З’єднай пари · {title}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">{cfg.instruction}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-blue-50 px-3 py-1 text-xs font-bold text-[#0057B7] tabular-nums">
            Раунд {roundIdx + 1} / {rounds.length}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 px-2.5 text-slate-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Left Column */}
        <div className="space-y-2">
          {leftList.map((item) => {
            const matched = matchedIds.includes(item.id);
            const active = selectedLeft === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={matched}
                onClick={() => {
                  playSoftTap(chimesEnabled);
                  if (item.speakLeft) speakText(item.speakLeft, lang);
                  setSelectedLeft(item.id);
                }}
                className={`w-full min-h-[54px] flex items-center justify-between rounded-2xl border-2 px-3 py-2 text-left text-sm font-extrabold transition-all ${
                  matched
                    ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                    : active
                      ? 'border-[#0057B7] bg-[#0057B7] text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-blue-300'
                }`}
              >
                <span className="truncate">{item.left}</span>
                {matched && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />}
              </button>
            );
          })}
        </div>

        {/* Right Column */}
        <div className="space-y-2">
          {rightList.map((item) => {
            const matched = matchedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={matched}
                onClick={() => clickRight(item.id)}
                className={`w-full min-h-[54px] flex items-center justify-between rounded-2xl border-2 px-3 py-2 text-left text-sm font-extrabold transition-all ${
                  matched
                    ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                    : selectedLeft
                      ? 'border-amber-300 bg-white text-slate-900 hover:border-[#0057B7]'
                      : 'border-slate-200 bg-white text-slate-800'
                }`}
              >
                <span className="truncate">{item.right}</span>
                {matched && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-700">
        {feedback}
      </div>
    </div>
  );
}
