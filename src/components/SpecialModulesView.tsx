import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Ear,
  Globe,
  Hash,
  HelpCircle,
  Languages,
  Puzzle,
  RefreshCw,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  SENTENCE_PUZZLES,
  TEACH_ME_ITEMS,
  TEXTBOOKS,
  UKRAINIAN_ALPHABET,
} from '../data/curriculum';
import { LetterItem, SpecialModuleTab, SubjectId, TeachMeItem } from '../types';
import { playGentleRetryChime, playSoftTap, playSuccessChime } from '../utils/soundEffects';
import { speakText } from '../utils/speech';

interface SpecialModulesViewProps {
  activeTab: SpecialModuleTab;
  chimesEnabled: boolean;
  onSelectTab: (tab: SpecialModuleTab) => void;
  onSentenceBuilt: () => void;
  onSmartLessonDone: () => void;
}

const SUBJECT_TABS: Array<{
  id: SubjectId;
  label: string;
  icon: typeof BookOpen;
}> = [
  { id: 'ukrainian', label: 'Українська мова', icon: BookOpen },
  { id: 'math', label: 'Математика', icon: Calculator },
  { id: 'nature', label: 'Я досліджую світ', icon: Globe },
  { id: 'english', label: 'Англійська мова', icon: Languages },
];

const MODULE_TABS: Array<{ id: SpecialModuleTab; label: string; icon: typeof Sparkles }> = [
  { id: 'teach-me', label: 'Навчи мене', icon: Sparkles },
  { id: 'alphabet', label: 'Абетка і ABC', icon: BookOpen },
  { id: 'build-sentence', label: 'Збери речення', icon: Puzzle },
  { id: 'smart-helper', label: 'Розумний помічник', icon: Wand2 },
  { id: 'numbers-lab', label: 'Числа 0–20', icon: Hash },
  { id: 'audio-explorer', label: 'Слухай і знаходь', icon: Ear },
];

interface EnglishLetterItem {
  upper: string;
  lower: string;
  word: string;
  emoji: string;
  ua: string;
  extraWords: Array<{ word: string; ua: string; emoji: string }>;
  funFact: string;
}

const ENGLISH_ALPHABET: EnglishLetterItem[] = [
  { upper: 'A', lower: 'a', word: 'Apple', emoji: '🍎', ua: 'Яблуко', extraWords: [{ word: 'Ant', ua: 'Мураха', emoji: '🐜' }, { word: 'Alligator', ua: 'Алігатор', emoji: '🐊' }], funFact: 'Яблука не тонуть у воді, бо на чверть складаються з повітря!' },
  { upper: 'B', lower: 'b', word: 'Book', emoji: '📖', ua: 'Книга', extraWords: [{ word: 'Ball', ua: 'М’яч', emoji: '⚽' }, { word: 'Bear', ua: 'Ведмідь', emoji: '🐻' }], funFact: 'Білі ведмеді під білим хутром насправді мають чорну шкіру!' },
  { upper: 'C', lower: 'c', word: 'Cat', emoji: '🐱', ua: 'Кіт', extraWords: [{ word: 'Cake', ua: 'Торт', emoji: '🎂' }, { word: 'Car', ua: 'Машина', emoji: '🚗' }], funFact: 'Котики проводять майже дві третини доби уві сні та дрімоті!' },
  { upper: 'D', lower: 'd', word: 'Dog', emoji: '🐶', ua: 'Собака', extraWords: [{ word: 'Duck', ua: 'Качка', emoji: '🦆' }, { word: 'Doll', ua: 'Лялька', emoji: '🪆' }], funFact: 'Відбиток носа кожного песика унікальний, як відбиток пальця у людини!' },
  { upper: 'E', lower: 'e', word: 'Egg', emoji: '🥚', ua: 'Яйце', extraWords: [{ word: 'Elephant', ua: 'Слон', emoji: '🐘' }, { word: 'Eye', ua: 'Око', emoji: '👁️' }], funFact: 'Слони — єдині великі наземні звірі, які зовсім не вміють стрибати.' },
  { upper: 'F', lower: 'f', word: 'Fish', emoji: '🐟', ua: 'Риба', extraWords: [{ word: 'Frog', ua: 'Жабка', emoji: '🐸' }, { word: 'Fox', ua: 'Лисиця', emoji: '🦊' }], funFact: 'Деякі тропічні рибки вміють впізнавати обличчя своїх господарів!' },
  { upper: 'G', lower: 'g', word: 'Green', emoji: '🟢', ua: 'Зелений', extraWords: [{ word: 'Giraffe', ua: 'Жираф', emoji: '🦒' }, { word: 'Girl', ua: 'Дівчинка', emoji: '👧' }], funFact: 'Жираф має язик довжиною майже пів метра!' },
  { upper: 'H', lower: 'h', word: 'Hello', emoji: '👋', ua: 'Привіт', extraWords: [{ word: 'Hat', ua: 'Шапка', emoji: '🧢' }, { word: 'Horse', ua: 'Кінь', emoji: '🐴' }], funFact: 'Коні можуть спати стоячи, спираючись на міцні ноги!' },
  { upper: 'I', lower: 'i', word: 'Ice', emoji: '🧊', ua: 'Лід', extraWords: [{ word: 'Ice cream', ua: 'Морозиво', emoji: '🍦' }, { word: 'Igloo', ua: 'Іглу', emoji: '🏔️' }], funFact: 'Кристали льоду у сніжинках завжди мають шість промінчиків.' },
  { upper: 'J', lower: 'j', word: 'Jump', emoji: '🤸', ua: 'Стрибати', extraWords: [{ word: 'Juice', ua: 'Сік', emoji: '🧃' }, { word: 'Jam', ua: 'Варення', emoji: '🍓' }], funFact: 'Кенгуру можуть перестрибнути перешкоду завдовжки як шкільний автобус!' },
  { upper: 'K', lower: 'k', word: 'Kite', emoji: '🪁', ua: 'Повітряний змій', extraWords: [{ word: 'King', ua: 'Король', emoji: '👑' }, { word: 'Kitten', ua: 'Кошеня', emoji: '🐈' }], funFact: 'Перших повітряних зміїв винайшли у Китаї понад дві тисячі років тому!' },
  { upper: 'L', lower: 'l', word: 'Lion', emoji: '🦁', ua: 'Лев', extraWords: [{ word: 'Lemon', ua: 'Лимон', emoji: '🍋' }, { word: 'Leaf', ua: 'Листок', emoji: '🍃' }], funFact: 'Гучний рик лева чути аж за кілька кілометрів!' },
  { upper: 'M', lower: 'm', word: 'Milk', emoji: '🥛', ua: 'Молоко', extraWords: [{ word: 'Moon', ua: 'Місяць', emoji: '🌙' }, { word: 'Mouse', ua: 'Мишка', emoji: '🐭' }], funFact: 'Місяць не світить сам — він відбиває сонячне світло, мов дзеркало!' },
  { upper: 'N', lower: 'n', word: 'Nine', emoji: '9️⃣', ua: 'Дев’ять', extraWords: [{ word: 'Nose', ua: 'Ніс', emoji: '👃' }, { word: 'Nut', ua: 'Горіх', emoji: '🥜' }], funFact: 'У слові Nine буква E наприкінці мовчить і не читається!' },
  { upper: 'O', lower: 'o', word: 'Owl', emoji: '🦉', ua: 'Сова', extraWords: [{ word: 'Orange', ua: 'Апельсин', emoji: '🍊' }, { word: 'Ocean', ua: 'Океан', emoji: '🌊' }], funFact: 'Сова літає абсолютно безшумно завдяки особливому м’якому пір’ю!' },
  { upper: 'P', lower: 'p', word: 'Pencil', emoji: '✏️', ua: 'Олівець', extraWords: [{ word: 'Pen', ua: 'Ручка', emoji: '🖊️' }, { word: 'Parrot', ua: 'Папуга', emoji: '🦜' }], funFact: 'Одним звичайним олівцем можна накреслити лінію довжиною в десятки кілометрів!' },
  { upper: 'Q', lower: 'q', word: 'Queen', emoji: '👑', ua: 'Королева', extraWords: [{ word: 'Quilt', ua: 'Ковдра', emoji: '🛏️' }, { word: 'Quiet', ua: 'Тихий', emoji: '🤫' }], funFact: 'В англійських словах після літери Q майже завжди стоїть подружка U!' },
  { upper: 'R', lower: 'r', word: 'Red', emoji: '🔴', ua: 'Червоний', extraWords: [{ word: 'Rabbit', ua: 'Кролик', emoji: '🐰' }, { word: 'Rainbow', ua: 'Веселка', emoji: '🌈' }], funFact: 'Бджоли бачать кольори трохи інакше за людей і не розрізняють червоний!' },
  { upper: 'S', lower: 's', word: 'Sun', emoji: '☀️', ua: 'Сонце', extraWords: [{ word: 'Star', ua: 'Зірка', emoji: '⭐' }, { word: 'Six', ua: 'Шість', emoji: '6️⃣' }], funFact: 'Світло від Сонця летить до нашої планети Земля лише близько 8 хвилин!' },
  { upper: 'T', lower: 't', word: 'Tree', emoji: '🌳', ua: 'Дерево', extraWords: [{ word: 'Train', ua: 'Поїзд', emoji: '🚆' }, { word: 'Turtle', ua: 'Черепаха', emoji: '🐢' }], funFact: 'Вік спиляного дерева можна порахувати по темних кільцях усередині стовбура!' },
  { upper: 'U', lower: 'u', word: 'Umbrella', emoji: '☂️', ua: 'Парасолька', extraWords: [{ word: 'Up', ua: 'Вгору', emoji: '⬆️' }, { word: 'Unicorn', ua: 'Єдиноріг', emoji: '🦄' }], funFact: 'Перші парасольки в давнину захищали людей не від дощу, а від гарячого сонця!' },
  { upper: 'V', lower: 'v', word: 'Van', emoji: '🚐', ua: 'Фургон', extraWords: [{ word: 'Violin', ua: 'Скрипка', emoji: '🎻' }, { word: 'Vase', ua: 'Ваза', emoji: '🏺' }], funFact: 'Скрипка має 4 струни, а звук створює смичок із кінського волосу!' },
  { upper: 'W', lower: 'w', word: 'Water', emoji: '💧', ua: 'Вода', extraWords: [{ word: 'Whale', ua: 'Кит', emoji: '🐋' }, { word: 'Wind', ua: 'Вітер', emoji: '💨' }], funFact: 'Синій кит — найбільша тварина, яка будь-коли жила на Землі!' },
  { upper: 'X', lower: 'x', word: 'Xylophone', emoji: '🎶', ua: 'Ксилофон', extraWords: [{ word: 'Box', ua: 'Коробка', emoji: '📦' }, { word: 'Fox', ua: 'Лисиця', emoji: '🦊' }], funFact: 'Літера X дуже часто ховається у кінці коротких слів: box, fox, six!' },
  { upper: 'Y', lower: 'y', word: 'Yellow', emoji: '🟡', ua: 'Жовтий', extraWords: [{ word: 'Yoyo', ua: 'Йо-йо', emoji: '🪀' }, { word: 'Yak', ua: 'Як', emoji: '🐃' }], funFact: 'Жовтий — один із двох кольорів Прапора України разом із синім!' },
  { upper: 'Z', lower: 'z', word: 'Zebra', emoji: '🦓', ua: 'Зебра', extraWords: [{ word: 'Zoo', ua: 'Зоопарк', emoji: '🦁' }, { word: 'Zero', ua: 'Нуль', emoji: '0️⃣' }], funFact: 'Смужки на тілі кожної зебри неповторні, як візерунок пальців!' },
];

interface AudioTaskItem {
  id: string;
  label: string;
  emoji: string;
  spoken: string;
  lang: 'uk-UA' | 'en-US';
  tag: string;
}

const AUDIO_EXPLORER_POOL: AudioTaskItem[] = [
  { id: 'au-1', label: 'Літера Ї', emoji: '🦔', spoken: 'Знайди літеру Ї, слово їжак', lang: 'uk-UA', tag: 'Абетка' },
  { id: 'au-2', label: 'Бджола', emoji: '🐝', spoken: 'Знайди працьовиту бджолу', lang: 'uk-UA', tag: 'Тварини' },
  { id: 'au-3', label: 'Число 7', emoji: '7️⃣', spoken: 'Знайди число сім', lang: 'uk-UA', tag: 'Числа' },
  { id: 'au-4', label: 'Жовтий', emoji: '🟡', spoken: 'Знайди жовтий колір', lang: 'uk-UA', tag: 'Кольори' },
  { id: 'au-5', label: 'Червоний', emoji: '🔴', spoken: 'Знайди червоний колір', lang: 'uk-UA', tag: 'Кольори' },
  { id: 'au-6', label: 'Синій', emoji: '🔵', spoken: 'Знайди синій колір', lang: 'uk-UA', tag: 'Кольори' },
  { id: 'au-7', label: 'Сонце', emoji: '☀️', spoken: 'Знайди яскраве сонце', lang: 'uk-UA', tag: 'Природа' },
  { id: 'au-8', label: 'Веселка', emoji: '🌈', spoken: 'Знайди веселку після дощу', lang: 'uk-UA', tag: 'Природа' },
  { id: 'au-9', label: 'Сова', emoji: '🦉', spoken: 'Знайди мудру сову Мудрика', lang: 'uk-UA', tag: 'Тварини' },
  { id: 'au-10', label: 'Cat (Кіт)', emoji: '🐱', spoken: 'Find the Cat', lang: 'en-US', tag: 'English' },
  { id: 'au-11', label: 'Apple (Яблуко)', emoji: '🍎', spoken: 'Find a red Apple', lang: 'en-US', tag: 'English' },
  { id: 'au-12', label: 'Годинник', emoji: '🕒', spoken: 'Знайди годинник', lang: 'uk-UA', tag: 'Математика' },
  // +24 new items => 36 total (3x)
  { id: 'au-13', label: 'Літера Ґ', emoji: '🔘', spoken: 'Знайди літеру Ґ, слово ґудзик', lang: 'uk-UA', tag: 'Абетка' },
  { id: 'au-14', label: 'Абрикос', emoji: '🍑', spoken: 'Знайди абрикос на букву А', lang: 'uk-UA', tag: 'Абетка' },
  { id: 'au-15', label: 'Буквар', emoji: '📘', spoken: 'Знайди шкільний Буквар', lang: 'uk-UA', tag: 'Школа' },
  { id: 'au-16', label: 'Олівець', emoji: '✏️', spoken: 'Знайди кольоровий олівець', lang: 'uk-UA', tag: 'Школа' },
  { id: 'au-17', label: 'Зелений', emoji: '🟢', spoken: 'Знайди зелений колір', lang: 'uk-UA', tag: 'Кольори' },
  { id: 'au-18', label: 'Помаранчевий', emoji: '🟠', spoken: 'Знайди помаранчевий колір', lang: 'uk-UA', tag: 'Кольори' },
  { id: 'au-19', label: 'Число 10', emoji: '🔟', spoken: 'Знайди число десять', lang: 'uk-UA', tag: 'Числа' },
  { id: 'au-20', label: 'Трикутник', emoji: '🔺', spoken: 'Знайди червоний трикутник', lang: 'uk-UA', tag: 'Математика' },
  { id: 'au-21', label: 'Лисиця', emoji: '🦊', spoken: 'Знайди руду лисицю', lang: 'uk-UA', tag: 'Тварини' },
  { id: 'au-22', label: 'Білка', emoji: '🐿️', spoken: 'Знайди пухнасту білку', lang: 'uk-UA', tag: 'Тварини' },
  { id: 'au-23', label: 'Лелека', emoji: '🕊️', spoken: 'Знайди білого лелеку', lang: 'uk-UA', tag: 'Птахи' },
  { id: 'au-24', label: 'Дерево', emoji: '🌳', spoken: 'Знайди зелене дерево', lang: 'uk-UA', tag: 'Природа' },
  { id: 'au-25', label: 'Дощ', emoji: '🌧️', spoken: 'Знайди дощову хмаринку', lang: 'uk-UA', tag: 'Природа' },
  { id: 'au-26', label: 'Прапор', emoji: '🇺🇦', spoken: 'Знайди синьо-жовтий прапор України', lang: 'uk-UA', tag: 'Україна' },
  { id: 'au-27', label: 'Карпати', emoji: '⛰️', spoken: 'Знайди високі гори Карпати', lang: 'uk-UA', tag: 'Україна' },
  { id: 'au-28', label: 'Dog (Собака)', emoji: '🐶', spoken: 'Find the friendly Dog', lang: 'en-US', tag: 'English' },
  { id: 'au-29', label: 'Book (Книга)', emoji: '📖', spoken: 'Find the English Book', lang: 'en-US', tag: 'English' },
  { id: 'au-30', label: 'Ball (М’яч)', emoji: '⚽', spoken: 'Find the football Ball', lang: 'en-US', tag: 'English' },
  { id: 'au-31', label: 'Banana (Банан)', emoji: '🍌', spoken: 'Find a yellow Banana', lang: 'en-US', tag: 'English' },
  { id: 'au-32', label: 'Milk (Молоко)', emoji: '🥛', spoken: 'Find warm Milk', lang: 'en-US', tag: 'English' },
  { id: 'au-33', label: 'Rabbit (Кролик)', emoji: '🐰', spoken: 'Find the white Rabbit', lang: 'en-US', tag: 'English' },
  { id: 'au-34', label: 'Star (Зірка)', emoji: '⭐', spoken: 'Find the golden Star', lang: 'en-US', tag: 'English' },
  { id: 'au-35', label: 'Ракета', emoji: '🚀', spoken: 'Знайди космічну ракету', lang: 'uk-UA', tag: 'Космос' },
  { id: 'au-36', label: 'Земля', emoji: '🌍', spoken: 'Знайди нашу планету Земля', lang: 'uk-UA', tag: 'Космос' },
];

const NUMBER_WORDS_UA = [
  'Нуль',
  'Один',
  'Два',
  'Три',
  'Чотири',
  'П’ять',
  'Шість',
  'Сім',
  'Вісім',
  'Дев’ять',
  'Десять',
  'Одинадцять',
  'Дванадцять',
  'Тринадцять',
  'Чотирнадцять',
  'П’ятнадцять',
  'Шістнадцять',
  'Сімнадцять',
  'Вісімнадцять',
  'Дев’ятнадцять',
  'Двадцять',
];

function shuffleWords(words: string[]): Array<{ id: string; text: string }> {
  const mapped = words.map((text, idx) => ({ id: `${idx}-${text}`, text }));
  for (let i = mapped.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [mapped[i], mapped[j]] = [mapped[j], mapped[i]];
  }
  return mapped;
}

function buildAudioRound(targetIdx: number): AudioTaskItem[] {
  const target = AUDIO_EXPLORER_POOL[targetIdx % AUDIO_EXPLORER_POOL.length];
  const others = AUDIO_EXPLORER_POOL.filter((item) => item.id !== target.id);
  const pickedOthers: AudioTaskItem[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = (targetIdx * 3 + i * 2) % others.length;
    if (!pickedOthers.includes(others[idx])) {
      pickedOthers.push(others[idx]);
    }
  }
  const combined = [target, ...pickedOthers];
  for (let i = combined.length - 1; i > 0; i--) {
    const j = (targetIdx + i * 2) % (i + 1);
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }
  return combined;
}

export function SpecialModulesView({
  activeTab,
  chimesEnabled,
  onSelectTab,
  onSentenceBuilt,
  onSmartLessonDone,
}: SpecialModulesViewProps) {
  // Shared subject filter for Teach Me, Sentence Builder, Smart Helper
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('ukrainian');

  // 1. «Навчи мене» state
  const subjectTeachItems = useMemo(
    () => TEACH_ME_ITEMS.filter((item) => item.subject === selectedSubject),
    [selectedSubject]
  );
  const [teachPage, setTeachPage] = useState(1);
  const [selectedTeachId, setSelectedTeachId] = useState<string>(TEACH_ME_ITEMS[0].id);
  const selectedTeachItem: TeachMeItem =
    subjectTeachItems.find((i) => i.id === selectedTeachId) ?? subjectTeachItems[0];
  const [teachCheckChoice, setTeachCheckChoice] = useState<number | null>(null);
  const TEACH_PER_PAGE = 9;
  const teachTotalPages = Math.max(1, Math.ceil(subjectTeachItems.length / TEACH_PER_PAGE));
  const safeTeachPage = Math.min(teachPage, teachTotalPages);
  const visibleTeachItems = subjectTeachItems.slice(
    (safeTeachPage - 1) * TEACH_PER_PAGE,
    safeTeachPage * TEACH_PER_PAGE
  );

  // 2. «Абетка» state (preserved and expanded!)
  const [alphabetMode, setAlphabetMode] = useState<'uk' | 'en'>('uk');
  const [alphabetFilter, setAlphabetFilter] = useState<'all' | 'vowel' | 'consonant' | 'sign'>('all');
  const [selectedLetter, setSelectedLetter] = useState<LetterItem>(UKRAINIAN_ALPHABET[0]);
  const [selectedEnLetter, setSelectedEnLetter] = useState(ENGLISH_ALPHABET[0]);
  const filteredAlphabet = useMemo(
    () =>
      alphabetFilter === 'all'
        ? UKRAINIAN_ALPHABET
        : UKRAINIAN_ALPHABET.filter((l) => l.soundType === alphabetFilter),
    [alphabetFilter]
  );

  // 3. «Збери речення» state
  const subjectSentences = useMemo(
    () => SENTENCE_PUZZLES.filter((s) => s.subject === selectedSubject),
    [selectedSubject]
  );
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const safeSentenceIndex = sentenceIndex % subjectSentences.length;
  const currentSentence = subjectSentences[safeSentenceIndex];
  const [poolTokens, setPoolTokens] = useState(() =>
    shuffleWords(currentSentence.target.split(' '))
  );
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [showSentenceHint, setShowSentenceHint] = useState(false);
  const [sentenceStatus, setSentenceStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const resetSentencePuzzle = (nextIdx: number, list = subjectSentences) => {
    const safeIdx = nextIdx % list.length;
    const nextTarget = list[safeIdx].target.split(' ');
    setSentenceIndex(safeIdx);
    setPoolTokens(shuffleWords(nextTarget));
    setPickedIds([]);
    setShowSentenceHint(false);
    setSentenceStatus('idle');
  };

  // 4. «Розумний помічник» state
  const availableTopics = useMemo(
    () =>
      TEXTBOOKS.filter((book) => book.subject === selectedSubject).flatMap((book) =>
        book.topics.map((topic) => ({ ...topic, bookTitle: book.title }))
      ),
    [selectedSubject]
  );
  const [selectedTopicId, setSelectedTopicId] = useState<string>(availableTopics[0]?.id ?? '');
  const activeSmartTopic =
    availableTopics.find((t) => t.id === selectedTopicId) ?? availableTopics[0];
  const [showPracticeAnswer, setShowPracticeAnswer] = useState(false);
  const [selectedLeftPair, setSelectedLeftPair] = useState<string | null>(null);
  const [matchedLefts, setMatchedLefts] = useState<string[]>([]);
  const [smartCompleted, setSmartCompleted] = useState(false);

  // 5. «Числа 0–20» state
  const [selectedNumber, setSelectedNumber] = useState(7);

  // 6. «Слухай і знаходь» state
  const [audioRoundIdx, setAudioRoundIdx] = useState(0);
  const [audioChoiceId, setAudioChoiceId] = useState<string | null>(null);
  const [audioStreak, setAudioStreak] = useState(0);
  const currentAudioTarget = AUDIO_EXPLORER_POOL[audioRoundIdx % AUDIO_EXPLORER_POOL.length];
  const currentAudioOptions = useMemo(() => buildAudioRound(audioRoundIdx), [audioRoundIdx]);

  const rightPairsShuffled = useMemo(() => {
    if (!activeSmartTopic) return [];
    return [...activeSmartTopic.miniGamePairs]
      .map((p) => p.right)
      .sort((a, b) => a.localeCompare(b, 'uk'));
  }, [activeSmartTopic]);

  const handleSelectSubject = (subject: SubjectId) => {
    playSoftTap(chimesEnabled);
    setSelectedSubject(subject);

    const firstTeach = TEACH_ME_ITEMS.find((i) => i.subject === subject);
    if (firstTeach) setSelectedTeachId(firstTeach.id);
    setTeachPage(1);
    setTeachCheckChoice(null);

    const nextSentences = SENTENCE_PUZZLES.filter((s) => s.subject === subject);
    if (nextSentences.length > 0) {
      resetSentencePuzzle(0, nextSentences);
    }

    const firstTopic = TEXTBOOKS.find((b) => b.subject === subject)?.topics[0]?.id ?? '';
    setSelectedTopicId(firstTopic);
    setShowPracticeAnswer(false);
    setSelectedLeftPair(null);
    setMatchedLefts([]);
    setSmartCompleted(false);
  };

  const builtTokens = pickedIds
    .map((id) => poolTokens.find((t) => t.id === id))
    .filter((t): t is { id: string; text: string } => Boolean(t));

  const handleToggleWordToken = (id: string, text: string) => {
    if (sentenceStatus === 'correct') return;
    playSoftTap(chimesEnabled);
    speakText(text, currentSentence.lang ?? 'uk-UA');
    if (pickedIds.includes(id)) {
      setPickedIds((prev) => prev.filter((item) => item !== id));
      setSentenceStatus('idle');
    } else {
      setPickedIds((prev) => [...prev, id]);
      setSentenceStatus('idle');
    }
  };

  const handleCheckSentence = () => {
    const assembled = builtTokens.map((t) => t.text).join(' ');
    if (assembled === currentSentence.target) {
      setSentenceStatus('correct');
      playSuccessChime(chimesEnabled);
      speakText(
        currentSentence.lang === 'en-US'
          ? `Great job! ${currentSentence.target}`
          : `Молодець! ${currentSentence.target}`,
        currentSentence.lang ?? 'uk-UA'
      );
      onSentenceBuilt();
    } else {
      setSentenceStatus('wrong');
      playGentleRetryChime(chimesEnabled);
    }
  };

  const handleSelectSmartTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setShowPracticeAnswer(false);
    setSelectedLeftPair(null);
    setMatchedLefts([]);
    setSmartCompleted(false);
  };

  const handleMatchRight = (rightText: string) => {
    if (!selectedLeftPair || !activeSmartTopic) return;
    const expected = activeSmartTopic.miniGamePairs.find((p) => p.left === selectedLeftPair);
    if (expected && expected.right === rightText) {
      playSuccessChime(chimesEnabled);
      const nextMatched = [...matchedLefts, selectedLeftPair];
      setMatchedLefts(nextMatched);
      setSelectedLeftPair(null);
      if (nextMatched.length === activeSmartTopic.miniGamePairs.length && !smartCompleted) {
        setSmartCompleted(true);
        onSmartLessonDone();
      }
    } else {
      playGentleRetryChime(chimesEnabled);
      setSelectedLeftPair(null);
    }
  };

  const activeTopicIdx = availableTopics.findIndex((t) => t.id === activeSmartTopic?.id);
  const nextTopic =
    activeTopicIdx >= 0 && availableTopics.length > 1
      ? availableTopics[(activeTopicIdx + 1) % availableTopics.length]
      : null;

  const showSubjectSwitcher =
    activeTab === 'teach-me' || activeTab === 'build-sentence' || activeTab === 'smart-helper';

  const numberPairs = useMemo(() => {
    if (selectedNumber <= 1 || selectedNumber > 10) return [];
    const pairs: Array<{ a: number; b: number }> = [];
    for (let i = 1; i < selectedNumber; i++) {
      pairs.push({ a: i, b: selectedNumber - i });
    }
    return pairs;
  }, [selectedNumber]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          Навчальні модулі для Ніки · 1-Г
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          6 офлайн-тренажерів з озвученням для Ніки: Абетка 33 літери, Навчи мене по предметах,
          Збери речення, Розумний помічник, Числа 0–20 та Слухай і знаходь
        </p>
      </div>

      {/* 6 Module Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {MODULE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playSoftTap(chimesEnabled);
                onSelectTab(tab.id);
              }}
              className={`inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                isActive
                  ? 'border-[#0057B7] bg-[#0057B7] text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Subject Switcher for Teach Me, Sentence Builder, Smart Helper */}
      {showSubjectSwitcher && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {SUBJECT_TABS.map((sub) => {
            const Icon = sub.icon;
            const isActive = selectedSubject === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => handleSelectSubject(sub.id)}
                className={`flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border px-3.5 py-2 text-xs sm:text-sm font-bold transition-all ${
                  isActive
                    ? 'border-amber-400 bg-amber-50 text-slate-900 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 text-[#0057B7]" aria-hidden="true" />
                <span className="truncate">{sub.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* MODULE 1: «НАВЧИ МЕНЕ» */}
      {activeTab === 'teach-me' && selectedTeachItem && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3 content-start">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
              <span className="text-xs font-bold text-slate-600 tabular-nums">
                Теми модуля: {subjectTeachItems.length} карток з цікавинками
              </span>
              {teachTotalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: teachTotalPages }, (_, idx) => {
                    const p = idx + 1;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setTeachPage(p)}
                        className={`min-h-[34px] rounded-lg px-3 text-xs font-bold ${
                          safeTeachPage === p
                            ? 'bg-[#0057B7] text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        Сторінка {p}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visibleTeachItems.map((item) => {
                const isSelected = selectedTeachItem.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedTeachId(item.id);
                      setTeachCheckChoice(null);
                      playSoftTap(chimesEnabled);
                      speakText(item.spokenText, item.lang ?? 'uk-UA');
                    }}
                    className={`flex min-h-[126px] flex-col items-center justify-center rounded-2xl border p-4 text-center transition-colors ${
                      isSelected
                        ? 'border-[#0057B7] bg-blue-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className="text-3xl sm:text-4xl font-bold text-[#0057B7]">{item.symbol}</div>
                    <div className="mt-2 text-sm font-bold text-slate-900 line-clamp-2">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                      {item.category}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-white p-6 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-amber-50 text-3xl sm:text-4xl font-bold text-[#0057B7] text-center px-1">
                  {selectedTeachItem.symbol}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speakText(selectedTeachItem.spokenText, selectedTeachItem.lang ?? 'uk-UA')
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0057B7] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Послухати
                </button>
              </div>

              <div>
                <div className="text-xs font-bold text-amber-700">{selectedTeachItem.category}</div>
                <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  {selectedTeachItem.title}
                </h2>
                <div className="mt-0.5 text-xs font-semibold text-[#0057B7]">
                  {selectedTeachItem.subtitle}
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-700">
                {selectedTeachItem.explanation}
              </p>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-950">
                Цікаво знати: {selectedTeachItem.funFact}
              </div>

              {selectedTeachItem.checkQuestion && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#0057B7]">
                    Міні-перевірка від Мудрика
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {selectedTeachItem.checkQuestion.prompt}
                  </div>
                  <div className="flex flex-col gap-2">
                    {selectedTeachItem.checkQuestion.options.map((opt, idx) => {
                      const isPicked = teachCheckChoice === idx;
                      const isRight = idx === selectedTeachItem.checkQuestion?.correctIndex;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setTeachCheckChoice(idx);
                            if (isRight) {
                              playSuccessChime(chimesEnabled);
                              speakText(
                                selectedTeachItem.checkQuestion?.explanation ?? 'Правильно!',
                                'uk-UA'
                              );
                            } else {
                              playGentleRetryChime(chimesEnabled);
                            }
                          }}
                          className={`min-h-[40px] rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                            teachCheckChoice === null
                              ? 'border-slate-200 bg-white text-slate-800 hover:border-blue-300'
                              : isRight
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                                : isPicked
                                  ? 'border-rose-500 bg-rose-50 text-rose-900'
                                  : 'border-slate-200 bg-white text-slate-400'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {teachCheckChoice !== null && (
                    <div className="text-xs font-semibold text-emerald-800">
                      {selectedTeachItem.checkQuestion.explanation}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODULE 2: «АБЕТКА І ABC» (Усі 33 українські літери + Англійський алфавіт) */}
      {activeTab === 'alphabet' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAlphabetMode('uk')}
                className={`min-h-[40px] rounded-xl px-4 text-xs font-bold ${
                  alphabetMode === 'uk'
                    ? 'bg-[#0057B7] text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Українська абетка (33 літери)
              </button>
              <button
                type="button"
                onClick={() => setAlphabetMode('en')}
                className={`min-h-[40px] rounded-xl px-4 text-xs font-bold ${
                  alphabetMode === 'en'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                English Alphabet (26 letters)
              </button>
            </div>

            {alphabetMode === 'uk' && (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Усі 33' },
                    { id: 'vowel', label: 'Голосні' },
                    { id: 'consonant', label: 'Приголосні' },
                    { id: 'sign', label: 'Знак Ь' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setAlphabetFilter(f.id)}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-bold ${
                      alphabetFilter === f.id
                        ? 'bg-amber-400 text-slate-900'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {alphabetMode === 'uk' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 lg:col-span-8">
                {filteredAlphabet.map((item) => {
                  const isSel = selectedLetter.upper === item.upper;
                  const typeDot =
                    item.soundType === 'vowel'
                      ? 'bg-rose-500'
                      : item.soundType === 'consonant'
                        ? 'bg-[#0057B7]'
                        : 'bg-slate-400';
                  return (
                    <button
                      key={item.upper}
                      type="button"
                      onClick={() => {
                        setSelectedLetter(item);
                        playSoftTap(chimesEnabled);
                        speakText(
                          `Буква ${item.upper}. ${item.exampleWord}. По складах: ${item.syllables}`,
                          'uk-UA'
                        );
                      }}
                      className={`relative flex min-h-[76px] flex-col items-center justify-center rounded-2xl border p-2 transition-colors ${
                        isSel
                          ? 'border-[#0057B7] bg-blue-50 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <span className={`absolute top-2 right-2 h-2.5 w-2.5 rounded-full ${typeDot}`} />
                      <span className="font-display text-xl font-bold text-slate-900">
                        {item.upper}
                        {item.lower}
                      </span>
                      <span className="mt-0.5 text-lg" aria-hidden="true">
                        {item.emoji}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-blue-200 bg-white p-6 lg:col-span-4 space-y-4 self-start">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 font-display text-4xl font-bold text-[#0057B7]">
                    {selectedLetter.upper}
                    {selectedLetter.lower}
                  </div>
                  <div className="text-5xl" aria-hidden="true">
                    {selectedLetter.emoji}
                  </div>
                </div>
                <div>
                  <span
                    className={`inline-block rounded-lg px-2.5 py-1 text-xs font-bold ${
                      selectedLetter.soundType === 'vowel'
                        ? 'bg-rose-50 text-rose-700'
                        : selectedLetter.soundType === 'consonant'
                          ? 'bg-blue-50 text-[#0057B7]'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {selectedLetter.soundType === 'vowel'
                      ? 'Голосний звук'
                      : selectedLetter.soundType === 'consonant'
                        ? 'Приголосний звук'
                        : 'М’який знак (не позначає окремого звука)'}
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                    {selectedLetter.exampleWord}
                  </h2>
                  <p className="mt-1 font-mono text-sm font-semibold text-[#0057B7]">
                    Склади: {selectedLetter.syllables}
                  </p>
                </div>

                {selectedLetter.extraWords && selectedLetter.extraWords.length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-100 pt-3">
                    <div className="text-[11px] font-bold text-slate-500">
                      Ще слова на літеру {selectedLetter.upper}:
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {selectedLetter.extraWords.map((ew) => (
                        <button
                          key={ew.word}
                          type="button"
                          onClick={() => speakText(`${ew.word}. ${ew.syllables}`, 'uk-UA')}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-blue-300"
                        >
                          <span className="font-bold text-slate-900">
                            {ew.emoji} {ew.word}{' '}
                            <span className="font-mono font-normal text-slate-500">({ew.syllables})</span>
                          </span>
                          <Volume2 className="h-3.5 w-3.5 text-[#0057B7]" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedLetter.funFact && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-950">
                    Цікавинка: {selectedLetter.funFact}
                  </div>
                )}

                {selectedLetter.tongueTwister && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#0057B7]">Скоромовка</span>
                      <button
                        type="button"
                        onClick={() => speakText(selectedLetter.tongueTwister ?? '', 'uk-UA')}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0057B7] hover:underline"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Послухати
                      </button>
                    </div>
                    <p className="text-xs italic text-slate-700">{selectedLetter.tongueTwister}</p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `Літера ${selectedLetter.upper}. Слово: ${selectedLetter.exampleWord}.`,
                      'uk-UA'
                    )
                  }
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0057B7] px-4 text-xs font-bold text-white hover:bg-blue-800"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Озвучити літеру і слово
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 lg:col-span-8">
                {ENGLISH_ALPHABET.map((item) => {
                  const isSel = selectedEnLetter.upper === item.upper;
                  return (
                    <button
                      key={item.upper}
                      type="button"
                      onClick={() => {
                        setSelectedEnLetter(item);
                        playSoftTap(chimesEnabled);
                        speakText(`${item.upper}. ${item.word}`, 'en-US');
                      }}
                      className={`flex min-h-[76px] flex-col items-center justify-center rounded-2xl border p-2 transition-colors ${
                        isSel
                          ? 'border-indigo-600 bg-indigo-50 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <span className="font-display text-xl font-bold text-indigo-900">
                        {item.upper}
                        {item.lower}
                      </span>
                      <span className="mt-0.5 text-lg" aria-hidden="true">
                        {item.emoji}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-indigo-200 bg-white p-6 lg:col-span-4 space-y-4 self-start">
                <div className="flex items-center justify-between">
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-indigo-50 font-display text-4xl font-bold text-indigo-700">
                    {selectedEnLetter.upper}
                    {selectedEnLetter.lower}
                  </div>
                  <div className="text-5xl" aria-hidden="true">
                    {selectedEnLetter.emoji}
                  </div>
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    {selectedEnLetter.word}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-slate-600">
                    Переклад: {selectedEnLetter.ua}
                  </p>
                </div>

                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  <div className="text-[11px] font-bold text-slate-500">
                    Ще слова на літеру {selectedEnLetter.upper}:
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {selectedEnLetter.extraWords.map((ew) => (
                      <button
                        key={ew.word}
                        type="button"
                        onClick={() => speakText(ew.word, 'en-US')}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-indigo-300"
                      >
                        <span className="font-bold text-slate-900">
                          {ew.emoji} {ew.word}{' '}
                          <span className="font-normal text-slate-500">— {ew.ua}</span>
                        </span>
                        <Volume2 className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-950">
                  Цікавинка: {selectedEnLetter.funFact}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    speakText(`${selectedEnLetter.upper}. ${selectedEnLetter.word}`, 'en-US')
                  }
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Listen (EN)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODULE 3: «ЗБЕРИ РЕЧЕННЯ» */}
      {activeTab === 'build-sentence' && currentSentence && (
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="text-sm font-semibold text-slate-600 tabular-nums">
              Завдання {safeSentenceIndex + 1} з {subjectSentences.length} · Тема:{' '}
              {currentSentence.theme}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSentenceHint((s) => !s)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Підказка
              </button>
              <button
                type="button"
                onClick={() => resetSentencePuzzle(safeSentenceIndex)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Скинути
              </button>
            </div>
          </div>

          <div className="my-6 text-center">
            <div className="text-5xl" aria-hidden="true">
              {currentSentence.emoji}
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Натискай на слова по черзі, щоб скласти правильне речення з предмета:
            </p>
            {showSentenceHint && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950">
                Підказка Мудрика: {currentSentence.hint}
              </div>
            )}
          </div>

          <div
            className={`min-h-[76px] rounded-2xl border-2 p-4 flex flex-wrap items-center gap-2 ${
              sentenceStatus === 'correct'
                ? 'border-emerald-500 bg-emerald-50'
                : sentenceStatus === 'wrong'
                  ? 'border-rose-400 bg-rose-50'
                  : 'border-dashed border-slate-300 bg-slate-50'
            }`}
          >
            {builtTokens.length === 0 ? (
              <span className="text-sm text-slate-400">Тут з’явиться твоє речення...</span>
            ) : (
              builtTokens.map((tok) => (
                <button
                  key={tok.id}
                  type="button"
                  onClick={() => handleToggleWordToken(tok.id, tok.text)}
                  className="min-h-[42px] rounded-xl border border-[#0057B7] bg-white px-3.5 py-2 text-base font-bold text-[#0057B7]"
                >
                  {tok.text}
                </button>
              ))
            )}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {poolTokens.map((tok) => {
              const used = pickedIds.includes(tok.id);
              return (
                <button
                  key={tok.id}
                  type="button"
                  disabled={used || sentenceStatus === 'correct'}
                  onClick={() => handleToggleWordToken(tok.id, tok.text)}
                  className={`min-h-[46px] rounded-xl border px-4 py-2 text-base font-bold transition-colors ${
                    used
                      ? 'border-slate-200 bg-slate-100 text-slate-300'
                      : 'border-slate-300 bg-white text-slate-900 hover:border-[#0057B7] hover:bg-blue-50'
                  }`}
                >
                  {tok.text}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={builtTokens.length === 0}
              onClick={handleCheckSentence}
              className="min-h-[46px] rounded-xl bg-[#0057B7] px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              Перевірити речення
            </button>
            {builtTokens.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  speakText(
                    builtTokens.map((t) => t.text).join(' '),
                    currentSentence.lang ?? 'uk-UA'
                  )
                }
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                <Volume2 className="h-4 w-4 text-[#0057B7]" aria-hidden="true" />
                Прослухати
              </button>
            )}
          </div>

          {sentenceStatus === 'wrong' && (
            <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-center text-sm font-semibold text-amber-900">
              Трохи не так! Натисни на слово вгорі, щоб прибрати його, або скористайся підказкою.
            </div>
          )}

          {sentenceStatus === 'correct' && (
            <div className="mt-5 flex flex-col items-center gap-3 rounded-xl bg-emerald-50 p-4 text-center">
              <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-800">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                Чудово! Речення складено правильно (+2 зірочки)!
              </div>
              <button
                type="button"
                onClick={() => resetSentencePuzzle(safeSentenceIndex + 1)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-800"
              >
                Наступне завдання
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODULE 4: «РОЗУМНИЙ ПОМІЧНИК» */}
      {activeTab === 'smart-helper' && activeSmartTopic && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <label className="block text-xs font-bold text-slate-500">
              Обери тему підручника для інтерактивного мініуроку
            </label>
            <select
              value={activeSmartTopic.id}
              onChange={(e) => handleSelectSmartTopic(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900"
            >
              {availableTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.pages})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 rounded-2xl border border-blue-200 bg-white p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-4xl">
                    {activeSmartTopic.illustrationEmoji}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0057B7]">
                      {activeSmartTopic.bookTitle} · {activeSmartTopic.pages}
                    </div>
                    <h2 className="mt-0.5 font-display text-xl font-bold text-slate-900">
                      {activeSmartTopic.title}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `${activeSmartTopic.title}. ${activeSmartTopic.summary}. Головне правило: ${activeSmartTopic.keyRule}`,
                      'uk-UA'
                    )
                  }
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0057B7] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Озвучити урок
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500">Крок 1 · Пояснення теми</span>
                  <button
                    type="button"
                    onClick={() => speakText(activeSmartTopic.summary, 'uk-UA')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0057B7]"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Послухати
                  </button>
                </div>
                {activeSmartTopic.summary}
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-950">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-800">Крок 2 · Запам’ятай</span>
                  <button
                    type="button"
                    onClick={() => speakText(activeSmartTopic.keyRule, 'uk-UA')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-900"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Послухати
                  </button>
                </div>
                {activeSmartTopic.keyRule}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-700">Крок 3 · Вправа</span>
                  <button
                    type="button"
                    onClick={() => speakText(activeSmartTopic.practicePrompt, 'uk-UA')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0057B7]"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Послухати
                  </button>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {activeSmartTopic.practicePrompt}
                </p>
                <button
                  type="button"
                  onClick={() => setShowPracticeAnswer((v) => !v)}
                  className="mt-3 min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-[#0057B7] hover:bg-slate-100"
                >
                  {showPracticeAnswer ? 'Сховати відповідь' : 'Перевірити себе'}
                </button>
                {showPracticeAnswer && (
                  <div className="mt-2.5 rounded-lg bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
                    Відповідь: {activeSmartTopic.practiceAnswer}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-white p-6 lg:col-span-5">
              <div>
                <div className="text-xs font-bold text-emerald-700">
                  Крок 4 · Підсумкова гра «Знайди пару»
                </div>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                  {activeSmartTopic.miniGamePrompt}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Натисни картку зліва, а потім відповідну пару справа
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="space-y-2.5">
                    {activeSmartTopic.miniGamePairs.map((pair) => {
                      const isDone = matchedLefts.includes(pair.left);
                      const isSelected = selectedLeftPair === pair.left;
                      return (
                        <button
                          key={pair.left}
                          type="button"
                          disabled={isDone}
                          onClick={() => {
                            playSoftTap(chimesEnabled);
                            setSelectedLeftPair(pair.left);
                          }}
                          className={`min-h-[46px] w-full rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                            isDone
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : isSelected
                                ? 'border-[#0057B7] bg-[#0057B7] text-white'
                                : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-300'
                          }`}
                        >
                          {pair.left}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2.5">
                    {rightPairsShuffled.map((rightText) => {
                      const owner = activeSmartTopic.miniGamePairs.find(
                        (p) => p.right === rightText
                      );
                      const isDone = owner ? matchedLefts.includes(owner.left) : false;
                      return (
                        <button
                          key={rightText}
                          type="button"
                          disabled={isDone || !selectedLeftPair}
                          onClick={() => handleMatchRight(rightText)}
                          className={`min-h-[46px] w-full rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                            isDone
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : selectedLeftPair
                                ? 'border-amber-300 bg-amber-50 text-slate-900 hover:bg-amber-100'
                                : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {rightText}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {smartCompleted && (
                <div className="mt-6 space-y-3 rounded-xl bg-emerald-50 p-4 text-center">
                  <div className="text-sm font-bold text-emerald-900">
                    Мініурок і підсумкова гра пройдені! (+3 зірочки)
                  </div>
                  {nextTopic && (
                    <button
                      type="button"
                      onClick={() => handleSelectSmartTopic(nextTopic.id)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      Наступна тема: {nextTopic.title}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODULE 5: «ЧИСЛА 0–20 І СКЛАД ЧИСЛА» */}
      {activeTab === 'numbers-lab' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Інтерактивна числова стрічка 0–20 (натискай на число)
            </h2>
            <div className="grid grid-cols-7 gap-2 sm:grid-cols-11">
              {Array.from({ length: 21 }, (_, n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setSelectedNumber(n);
                    playSoftTap(chimesEnabled);
                    speakText(NUMBER_WORDS_UA[n], 'uk-UA');
                  }}
                  className={`min-h-[48px] rounded-xl border font-mono text-lg font-bold transition-colors ${
                    selectedNumber === n
                      ? 'border-[#0057B7] bg-[#0057B7] text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-blue-300'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-blue-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-[#0057B7]">Картка числа</div>
                  <h3 className="font-display text-3xl font-bold text-slate-900">
                    {selectedNumber} — {NUMBER_WORDS_UA[selectedNumber]}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(`Число ${NUMBER_WORDS_UA[selectedNumber]}`, 'uk-UA')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0057B7] px-4 text-xs font-bold text-white"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Послухати
                </button>
              </div>

              <div className="flex flex-wrap gap-2 rounded-xl border border-slate-100 bg-slate-50 p-4">
                {selectedNumber === 0 ? (
                  <span className="text-sm text-slate-500">Нуль означає відсутність предметів.</span>
                ) : (
                  Array.from({ length: selectedNumber }, (_, idx) => (
                    <span
                      key={idx}
                      className={`h-6 w-6 rounded-full ${
                        idx < 10 ? 'bg-[#0057B7]' : 'bg-amber-400'
                      }`}
                    />
                  ))
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-center text-sm font-semibold">
                <div className="rounded-xl bg-blue-50 p-3 text-slate-800">
                  Попереднє: {selectedNumber > 0 ? selectedNumber - 1 : '—'}
                </div>
                <div className="rounded-xl bg-amber-50 p-3 text-slate-800">
                  Наступне: {selectedNumber < 20 ? selectedNumber + 1 : '—'}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-white p-6 space-y-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Склад числа {selectedNumber <= 10 ? selectedNumber : `${selectedNumber} (10 + ${selectedNumber - 10})`}
              </h3>
              {selectedNumber <= 1 ? (
                <p className="text-sm text-slate-600">
                  Обери число від 2 до 10, щоб побачити всі способи його скласти з двох менших
                  чисел!
                </p>
              ) : selectedNumber > 10 ? (
                <div className="space-y-3">
                  <div className="rounded-xl bg-amber-50 p-4 font-mono text-lg font-bold text-amber-950">
                    {selectedNumber} = 1 десяток + {selectedNumber - 10} одиниць (10 +{' '}
                    {selectedNumber - 10})
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        `${NUMBER_WORDS_UA[selectedNumber]} — це один десяток і ${NUMBER_WORDS_UA[selectedNumber - 10]}`,
                        'uk-UA'
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 text-xs font-bold text-amber-900"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Озвучити розклад
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {numberPairs.map((pair) => (
                    <button
                      key={pair.a}
                      type="button"
                      onClick={() =>
                        speakText(
                          `${NUMBER_WORDS_UA[pair.a]} і ${NUMBER_WORDS_UA[pair.b]} буде ${NUMBER_WORDS_UA[selectedNumber]}`,
                          'uk-UA'
                        )
                      }
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-sm font-bold text-slate-900 hover:border-amber-400 hover:bg-amber-50"
                    >
                      <span>
                        {pair.a} + {pair.b} = {selectedNumber}
                      </span>
                      <Volume2 className="h-3.5 w-3.5 text-[#0057B7]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODULE 6: «СЛУХАЙ І ЗНАХОДЬ» */}
      {activeTab === 'audio-explorer' && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="text-xs font-bold text-[#0057B7]">
                Аудіо-тренажер · Тема: {currentAudioTarget.tag}
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Послухай Мудрика й обери картинку
              </h2>
            </div>
            <div className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 tabular-nums">
              Серія: {audioStreak}
            </div>
          </div>

          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-6 text-center space-y-3">
            <button
              type="button"
              onClick={() => speakText(currentAudioTarget.spoken, currentAudioTarget.lang)}
              className="inline-flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-[#0057B7] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-800"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              Натисни і послухай завдання
            </button>
            <p className="text-xs font-medium text-slate-600">
              Підказка: якщо потрібно, натисни кнопку ще раз — Мудрик повторить!
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {currentAudioOptions.map((opt) => {
              const isPicked = audioChoiceId === opt.id;
              const isRight = opt.id === currentAudioTarget.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={audioChoiceId !== null}
                  onClick={() => {
                    setAudioChoiceId(opt.id);
                    if (isRight) {
                      playSuccessChime(chimesEnabled);
                      setAudioStreak((s) => s + 1);
                      speakText(`Молодець! Це ${opt.label}`, 'uk-UA');
                    } else {
                      playGentleRetryChime(chimesEnabled);
                      setAudioStreak(0);
                    }
                  }}
                  className={`flex min-h-[112px] flex-col items-center justify-center rounded-2xl border p-4 text-center transition-colors ${
                    audioChoiceId === null
                      ? 'border-slate-200 bg-slate-50 hover:border-[#0057B7] hover:bg-blue-50'
                      : isRight
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : isPicked
                          ? 'border-rose-500 bg-rose-50 text-rose-900'
                          : 'border-slate-200 bg-white opacity-60'
                  }`}
                >
                  <div className="text-4xl" aria-hidden="true">
                    {opt.emoji}
                  </div>
                  <div className="mt-2 font-display text-base font-bold text-slate-900">
                    {opt.label}
                  </div>
                </button>
              );
            })}
          </div>

          {audioChoiceId !== null && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
              <div className="text-sm font-bold text-slate-800">
                {audioChoiceId === currentAudioTarget.id
                  ? `Супер! Ти правильно знайшов «${currentAudioTarget.label}»!`
                  : `Правильна відповідь: «${currentAudioTarget.label}».`}
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextIdx = (audioRoundIdx + 1) % AUDIO_EXPLORER_POOL.length;
                  setAudioRoundIdx(nextIdx);
                  setAudioChoiceId(null);
                  const nextItem = AUDIO_EXPLORER_POOL[nextIdx];
                  speakText(nextItem.spoken, nextItem.lang);
                }}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-[#0057B7] px-5 text-xs font-bold text-white"
              >
                Далі
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
