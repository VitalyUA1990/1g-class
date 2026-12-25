export type GameCategory = 'all' | 'language' | 'math' | 'english' | 'nature';
export type SubjectCategory = Exclude<GameCategory, 'all'>;
export type DifficultyLevel = 1 | 2 | 3;

export type GameEngine =
  | 'fishing'
  | 'balloon-pop'
  | 'magic-tree'
  | 'treasure-hunt'
  | 'flight-pilot'
  | 'garden-harvest'
  | 'sentence-train'
  | 'builder-tower'
  | 'hero-rescue'
  | 'bug-hunter'
  | 'puzzle-assemble'
  | 'pair-connect'
  | 'big-sorter'
  | 'sentence-builder'
  | 'syllable-sound'
  | 'count-spotter'
  | 'word-drag'
  | 'scale-balance'
  | 'knowledge-snake'
  | 'basket-catch'
  | 'safe-path'
  | 'garden-plant'
  | 'shop-cashier'
  | 'number-house'
  | 'clock-dial'
  | 'memory-pairs'
  | 'odd-detective'
  | 'music-echo'
  | 'spot-difference'
  | 'letter-trace'
  | 'math-drag-objects'
  | 'story-choice'
  | 'coloring-art'
  | 'billiards'
  | 'air-hockey'
  | 'tetris-blocks'
  | 'brick-breaker'
  | 'slingshot'
  | 'battleship'
  | 'retro-shooter'
  | 'retro-pacman'
  | 'retro-racer'
  | 'retro-frogger';

export type CompanionHeroId = 'mudryk' | 'fox' | 'bee' | 'pirate' | 'robot' | 'beaver';

export interface CompanionHero {
  id: CompanionHeroId;
  name: string;
  emoji: string;
  role: string;
  cheer: string;
}

export const COMPANION_HEROES: Record<CompanionHeroId, CompanionHero> = {
  mudryk: {
    id: 'mudryk',
    name: 'Румі (HUNTR/X)',
    emoji: '🎤',
    role: 'Лідерка сцени · букви, читання і казки',
    cheer: 'Ніко, ти читаєш і думаєш як справжня зірка HUNTR/X!',
  },
  fox: {
    id: 'fox',
    name: 'Міра (HUNTR/X)',
    emoji: '⚔️',
    role: 'Танцівниця й стратег · математика і числа',
    cheer: 'Чіткий ритм, Ніко! Разом із Мірою ти підкориш усі задачки!',
  },
  bee: {
    id: 'bee',
    name: 'Зої (HUNTR/X)',
    emoji: '✨',
    role: 'Авторка хітів · English та нові слова',
    cheer: 'Great job, Nika! Із Зої англійська звучить як суперхіт!',
  },
  pirate: {
    id: 'pirate',
    name: 'Румі · Місія скарбів',
    emoji: '👑',
    role: 'Пошук знань і таємниць',
    cheer: 'Вперед до зіркових відкриттів, Ніко!',
  },
  robot: {
    id: 'robot',
    name: 'Міра · Ритм і порядок',
    emoji: '🎯',
    role: 'Швидкість, логіка й точність',
    cheer: 'Браво, Ніко! Ідеальний рух і точний результат!',
  },
  beaver: {
    id: 'beaver',
    name: 'Зої · Варта природи',
    emoji: '🌿',
    role: 'Природознавство та світ навколо',
    cheer: 'Ніко, ти чудово знаєш природу і дбаєш про планету!',
  },
};

export interface EngineMeta {
  id: GameEngine;
  label: string;
  emoji: string;
}

export const GAME_ENGINE_META: Record<GameEngine, EngineMeta> = {
  fishing: { id: 'fishing', label: 'Риболовля', emoji: '🎣' },
  'balloon-pop': { id: 'balloon-pop', label: 'Кульки', emoji: '🎈' },
  'magic-tree': { id: 'magic-tree', label: 'Чарівне дерево', emoji: '🌳' },
  'treasure-hunt': { id: 'treasure-hunt', label: 'Скарби', emoji: '💎' },
  'flight-pilot': { id: 'flight-pilot', label: 'Політ', emoji: '🚀' },
  'garden-harvest': { id: 'garden-harvest', label: 'Город', emoji: '🥕' },
  'sentence-train': { id: 'sentence-train', label: 'Потяг', emoji: '🚂' },
  'builder-tower': { id: 'builder-tower', label: 'Будівництво', emoji: '🏗️' },
  'hero-rescue': { id: 'hero-rescue', label: 'Порятунок', emoji: '🗝️' },
  'bug-hunter': { id: 'bug-hunter', label: 'Полювання на помилки', emoji: '🔍' },
  'puzzle-assemble': { id: 'puzzle-assemble', label: 'Пазли', emoji: '🧩' },
  'pair-connect': { id: 'pair-connect', label: 'Пари-з’єднання', emoji: '🔗' },
  'big-sorter': { id: 'big-sorter', label: 'Велике сортування', emoji: '♻️' },
  'sentence-builder': { id: 'sentence-builder', label: 'Речення', emoji: '📝' },
  'syllable-sound': { id: 'syllable-sound', label: 'Склади та звуки', emoji: '🥁' },
  'count-spotter': { id: 'count-spotter', label: 'Порахуй на сцені', emoji: '🔎' },
  'word-drag': { id: 'word-drag', label: 'Складання слова', emoji: '🔤' },
  'scale-balance': { id: 'scale-balance', label: 'Терези', emoji: '⚖️' },
  'knowledge-snake': { id: 'knowledge-snake', label: 'Змійка знань', emoji: '🐍' },
  'basket-catch': { id: 'basket-catch', label: 'Ловець у кошик', emoji: '🧺' },
  'safe-path': { id: 'safe-path', label: 'Лабіринт', emoji: '🧭' },
  'garden-plant': { id: 'garden-plant', label: 'Сад рослин', emoji: '🪴' },
  'shop-cashier': { id: 'shop-cashier', label: 'Крамничка', emoji: '🛒' },
  'number-house': { id: 'number-house', label: 'Будиночок чисел', emoji: '🏠' },
  'clock-dial': { id: 'clock-dial', label: 'Годинник', emoji: '🕒' },
  'memory-pairs': { id: 'memory-pairs', label: 'Парні картки', emoji: '🃏' },
  'odd-detective': { id: 'odd-detective', label: 'Зайвий предмет', emoji: '🕵️' },
  'music-echo': { id: 'music-echo', label: 'Звукова студія', emoji: '🎹' },
  'spot-difference': { id: 'spot-difference', label: 'Знайди відмінності', emoji: '👀' },
  'letter-trace': { id: 'letter-trace', label: 'Обведи пальчиком', emoji: '✍️' },
  'math-drag-objects': { id: 'math-drag-objects', label: 'Перетягни предмети', emoji: '🍎' },
  'story-choice': { id: 'story-choice', label: 'Казковий вибір', emoji: '🧚' },
  'coloring-art': { id: 'coloring-art', label: 'Розмальовка', emoji: '🎨' },
  billiards: { id: 'billiards', label: 'Більярд', emoji: '🎱' },
  'air-hockey': { id: 'air-hockey', label: 'Аерохокей', emoji: '🏒' },
  'tetris-blocks': { id: 'tetris-blocks', label: 'Тетріс', emoji: '🧱' },
  'brick-breaker': { id: 'brick-breaker', label: 'Арканоїд', emoji: '🏓' },
  slingshot: { id: 'slingshot', label: 'Рогатка', emoji: '🎯' },
  battleship: { id: 'battleship', label: 'Морський бій', emoji: '🚢' },
  'retro-shooter': { id: 'retro-shooter', label: 'Літачок 8-біт', emoji: '✈️' },
  'retro-pacman': { id: 'retro-pacman', label: 'Пак-Лабіринт', emoji: '👾' },
  'retro-racer': { id: 'retro-racer', label: 'Гонки 8-біт', emoji: '🏎️' },
  'retro-frogger': { id: 'retro-frogger', label: 'Стрибунець', emoji: '🐸' },
};

export interface GameEntry500 {
  id: string;
  number: number; // 1..500
  title: string;
  shortDesc: string;
  category: SubjectCategory;
  subGroup: string; // Curriculum topic (e.g. "Абетка", "Склад числа", "Тварини")
  difficulty: DifficultyLevel;
  location: string; // e.g. "Сонячна галявина", "Веселе озеро", "Шкільне містечко"
  heroId: CompanionHeroId;
  emoji: string;
  engine: GameEngine;
  seed: number;
  cardBorder: string;
  iconBg: string;
  payload: Record<string, unknown>;
}

export type GameEntry400 = GameEntry500;

export const GAME_CATEGORIES_400: Array<{
  id: GameCategory;
  label: string;
  emoji: string;
}> = [
  { id: 'all', label: 'Усі ігри', emoji: '🎮' },
  { id: 'language', label: 'Українська мова', emoji: '📖' },
  { id: 'math', label: 'Математика', emoji: '🧮' },
  { id: 'english', label: 'Англійська мова', emoji: '🇬🇧' },
  { id: 'nature', label: 'Я досліджую світ', emoji: '🌍' },
];

export const DIFFICULTY_META: Record<
  DifficultyLevel,
  { label: string; stars: string; badgeClass: string }
> = {
  1: { label: 'Рівень 1 · Легко', stars: '★☆☆', badgeClass: 'text-emerald-700' },
  2: { label: 'Рівень 2 · Середньо', stars: '★★☆', badgeClass: 'text-amber-700' },
  3: { label: 'Рівень 3 · Складно', stars: '★★★', badgeClass: 'text-rose-700' },
};

export interface AdventureRank {
  minGames: number;
  title: string;
  emoji: string;
  rewardText: string;
}

export const ADVENTURE_RANKS: AdventureRank[] = [
  { minGames: 0, title: 'Дослідниця Ніка 1-Г', emoji: '🌱', rewardText: 'Починай перші пригоди, Ніко!' },
  { minGames: 10, title: 'Слідопит галявини', emoji: '🧭', rewardText: 'Ніко, вже відкрито 10+ ігор!' },
  { minGames: 25, title: 'Ловець знань', emoji: '🎣', rewardText: 'Молодець, Ніко! Вже 25+ ігор!' },
  { minGames: 50, title: 'Майстриня слів і чисел', emoji: '🏗️', rewardText: 'Ти впоралася з 50+ іграми, Ніко!' },
  { minGames: 100, title: 'Капітан острова скарбів', emoji: '🏴‍☠️', rewardText: 'Неймовірно, Ніко! 100+ ігор!' },
  { minGames: 200, title: 'Зоряна мандрівниця', emoji: '🚀', rewardText: 'Ніко, ти підкорила 200+ ігор!' },
  { minGames: 350, title: 'Мудра зірочка Ліцею №6', emoji: '🦉', rewardText: '350+ ігор позаду, Ніко!' },
  { minGames: 500, title: 'Королева знань 1-Г', emoji: '🏆', rewardText: 'Ти пройшла всі ігри, Ніко!' },
];
