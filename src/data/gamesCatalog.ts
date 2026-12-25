export type GameCategory = 'all' | 'math' | 'language' | 'english' | 'nature' | 'logic';

export type GameMode =
  | 'math'
  | 'number-house'
  | 'clock'
  | 'apple-basket'
  | 'compare-scale'
  | 'money-shop'
  | 'geometry-builder'
  | 'chain-train'
  | 'neighbors-line'
  | 'words'
  | 'vowel-catcher'
  | 'syllable-claps'
  | 'first-letter'
  | 'missing-letter'
  | 'rebus'
  | 'riddles'
  | 'en-colors'
  | 'en-animals'
  | 'en-numbers'
  | 'en-school'
  | 'sorter'
  | 'traffic-light'
  | 'eco-hero'
  | 'seasons-weather'
  | 'logic'
  | 'diff'
  | 'memory'
  | 'pattern-train'
  | 'odd-one-out'
  | 'music-piano';

export interface GameCatalogEntry {
  id: GameMode;
  title: string;
  shortDesc: string;
  category: Exclude<GameCategory, 'all'>;
  emoji: string;
  cardBorder: string;
  iconBg: string;
}

export const GAME_CATEGORIES: Array<{
  id: GameCategory;
  label: string;
  emoji: string;
}> = [
  { id: 'all', label: 'Усі ігри', emoji: '🎮' },
  { id: 'math', label: 'Математика', emoji: '🧮' },
  { id: 'language', label: 'Мова і читання', emoji: '🔤' },
  { id: 'english', label: 'Англійська ABC', emoji: '🇬🇧' },
  { id: 'nature', label: 'ЯДС і світ', emoji: '🌱' },
  { id: 'logic', label: 'Логіка і музика', emoji: '🎵' },
];

export const GAMES_CATALOG: GameCatalogEntry[] = [
  // МАТЕМАТИКА (9)
  {
    id: 'math',
    title: 'Весела лічба',
    shortDesc: 'Приклади до 10, до 20 і знайди число',
    category: 'math',
    emoji: '🧮',
    cardBorder: 'border-amber-200 hover:border-amber-500',
    iconBg: 'bg-amber-100',
  },
  {
    id: 'number-house',
    title: 'Будиночок чисел',
    shortDesc: 'Заселяй поверхи й вчи склад числа',
    category: 'math',
    emoji: '🏠',
    cardBorder: 'border-amber-200 hover:border-amber-500',
    iconBg: 'bg-amber-100',
  },
  {
    id: 'clock',
    title: 'Котра година?',
    shortDesc: 'Вчимо стрілковий годинник без помилок',
    category: 'math',
    emoji: '🕒',
    cardBorder: 'border-sky-200 hover:border-sky-500',
    iconBg: 'bg-sky-100',
  },
  {
    id: 'apple-basket',
    title: 'Збери яблучка',
    shortDesc: 'Кладі у кошик потрібну кількість яблук',
    category: 'math',
    emoji: '🍎',
    cardBorder: 'border-rose-200 hover:border-rose-500',
    iconBg: 'bg-rose-100',
  },
  {
    id: 'compare-scale',
    title: 'Терези: <, >, =',
    shortDesc: 'Порівнюй числа та приклади на терезах',
    category: 'math',
    emoji: '⚖️',
    cardBorder: 'border-indigo-200 hover:border-indigo-500',
    iconBg: 'bg-indigo-100',
  },
  {
    id: 'money-shop',
    title: 'Шкільна крамничка',
    shortDesc: 'Плати монетами і купюрами у гривнях',
    category: 'math',
    emoji: '🪙',
    cardBorder: 'border-emerald-200 hover:border-emerald-500',
    iconBg: 'bg-emerald-100',
  },
  {
    id: 'geometry-builder',
    title: 'Світ фігур',
    shortDesc: 'Розпізнавай фігури та рахуй кути',
    category: 'math',
    emoji: '🔺',
    cardBorder: 'border-blue-200 hover:border-[#0057B7]',
    iconBg: 'bg-blue-100',
  },
  {
    id: 'chain-train',
    title: 'Потяг прикладів',
    shortDesc: 'Вирушай по вагонах: крок за кроком',
    category: 'math',
    emoji: '🚂',
    cardBorder: 'border-orange-200 hover:border-orange-500',
    iconBg: 'bg-orange-100',
  },
  {
    id: 'neighbors-line',
    title: 'Сусіди числа',
    shortDesc: 'Впиши менше і більше число поруч',
    category: 'math',
    emoji: '🔢',
    cardBorder: 'border-cyan-200 hover:border-cyan-500',
    iconBg: 'bg-cyan-100',
  },

  // МОВА І ЧИТАННЯ (7)
  {
    id: 'words',
    title: 'Склади слово',
    shortDesc: 'Збирай слова з перемішаних букв',
    category: 'language',
    emoji: '🔤',
    cardBorder: 'border-blue-200 hover:border-[#0057B7]',
    iconBg: 'bg-blue-100',
  },
  {
    id: 'vowel-catcher',
    title: 'Ловець голосних',
    shortDesc: 'Обирай лише голосні або приголосні звуки',
    category: 'language',
    emoji: '🎵',
    cardBorder: 'border-rose-200 hover:border-rose-500',
    iconBg: 'bg-rose-100',
  },
  {
    id: 'syllable-claps',
    title: 'Скільки складів?',
    shortDesc: 'Послухай слово і проплескай склади',
    category: 'language',
    emoji: '👏',
    cardBorder: 'border-amber-200 hover:border-amber-500',
    iconBg: 'bg-amber-100',
  },
  {
    id: 'first-letter',
    title: 'Перша літера',
    shortDesc: 'Натисни букву, з якої починається слово',
    category: 'language',
    emoji: '✏️',
    cardBorder: 'border-emerald-200 hover:border-emerald-500',
    iconBg: 'bg-emerald-100',
  },
  {
    id: 'missing-letter',
    title: 'Загублена буква',
    shortDesc: 'Встав пропущену букву в слово',
    category: 'language',
    emoji: '📝',
    cardBorder: 'border-violet-200 hover:border-violet-500',
    iconBg: 'bg-violet-100',
  },
  {
    id: 'rebus',
    title: 'Ребуси',
    shortDesc: 'Розгадай шифр із цифр та літер',
    category: 'language',
    emoji: '🧩',
    cardBorder: 'border-sky-200 hover:border-sky-500',
    iconBg: 'bg-sky-100',
  },
  {
    id: 'riddles',
    title: 'Загадки Мудрика',
    shortDesc: 'Слухай загадку і шукай відгадку',
    category: 'language',
    emoji: '🦉',
    cardBorder: 'border-amber-200 hover:border-amber-500',
    iconBg: 'bg-amber-100',
  },

  // АНГЛІЙСЬКА ABC (4)
  {
    id: 'en-colors',
    title: 'English Colors',
    shortDesc: 'Послухай колір і знайди фарбу',
    category: 'english',
    emoji: '🌈',
    cardBorder: 'border-violet-200 hover:border-violet-500',
    iconBg: 'bg-violet-100',
  },
  {
    id: 'en-animals',
    title: 'Зоопарк ABC',
    shortDesc: 'Вчимо англійських звірят зі звуком',
    category: 'english',
    emoji: '🐾',
    cardBorder: 'border-emerald-200 hover:border-emerald-500',
    iconBg: 'bg-emerald-100',
  },
  {
    id: 'en-numbers',
    title: 'English Numbers',
    shortDesc: 'Числа 1–10 англійською мовою',
    category: 'english',
    emoji: '🔟',
    cardBorder: 'border-blue-200 hover:border-[#0057B7]',
    iconBg: 'bg-blue-100',
  },
  {
    id: 'en-school',
    title: 'My School Bag',
    shortDesc: 'Збери портфель англійською мовою',
    category: 'english',
    emoji: '🎒',
    cardBorder: 'border-amber-200 hover:border-amber-500',
    iconBg: 'bg-amber-100',
  },

  // ЯДС І СВІТ (4)
  {
    id: 'sorter',
    title: 'Розумний сортувальник',
    shortDesc: 'Розклади картки у правильні кошики',
    category: 'nature',
    emoji: '🧺',
    cardBorder: 'border-emerald-200 hover:border-emerald-500',
    iconBg: 'bg-emerald-100',
  },
  {
    id: 'traffic-light',
    title: 'Світлофор і Безпека',
    shortDesc: 'Правила дороги та безпеки першокласника',
    category: 'nature',
    emoji: '🚦',
    cardBorder: 'border-rose-200 hover:border-rose-500',
    iconBg: 'bg-rose-100',
  },
  {
    id: 'eco-hero',
    title: 'Еко-герой',
    shortDesc: 'Сортуй папір, пластик і органіку',
    category: 'nature',
    emoji: '♻️',
    cardBorder: 'border-emerald-200 hover:border-emerald-500',
    iconBg: 'bg-emerald-100',
  },
  {
    id: 'seasons-weather',
    title: 'Погода і пори року',
    shortDesc: 'Обирай правильний одяг та явища природи',
    category: 'nature',
    emoji: '🌤️',
    cardBorder: 'border-sky-200 hover:border-sky-500',
    iconBg: 'bg-sky-100',
  },

  // ЛОГІКА, УВАГА І МУЗИКА (6)
  {
    id: 'logic',
    title: 'Логіка 1-Г',
    shortDesc: 'Цікаві задачі на кмітливість',
    category: 'logic',
    emoji: '💡',
    cardBorder: 'border-amber-200 hover:border-amber-500',
    iconBg: 'bg-amber-100',
  },
  {
    id: 'diff',
    title: 'Знайди відмінності',
    shortDesc: 'Шукай 4 відмінності на картинках',
    category: 'logic',
    emoji: '🔎',
    cardBorder: 'border-blue-200 hover:border-[#0057B7]',
    iconBg: 'bg-blue-100',
  },
  {
    id: 'memory',
    title: 'Знайди пару і Бліц',
    shortDesc: 'Відкривай картки і відповідай на питання',
    category: 'logic',
    emoji: '🎴',
    cardBorder: 'border-violet-200 hover:border-violet-500',
    iconBg: 'bg-violet-100',
  },
  {
    id: 'pattern-train',
    title: 'Продовж візерунок',
    shortDesc: 'Знайди закономірність у ряді фігурок',
    category: 'logic',
    emoji: '💠',
    cardBorder: 'border-indigo-200 hover:border-indigo-500',
    iconBg: 'bg-indigo-100',
  },
  {
    id: 'odd-one-out',
    title: 'Що зайве?',
    shortDesc: 'Знайди один предмет, що не підходить',
    category: 'logic',
    emoji: '🎯',
    cardBorder: 'border-rose-200 hover:border-rose-500',
    iconBg: 'bg-rose-100',
  },
  {
    id: 'music-piano',
    title: 'Музичний ксилофон',
    shortDesc: 'Грай ноти і повторюй веселі мелодії',
    category: 'logic',
    emoji: '🎹',
    cardBorder: 'border-pink-200 hover:border-pink-500',
    iconBg: 'bg-pink-100',
  },
];

// DATASETS FOR NEW GAMES

export const SHOP_ITEMS = [
  { name: 'Гумка-ластик', emoji: '🧼', price: 3 },
  { name: 'Простий олівець', emoji: '✏️', price: 4 },
  { name: 'Яблуко на перерву', emoji: '🍎', price: 6 },
  { name: 'Зошит у клітинку', emoji: '📓', price: 7 },
  { name: 'Лінійка', emoji: '📏', price: 8 },
  { name: 'Альбом для малювання', emoji: '🎨', price: 11 },
  { name: 'Фломастери', emoji: '🖍️', price: 14 },
  { name: 'Цікава книжка', emoji: '📖', price: 16 },
  { name: 'Рюкзак першокласника', emoji: '🎒', price: 18 },
];

export const GEOMETRY_TASKS = [
  {
    shape: 'triangle' as const,
    name: 'Трикутник',
    question: 'Скільки кутів має ця фігура?',
    options: ['3 кути', '4 кути', 'Жодного кута', '5 кутів'],
    correctIndex: 0,
    hint: 'У трикутника 3 вершини, 3 сторони і 3 кути.',
  },
  {
    shape: 'square' as const,
    name: 'Квадрат',
    question: 'Як називається фігура, у якої всі 4 сторони рівні?',
    options: ['Квадрат', 'Трикутник', 'Круг', 'Овал'],
    correctIndex: 0,
    hint: 'Квадрат має 4 однакові сторони й 4 прямі кути.',
  },
  {
    shape: 'circle' as const,
    name: 'Круг',
    question: 'Яка геометрична фігура зовсім не має кутів і котиться, як колесо?',
    options: ['Круг', 'Квадрат', 'Прямокутник', 'Ромб'],
    correctIndex: 0,
    hint: 'У круга немає жодного кута.',
  },
  {
    shape: 'rectangle' as const,
    name: 'Прямокутник',
    question: 'На яку фігуру схожа сторінка підручника чи класна дошка?',
    options: ['Прямокутник', 'Трикутник', 'Круг', 'Зірочка'],
    correctIndex: 0,
    hint: 'Прямокутник має 4 кути і протилежні сторони рівні.',
  },
  {
    shape: 'diamond' as const,
    name: 'Ромб',
    question: 'Як називається фігура, схожа на повітряного змія чи кристал?',
    options: ['Ромб', 'Круг', 'Трикутник', 'Лінія'],
    correctIndex: 0,
    hint: 'Ромб — це чотирикутник із рівними сторонами під нахилом.',
  },
  {
    shape: 'star' as const,
    name: 'П’ятикутна зірка',
    question: 'Скільки променів має ця зірочка?',
    options: ['5 променів', '3 промені', '4 промені', '8 променів'],
    correctIndex: 0,
    hint: 'Порахуй гострі вершини навколо — їх 5!',
  },
];

export const SYLLABLE_WORDS = [
  { word: 'ДІМ', split: 'ДІМ', count: 1, emoji: '🏠' },
  { word: 'ЛІС', split: 'ЛІС', count: 1, emoji: '🌲' },
  { word: 'МАК', split: 'МАК', count: 1, emoji: '🌺' },
  { word: 'МАМА', split: 'МА-МА', count: 2, emoji: '👩' },
  { word: 'СОВА', split: 'СО-ВА', count: 2, emoji: '🦉' },
  { word: 'ШКОЛА', split: 'ШКО-ЛА', count: 2, emoji: '🏫' },
  { word: 'КНИГА', split: 'КНИ-ГА', count: 2, emoji: '📖' },
  { word: 'КАЛИНА', split: 'КА-ЛИ-НА', count: 3, emoji: '🫐' },
  { word: 'ВЕСЕЛКА', split: 'ВЕ-СЕЛ-КА', count: 3, emoji: '🌈' },
  { word: 'ЯБЛУКО', split: 'Я-БЛУ-КО', count: 3, emoji: '🍎' },
  { word: 'ЛИСИЦЯ', split: 'ЛИ-СИ-ЦЯ', count: 3, emoji: '🦊' },
  { word: 'УКРАЇНА', split: 'У-КРА-Ї-НА', count: 4, emoji: '🇺🇦' },
  { word: 'ПЕРШОКЛАСНИК', split: 'ПЕР-ШО-КЛАС-НИК', count: 4, emoji: '🎒' },
];

export const FIRST_LETTER_ITEMS = [
  { word: 'Аґрус', letter: 'А', emoji: '🫒', options: ['А', 'О', 'М', 'С'] },
  { word: 'Бджола', letter: 'Б', emoji: '🐝', options: ['П', 'Б', 'В', 'Д'] },
  { word: 'Вовк', letter: 'В', emoji: '🐺', options: ['В', 'Ф', 'Л', 'Б'] },
  { word: 'Гриб', letter: 'Г', emoji: '🍄', options: ['К', 'Х', 'Г', 'Т'] },
  { word: 'Дерево', letter: 'Д', emoji: '🌳', options: ['Т', 'Д', 'Р', 'Л'] },
  { word: 'Їжак', letter: 'Ї', emoji: '🦔', options: ['І', 'Ї', 'Й', 'Є'] },
  { word: 'Калина', letter: 'К', emoji: '🫐', options: ['К', 'Г', 'М', 'Н'] },
  { word: 'Лелека', letter: 'Л', emoji: '🕊️', options: ['Р', 'Л', 'Н', 'С'] },
  { word: 'Метелик', letter: 'М', emoji: '🦋', options: ['Н', 'В', 'М', 'П'] },
  { word: 'Сонце', letter: 'С', emoji: '☀️', options: ['З', 'С', 'Ц', 'Ш'] },
  { word: 'Щука', letter: 'Щ', emoji: '🐟', options: ['Ш', 'Ч', 'Щ', 'Ж'] },
  { word: 'Яблуко', letter: 'Я', emoji: '🍎', options: ['Ю', 'Є', 'Я', 'А'] },
];

export const MISSING_LETTER_ITEMS = [
  { masked: 'С_НЦЕ', missing: 'О', full: 'СОНЦЕ', emoji: '☀️', options: ['О', 'А', 'У', 'И'] },
  { masked: 'ШК_ЛА', missing: 'О', full: 'ШКОЛА', emoji: '🏫', options: ['А', 'О', 'Е', 'І'] },
  { masked: 'КН_ГА', missing: 'И', full: 'КНИГА', emoji: '📖', options: ['І', 'И', 'Е', 'Ї'] },
  { masked: 'С_ВА', missing: 'О', full: 'СОВА', emoji: '🦉', options: ['А', 'О', 'У', 'И'] },
  { masked: 'БІ_КА', missing: 'Л', full: 'БІЛКА', emoji: '🐿️', options: ['Р', 'Л', 'Н', 'М'] },
  { masked: 'З_МА', missing: 'И', full: 'ЗИМА', emoji: '❄️', options: ['І', 'И', 'Е', 'А'] },
  { masked: 'ЇЖ_К', missing: 'А', full: 'ЇЖАК', emoji: '🦔', options: ['О', 'А', 'У', 'Е'] },
  { masked: 'ДРУ_БА', missing: 'Ж', full: 'ДРУЖБА', emoji: '🤝', options: ['Ш', 'Ж', 'З', 'Ч'] },
  { masked: 'УКРА_НА', missing: 'Ї', full: 'УКРАЇНА', emoji: '🇺🇦', options: ['І', 'Ї', 'Й', 'Е'] },
  { masked: 'П_РТА', missing: 'А', full: 'ПАРТА', emoji: '🪑', options: ['О', 'А', 'Е', 'У'] },
];

export const EN_COLORS_DATA = [
  { word: 'Red', uk: 'Червоний', hex: '#EF4444' },
  { word: 'Blue', uk: 'Синій', hex: '#2563EB' },
  { word: 'Yellow', uk: 'Жовтий', hex: '#FACC15' },
  { word: 'Green', uk: 'Зелений', hex: '#16A34A' },
  { word: 'Orange', uk: 'Помаранчевий', hex: '#F97316' },
  { word: 'Purple', uk: 'Фіолетовий', hex: '#9333EA' },
  { word: 'Pink', uk: 'Рожевий', hex: '#EC4899' },
  { word: 'Brown', uk: 'Коричневий', hex: '#92400E' },
  { word: 'Black', uk: 'Чорний', hex: '#1E293B' },
  { word: 'White', uk: 'Білий', hex: '#F8FAFC' },
];

export const EN_ANIMALS_DATA = [
  { word: 'Cat', uk: 'Кіт', emoji: '🐱' },
  { word: 'Dog', uk: 'Собака', emoji: '🐶' },
  { word: 'Owl', uk: 'Сова', emoji: '🦉' },
  { word: 'Fox', uk: 'Лисиця', emoji: '🦊' },
  { word: 'Bear', uk: 'Ведмідь', emoji: '🐻' },
  { word: 'Frog', uk: 'Жаба', emoji: '🐸' },
  { word: 'Duck', uk: 'Качка', emoji: '🦆' },
  { word: 'Rabbit', uk: 'Кролик', emoji: '🐰' },
  { word: 'Lion', uk: 'Лев', emoji: '🦁' },
  { word: 'Elephant', uk: 'Слон', emoji: '🐘' },
];

export const EN_NUMBERS_DATA = [
  { num: 1, word: 'One', emoji: '🍎' },
  { num: 2, word: 'Two', emoji: '🦋🦋' },
  { num: 3, word: 'Three', emoji: '⭐⭐⭐' },
  { num: 4, word: 'Four', emoji: '🌸🌸🌸🌸' },
  { num: 5, word: 'Five', emoji: '🖐️' },
  { num: 6, word: 'Six', emoji: '🐝🐝🐝🐝🐝🐝' },
  { num: 7, word: 'Seven', emoji: '🌈' },
  { num: 8, word: 'Eight', emoji: '🐙' },
  { num: 9, word: 'Nine', emoji: '🎈' },
  { num: 10, word: 'Ten', emoji: '🔟' },
];

export const EN_SCHOOL_DATA = [
  { word: 'Book', uk: 'Книга', emoji: '📖' },
  { word: 'Pen', uk: 'Ручка', emoji: '🖊️' },
  { word: 'Pencil', uk: 'Олівець', emoji: '✏️' },
  { word: 'Ruler', uk: 'Лінійка', emoji: '📏' },
  { word: 'Bag', uk: 'Портфель', emoji: '🎒' },
  { word: 'Desk', uk: 'Парта', emoji: '🪑' },
  { word: 'Apple', uk: 'Яблуко', emoji: '🍎' },
  { word: 'Bell', uk: 'Дзвінок', emoji: '🔔' },
];

export const TRAFFIC_SCENARIOS = [
  {
    emoji: '🟢',
    prompt: 'На пішохідному світлофорі загорівся ЗЕЛЕНИЙ чоловічок. Що робимо?',
    options: [
      'Переконуємося, що машини зупинилися, і спокійно переходимо',
      'Біжимо не дивлячись по сторонах',
      'Граємося м’ячем посеред дороги',
    ],
    correctIndex: 0,
    explanation: 'Навіть на зелене світло спершу подивися ліворуч і праворуч!',
  },
  {
    emoji: '🔴',
    prompt: 'На світлофорі світиться ЧЕРВОНИЙ сигнал. Як вчинити?',
    options: [
      'Стоїмо на тротуарі й чекаємо зеленого сигналу',
      'Швиденько перебігаємо дорогу',
      'Їдемо на самокаті через дорогу',
    ],
    correctIndex: 0,
    explanation: 'Червоний колір означає «Стій! Рух заборонено».',
  },
  {
    emoji: '🦓',
    prompt: 'Як називається біла смугаста доріжка для пішоходів на дорозі?',
    options: ['Зебра (пішохідний перехід)', 'Велодоріжка', 'Парковка'],
    correctIndex: 0,
    explanation: 'Білі смуги на асфальті називають «зеброю».',
  },
  {
    emoji: '📞',
    prompt: 'Який єдиний номер екстреної допомоги в Україні треба знати кожній дитині?',
    options: ['112', '777', '000'],
    correctIndex: 0,
    explanation: '112 — єдиний номер виклику поліції, швидкої та рятувальників.',
  },
  {
    emoji: '🚗',
    prompt: 'Де у вечірній час має бути світловідбивач (флікер) у школяра?',
    options: [
      'На рюкзаку чи куртці, щоб водій здалеку бачив дитину',
      'Схованим глибоко у кишені',
      'На дні пенала',
    ],
    correctIndex: 0,
    explanation: 'Флікер світиться у світлі фар і береже твоє життя ввечері!',
  },
  {
    emoji: '🚪',
    prompt: 'Хтось незнайомий дзвонить у двері, коли ти сам удома. Твої дії?',
    options: [
      'Нікому не відчиняти двері й зателефонувати батькам',
      'Відчинити і спитати, хто там',
      'Запросити в гості',
    ],
    correctIndex: 0,
    explanation: 'Ніколи не відчиняй двері незнайомцям, навіть якщо вони називаються знайомими!',
  },
];

export const ECO_ITEMS: Array<{
  label: string;
  emoji: string;
  bin: 'paper' | 'plastic' | 'organic';
  hint: string;
}> = [
  { label: 'Старий зошит', emoji: '📓', bin: 'paper', hint: 'Зошит зроблено з паперу.' },
  { label: 'Пластикова пляшка', emoji: '🧴', bin: 'plastic', hint: 'Пляшка — це пластик.' },
  { label: 'Огризок яблука', emoji: '🍏', bin: 'organic', hint: 'Залишки їжі — органіка.' },
  { label: 'Картонна коробка', emoji: '📦', bin: 'paper', hint: 'Картон іде в макулатуру (папір).' },
  { label: 'Стаканчик від йогурту', emoji: '🥤', bin: 'plastic', hint: 'Це пластикова тара.' },
  { label: 'Шкірка банана', emoji: '🍌', bin: 'organic', hint: 'Органічні рештки стають компостом.' },
  { label: 'Газета', emoji: '📰', bin: 'paper', hint: 'Газета — це папір.' },
  { label: 'Пакет з супермаркету', emoji: '🛍️', bin: 'plastic', hint: 'Поліетиленовий пакет — пластик.' },
  { label: 'Опале листя', emoji: '🍂', bin: 'organic', hint: 'Листя — природна органіка.' },
];

export const SEASONS_TASKS = [
  {
    seasonEmoji: '❄️⛄',
    prompt: 'Надворі лежить сніг і мороз −6°. Яку пору року описано і що вдягти?',
    options: ['Зима: теплу куртку, шапку й рукавиці', 'Літо: шорти і панамку', 'Весна: гумові чобітки на траву'],
    correctIndex: 0,
    explanation: 'Узимку холодно, тому потрібно вдягатися дуже тепло.',
  },
  {
    seasonEmoji: '🌷🌱',
    prompt: 'Тане сніг, біжать струмки, з вирію летять лелеки. Яка це пора року?',
    options: ['Весна', 'Зима', 'Осінь'],
    correctIndex: 0,
    explanation: 'Навесні природа прокидається від зимового сну.',
  },
  {
    seasonEmoji: '☀️🏖️',
    prompt: 'Світить гаряче сонце +28°, на деревах стигнуть вишні. Що беремо на прогулянку?',
    options: ['Панамку від сонця і пляшечку води', 'Шубу й валянки', 'Лижі'],
    correctIndex: 0,
    explanation: 'Влітку головний убір захищає від теплового удару.',
  },
  {
    seasonEmoji: '🍂☔',
    prompt: 'Жовтіє листя на березах, часто йде дощ. Що знадобиться дорогою до школи?',
    options: ['Парасолька і непромокальна куртка', 'Санчата', 'Купальник'],
    correctIndex: 0,
    explanation: 'Восени прохолодно й дощиться — парасолька стане у пригоді!',
  },
  {
    seasonEmoji: '🌈🌦️',
    prompt: 'Коли після теплого дощу виглядає сонечко, що з’являється на небі?',
    options: ['Веселка з 7 кольорів', 'Хуртовина', 'Заморозок'],
    correctIndex: 0,
    explanation: 'Сонячні промені заломлюються у крапельках дощу — і виникає веселка.',
  },
];

export const PATTERN_TASKS = [
  {
    sequence: ['🍎', '🍐', '🍎', '🍐', '🍎'],
    answer: '🍐',
    options: ['🍐', '🍎', '🥕', '🍌'],
    hint: 'Чергуються яблуко і груша.',
  },
  {
    sequence: ['🔵', '🔵', '🟡', '🔵', '🔵'],
    answer: '🟡',
    options: ['🟡', '🔵', '🟢', '🔴'],
    hint: 'Після двох синіх кружечків завжди йде один жовтий.',
  },
  {
    sequence: ['⭐', '🌙', '☀️', '⭐', '🌙'],
    answer: '☀️',
    options: ['☀️', '⭐', '🌙', '☁️'],
    hint: 'Послідовність із трьох картинок: зірка, місяць, сонце.',
  },
  {
    sequence: ['1️⃣', '2️⃣', '3️⃣', '1️⃣', '2️⃣'],
    answer: '3️⃣',
    options: ['3️⃣', '1️⃣', '2️⃣', '4️⃣'],
    hint: 'Повторюється рахунок 1, 2, 3.',
  },
  {
    sequence: ['🐶', '🐱', '🐶', '🐱', '🐶'],
    answer: '🐱',
    options: ['🐱', '🐶', '🦉', '🐰'],
    hint: 'Песик і котик змінюють один одного.',
  },
  {
    sequence: ['🔺', '🟦', '🟢', '🔺', '🟦'],
    answer: '🟢',
    options: ['🟢', '🔺', '🟦', '⭐'],
    hint: 'Трикутник → квадрат → коло.',
  },
];

export const ODD_ONE_OUT_TASKS = [
  {
    items: [
      { label: 'Яблуко', emoji: '🍎' },
      { label: 'Груша', emoji: '🍐' },
      { label: 'Морква', emoji: '🥕' },
      { label: 'Слива', emoji: '🫐' },
    ],
    oddIndex: 2,
    reason: 'Морква — це овоч, а всі інші — фрукти!',
  },
  {
    items: [
      { label: 'Олівець', emoji: '✏️' },
      { label: 'Книга', emoji: '📖' },
      { label: 'Зошит', emoji: '📓' },
      { label: 'Морозиво', emoji: '🍦' },
    ],
    oddIndex: 3,
    reason: 'Морозиво — це ласощі, а олівець, книга і зошит — шкільне приладдя!',
  },
  {
    items: [
      { label: 'Сова', emoji: '🦉' },
      { label: 'Лелека', emoji: '🕊️' },
      { label: 'Качка', emoji: '🦆' },
      { label: 'Лисиця', emoji: '🦊' },
    ],
    oddIndex: 3,
    reason: 'Лисиця — звір (ссавець), а решта — птахи!',
  },
  {
    items: [
      { label: 'Автобус', emoji: '🚌' },
      { label: 'Потяг', emoji: '🚂' },
      { label: 'Літак', emoji: '✈️' },
      { label: 'Ялинка', emoji: '🌲' },
    ],
    oddIndex: 3,
    reason: 'Ялинка — рослина, а все інше — транспорт!',
  },
  {
    items: [
      { label: 'А', emoji: '🅰️' },
      { label: 'О', emoji: '⭕' },
      { label: 'У', emoji: '🇺🇦' },
      { label: '5', emoji: '5️⃣' },
    ],
    oddIndex: 3,
    reason: '5 — це цифра, а А, О, У — голосні букви!',
  },
  {
    items: [
      { label: 'Сніг', emoji: '❄️' },
      { label: 'Сніговик', emoji: '⛄' },
      { label: 'Рукавиці', emoji: '🧤' },
      { label: 'Полуниця', emoji: '🍓' },
    ],
    oddIndex: 3,
    reason: 'Полуниця дозріває влітку, а сніг, сніговик і рукавиці — зимові!',
  },
];

export const PIANO_NOTES = [
  { id: 'do', label: 'До', freq: 261.63, color: 'bg-rose-500 text-white border-rose-600' },
  { id: 're', label: 'Ре', freq: 293.66, color: 'bg-orange-500 text-white border-orange-600' },
  { id: 'mi', label: 'Мі', freq: 329.63, color: 'bg-amber-400 text-slate-900 border-amber-500' },
  { id: 'fa', label: 'Фа', freq: 349.23, color: 'bg-emerald-500 text-white border-emerald-600' },
  { id: 'sol', label: 'Соль', freq: 392.0, color: 'bg-sky-500 text-white border-sky-600' },
  { id: 'la', label: 'Ля', freq: 440.0, color: 'bg-indigo-500 text-white border-indigo-600' },
  { id: 'si', label: 'Сі', freq: 493.88, color: 'bg-violet-500 text-white border-violet-600' },
  { id: 'do2', label: 'До+', freq: 523.25, color: 'bg-pink-500 text-white border-pink-600' },
];

export const PIANO_MELODIES = [
  {
    title: 'Весела драбинка',
    sequence: ['do', 're', 'mi', 'fa', 'sol'],
  },
  {
    title: 'Пісенька сонечка',
    sequence: ['sol', 'mi', 'sol', 'mi', 'do'],
  },
  {
    title: 'Дзвіночок 1-Г',
    sequence: ['do', 'mi', 'sol', 'do2'],
  },
  {
    title: 'Колискова для Мудрика',
    sequence: ['mi', 're', 'do', 're', 'mi', 'mi'],
  },
];
