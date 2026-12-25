import type {
  BasketCatchPayload,
  GardenPlantPayload,
  MultiSorterPayload,
  SafePathPayload,
  SafePathTile,
  SnakePayload,
} from '../components/games/InteractiveArcadeGames';

// Helper to build a guaranteed valid 5x4 SafePath grid with a winding safe path from (0,3) -> (4,0)
function buildSafePathGrid(
  instruction: string,
  heroEmoji: string,
  goalEmoji: string,
  theme: 'road' | 'knowledge',
  safeLabels: string[],
  hazardLabels: Array<{ label: string; hint: string }>,
  variant: number
): SafePathPayload {
  const cols = 5;
  const rows = 4;
  // 4 distinct guaranteed-connected path layouts from (0,3) to (4,0)
  const paths: Array<Array<[number, number]>> = [
    [[0, 3], [1, 3], [1, 2], [2, 2], [3, 2], [3, 1], [4, 1], [4, 0]],
    [[0, 3], [0, 2], [1, 2], [1, 1], [2, 1], [2, 0], [3, 0], [4, 0]],
    [[0, 3], [1, 3], [2, 3], [2, 2], [2, 1], [3, 1], [4, 1], [4, 0]],
    [[0, 3], [0, 2], [0, 1], [1, 1], [2, 1], [3, 1], [3, 0], [4, 0]],
  ];
  const path = paths[variant % paths.length];
  const pathSet = new Set(path.map(([x, y]) => `${x},${y}`));
  const tiles: SafePathTile[] = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const key = `${x},${y}`;
      if (x === 0 && y === 3) {
        tiles.push({ x, y, type: 'start', label: 'Старт', hint: 'Рушай уперед!' });
      } else if (x === 4 && y === 0) {
        tiles.push({ x, y, type: 'goal', label: 'Фініш', hint: 'Молодець! Дійшли!' });
      } else if (pathSet.has(key)) {
        const idx = path.findIndex(([px, py]) => px === x && py === y);
        const lbl = safeLabels[(idx + variant) % safeLabels.length];
        tiles.push({
          x,
          y,
          type: 'safe',
          label: lbl,
          hint: `Правильний крок: ${lbl}!`,
        });
      } else {
        // Put mix of hazards and extra safe tiles (keep path non-trivial with hazards)
        const h = hazardLabels[(x * 3 + y + variant) % hazardLabels.length];
        tiles.push({
          x,
          y,
          type: 'hazard',
          label: h.label,
          hint: h.hint,
        });
      }
    }
  }

  return { instruction, heroEmoji, goalEmoji, theme, cols, rows, tiles };
}

// ============================================================================
// 1. МАТЕМАТИКА (Arcade Payloads)
// ============================================================================
export const MATH_SNAKE_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SnakePayload }> = [
  ...Array.from({ length: 10 }, (_, i) => {
    const start = i === 0 ? 1 : i === 1 ? 2 : i === 2 ? 5 : i === 3 ? 10 : i === 4 ? 11 : i === 5 ? 15 : i === 6 ? 1 : i === 7 ? 2 : i === 8 ? 10 : 3;
    const step = i === 1 || i === 7 ? 2 : i === 3 || i === 8 ? 10 : 1;
    const rev = i === 6 || i === 8;
    const seq = rev
      ? Array.from({ length: 5 }, (_, k) => String((i === 8 ? 50 : 6) - k * step))
      : Array.from({ length: 5 }, (_, k) => String(start + k * step));
    const title = rev
      ? `Змійка: зворотна лічба від ${seq[0]}`
      : step === 2
        ? `Змійка: лічба двійками (${seq.slice(0, 3).join(', ')}...)`
        : step === 10
          ? `Змійка: круглі десятки (10–50)`
          : `Змійка: числа від ${seq[0]} до ${seq[seq.length - 1]}`;
    return {
      title,
      desc: `Проведи змійку по числах у порядку: ${seq.join(' → ')}`,
      emoji: '🐍',
      payload: {
        mode: 'sequence' as const,
        instruction: `Збери числа по порядку: ${seq.join(' → ')}`,
        speakPrompt: `Збери числа по порядку від ${seq[0]} до ${seq[seq.length - 1]}`,
        sequenceTargets: seq.map((n) => ({ label: n, speak: n })),
        badPool: [
          { label: '🪨', hint: 'Обійди камінець!' },
          { label: '99', hint: '99 тут зайве!' },
          { label: '0', hint: 'Нуля немає у цьому ряді!' },
        ],
      },
    };
  }),
  ...Array.from({ length: 10 }, (_, i) => {
    const target = i + 4; // 4..13
    const goodExprs: Array<{ label: string; speak: string }> = [];
    for (let a = 1; a < target && goodExprs.length < 5; a++) {
      goodExprs.push({ label: `${a}+${target - a}`, speak: `${a} плюс ${target - a}` });
    }
    return {
      title: `Змійка сум: знайди «${target}»`,
      desc: `Збирай лише приклади, відповідь яких дорівнює ${target}`,
      emoji: '🎯',
      payload: {
        mode: 'category' as const,
        instruction: `Їж приклади, які дорівнюють ${target} (зібрати 5 разів)`,
        speakPrompt: `Шукай приклади, де відповідь дорівнює ${target}`,
        goalCount: 5,
        goodPool: goodExprs,
        badPool: [
          { label: `${target}+2`, hint: `Це ${target + 2}, а не ${target}!` },
          { label: `${target}-1`, hint: `Це ${target - 1}, а потрібно ${target}!` },
          { label: '1+0', hint: 'Це 1!' },
        ],
      },
    };
  }),
];

export const MATH_BASKET_CATCH_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: BasketCatchPayload }> = [
  ...Array.from({ length: 10 }, (_, i) => {
    const target = i + 3; // 3..12
    const goods = Array.from({ length: 4 }, (_, k) => {
      const a = Math.min(target - 1, k + 1);
      return { label: `${a}+${target - a}`, emoji: '🍎', speak: `${a} плюс ${target - a} дорівнює ${target}` };
    });
    return {
      title: `Лови суми = ${target} у кошик`,
      desc: `Лови лише приклади з відповіддю ${target}, оминай інші`,
      emoji: '🧺',
      payload: {
        instruction: `Лови в кошик приклади, що дорівнюють ${target}`,
        basketEmoji: '🧺',
        goalCount: 5,
        goodItems: goods,
        badItems: [
          { label: `${target}+1`, emoji: '🪨', hint: `Це ${target + 1}, а не ${target}!` },
          { label: `0+1`, emoji: '🌵', hint: 'Це дорівнює 1!' },
          { label: `${target + 3}−1`, emoji: '🪨', hint: `Це ${target + 2}!` },
        ],
      },
    };
  }),
  ...[
    {
      title: 'Кошик парних чисел',
      desc: 'Лови 2, 4, 6, 8, 10 — оминай непарні!',
      emoji: '🎈',
      good: [2, 4, 6, 8, 10, 12],
      bad: [1, 3, 5, 7, 9, 11],
      goodHint: 'парне',
      badHint: 'Це непарне число!',
    },
    {
      title: 'Кошик непарних чисел',
      desc: 'Лови 1, 3, 5, 7, 9 — оминай парні!',
      emoji: '⭐',
      good: [1, 3, 5, 7, 9, 11],
      bad: [2, 4, 6, 8, 10, 12],
      goodHint: 'непарне',
      badHint: 'Це парне число!',
    },
    {
      title: 'Числа більше 10',
      desc: 'Лови числа другого десятка (11–20)',
      emoji: '🔟',
      good: [11, 12, 14, 15, 18, 20],
      bad: [2, 5, 7, 9, 10, 3],
      goodHint: 'більше 10',
      badHint: 'Потрібні числа, більші за 10!',
    },
    {
      title: 'Числа менше 6',
      desc: 'Лови тільки маленькі числа (1–5)',
      emoji: '🍒',
      good: [1, 2, 3, 4, 5],
      bad: [7, 8, 10, 12, 15],
      goodHint: 'менше 6',
      badHint: 'Це число 6 або більше!',
    },
    {
      title: 'Круглі десятки',
      desc: 'Лови 10, 20, 30, 40, 50...',
      emoji: '💯',
      good: [10, 20, 30, 40, 50, 60],
      bad: [15, 23, 7, 19, 34],
      goodHint: 'круглий десяток',
      badHint: 'Це не круглий десяток!',
    },
  ].flatMap((t) =>
    [0, 1].map((round) => ({
      title: round === 0 ? t.title : `${t.title} · Тур 2`,
      desc: t.desc,
      emoji: t.emoji,
      payload: {
        instruction: t.desc,
        basketEmoji: '🧺',
        goalCount: 5 + round,
        goodItems: t.good.map((n) => ({ label: String(n), emoji: t.emoji, speak: String(n) })),
        badItems: t.bad.map((n) => ({ label: String(n), emoji: '🪨', hint: t.badHint })),
      },
    }))
  ),
];

export const MATH_GARDEN_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: GardenPlantPayload }> = Array.from(
  { length: 20 },
  (_, i) => {
    const a = (i % 5) + 4; // 4..8
    const b = a + 3; // 7..11
    if (i % 4 === 0) {
      return {
        title: `Грядка сум: ${a} або ${b}`,
        desc: `Посади кожен приклад у горщик із правильною відповіддю`,
        emoji: '🌻',
        payload: {
          instruction: `Посади приклади в горщики «= ${a}» або «= ${b}»`,
          pots: [
            { id: 'a', label: `Відповідь = ${a}`, emoji: '🪴' },
            { id: 'b', label: `Відповідь = ${b}`, emoji: '🌻' },
          ],
          seeds: [
            { id: 's1', label: `1 + ${a - 1}`, emoji: '🌱', potId: 'a', bloomEmoji: '🌷' },
            { id: 's2', label: `2 + ${a - 2}`, emoji: '🌱', potId: 'a', bloomEmoji: '🌼' },
            { id: 's3', label: `${a + 2} − 2`, emoji: '🌱', potId: 'a', bloomEmoji: '🌸' },
            { id: 's4', label: `3 + ${b - 3}`, emoji: '🌱', potId: 'b', bloomEmoji: '🌻' },
            { id: 's5', label: `2 + ${b - 2}`, emoji: '🌱', potId: 'b', bloomEmoji: '🌺' },
            { id: 's6', label: `${b + 1} − 1`, emoji: '🌱', potId: 'b', bloomEmoji: '🌹' },
          ],
        },
      };
    }
    if (i % 4 === 1) {
      return {
        title: `Грядка чисел: менше чи більше 10 (№${i + 1})`,
        desc: 'Розподіли числа й суми на дві грядки',
        emoji: '🌱',
        payload: {
          instruction: 'Посади у горщик «Менше 10» або «10 і більше»',
          pots: [
            { id: 'lt', label: 'Менше за 10', emoji: '🪴' },
            { id: 'ge', label: '10 або більше', emoji: '🌳' },
          ],
          seeds: [
            { id: 's1', label: '4 + 3', emoji: '🌰', potId: 'lt', bloomEmoji: '🌷' },
            { id: 's2', label: '9 − 4', emoji: '🌰', potId: 'lt', bloomEmoji: '🌼' },
            { id: 's3', label: '2 + 6', emoji: '🌰', potId: 'lt', bloomEmoji: '🌸' },
            { id: 's4', label: '6 + 5', emoji: '🌰', potId: 'ge', bloomEmoji: '🍎' },
            { id: 's5', label: '10 + 4', emoji: '🌰', potId: 'ge', bloomEmoji: '🍐' },
            { id: 's6', label: '7 + 3', emoji: '🌰', potId: 'ge', bloomEmoji: '🌻' },
          ],
        },
      };
    }
    if (i % 4 === 2) {
      return {
        title: `Грядка геометрії · Набір ${Math.floor(i / 4) + 1}`,
        desc: 'Посади фігури за кількістю кутів і сторін',
        emoji: '🔺',
        payload: {
          instruction: 'Розподіли фігури: «З кутами» чи «Без кутів»',
          pots: [
            { id: 'ang', label: 'Мають кути', emoji: '📐' },
            { id: 'round', label: 'Без кутів', emoji: '⭕' },
          ],
          seeds: [
            { id: 's1', label: 'Трикутник', emoji: '🔺', potId: 'ang', bloomEmoji: '🔺' },
            { id: 's2', label: 'Квадрат', emoji: '🟦', potId: 'ang', bloomEmoji: '🟦' },
            { id: 's3', label: 'Прямокутник', emoji: '▬', potId: 'ang', bloomEmoji: '🟩' },
            { id: 's4', label: 'Круг', emoji: '🟠', potId: 'round', bloomEmoji: '🟠' },
            { id: 's5', label: 'Овал', emoji: '🥚', potId: 'round', bloomEmoji: '🥚' },
            { id: 's6', label: 'Куля', emoji: '⚽', potId: 'round', bloomEmoji: '⚽' },
          ],
        },
      };
    }
    return {
      title: `Грядка парних і непарних чисел · №${Math.floor(i / 4) + 1}`,
      desc: 'Посади числа у парну та непарну грядки',
      emoji: '🌷',
      payload: {
        instruction: 'Посади парні й непарні числа в правильні горщики',
        pots: [
          { id: 'even', label: 'Парні (по парі)', emoji: '👯' },
          { id: 'odd', label: 'Непарні', emoji: '☝️' },
        ],
        seeds: [
          { id: 's1', label: '2', emoji: '🌱', potId: 'even', bloomEmoji: '🌸' },
          { id: 's2', label: '6', emoji: '🌱', potId: 'even', bloomEmoji: '🌻' },
          { id: 's3', label: '10', emoji: '🌱', potId: 'even', bloomEmoji: '🌷' },
          { id: 's4', label: '3', emoji: '🌱', potId: 'odd', bloomEmoji: '🌼' },
          { id: 's5', label: '7', emoji: '🌱', potId: 'odd', bloomEmoji: '🌺' },
          { id: 's6', label: '9', emoji: '🌱', potId: 'odd', bloomEmoji: '🌹' },
        ],
      },
    };
  }
);

export const MATH_PATH_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SafePathPayload }> = Array.from(
  { length: 15 },
  (_, i) => {
    const mode = i % 3;
    if (mode === 0) {
      const target = 6 + (i % 5);
      return {
        title: `Стежка прикладів = ${target}`,
        desc: `Проведи зайчика до моркви через приклади зі значенням ${target}`,
        emoji: '🐇',
        payload: buildSafePathGrid(
          `Крокуй ТІЛЬКИ по клітинках, де відповідь дорівнює ${target}`,
          '🐇',
          '🥕',
          'knowledge',
          [`1+${target - 1}`, `2+${target - 2}`, `3+${target - 3}`, `${target + 1}−1`, `${target}+0`],
          [
            { label: `${target}+2`, hint: `Це ${target + 2}, а потрібно ${target}!` },
            { label: `${target}−2`, hint: `Це ${target - 2}, не підходить!` },
            { label: '0+1', hint: 'Це 1!' },
          ],
          i
        ),
      };
    }
    if (mode === 1) {
      return {
        title: `Стежка парних чисел · №${Math.floor(i / 3) + 1}`,
        desc: 'Проведи Мудрика до школи тільки по парних числах',
        emoji: '🦉',
        payload: buildSafePathGrid(
          'Іди до школи, наступаючи ТІЛЬКИ на парні числа (2, 4, 6, 8...)',
          '🦉',
          '🏫',
          'knowledge',
          ['2', '4', '6', '8', '10', '12'],
          [
            { label: '3', hint: '3 — непарне число!' },
            { label: '7', hint: '7 — непарне число!' },
            { label: '5', hint: '5 — непарне!' },
            { label: '9', hint: '9 — непарне!' },
          ],
          i
        ),
      };
    }
    return {
      title: `Стежка: числа менше 10 · №${Math.floor(i / 3) + 1}`,
      desc: 'Проведи машинку додому по числах, менших за 10',
      emoji: '🚗',
      payload: buildSafePathGrid(
        'Їдь додому ТІЛЬКИ через числа, менші за 10 (< 10)',
        '🚗',
        '🏠',
        'knowledge',
        ['3', '5', '8', '4+2', '9−1', '7'],
        [
          { label: '12', hint: '12 більше за 10!' },
          { label: '15', hint: '15 більше за 10!' },
          { label: '10+1', hint: 'Це 11 — забагато!' },
        ],
        i
      ),
    };
  }
);

// ============================================================================
// 2. МОВА І ЧИТАННЯ (Arcade Payloads)
// ============================================================================
const UK_SNAKE_WORDS = [
  ['МАМА', '👩'], ['СОВА', '🦉'], ['ЛИПА', '🌳'], ['УРОК', '🔔'], ['ЗИМА', '❄️'],
  ['КИЇВ', '🏛️'], ['СОНЦЕ', '☀️'], ['ШКОЛА', '🏫'], ['КНИГА', '📖'], ['ВЕСНА', '🌷'],
  ['ПАРТА', '🪑'], ['ОСІНЬ', '🍂'], ['ЛЕЛЕКА', '🕊️'], ['КАЛИНА', '🫐'], ['ДРУЖБА', '🤝'],
];

export const LANG_SNAKE_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SnakePayload }> = [
  ...UK_SNAKE_WORDS.map(([word, emoji]) => ({
    title: `Змійка: збери слово «${word}»`,
    desc: `Проведи змійку по літерах слова ${word} у правильному порядку`,
    emoji,
    payload: {
      mode: 'sequence' as const,
      instruction: `Збери літери слова «${word}» по порядку`,
      speakPrompt: `Збери слово ${word}`,
      sequenceTargets: word.split('').map((ch) => ({ label: ch, speak: ch })),
      badPool: [
        { label: 'Х', hint: 'Зайва літера Х!' },
        { label: 'Щ', hint: 'Зайва літера Щ!' },
        { label: '🪨', hint: 'Камінчик — обійди!' },
      ],
    },
  })),
  ...[
    {
      title: 'Змійка: збери голосні букви',
      desc: 'Їж лише голосні звуки (А, О, У, Е, И, І)',
      emoji: '🎵',
      good: ['А', 'О', 'У', 'Е', 'И', 'І'],
      bad: ['М', 'К', 'Т', 'П'],
      badHint: 'Це приголосний звук! Шукай голосну.',
    },
    {
      title: 'Змійка: збери Я, Ю, Є, Ї',
      desc: 'Лови букви, які часто позначають 2 звуки',
      emoji: '✨',
      good: ['Я', 'Ю', 'Є', 'Ї'],
      bad: ['Б', 'В', 'Д', 'Р'],
      badHint: 'Шукай саме Я, Ю, Є або Ї!',
    },
    {
      title: 'Змійка: відкриті склади з М',
      desc: 'Збери склади МА, МО, МУ, МИ, МІ',
      emoji: '👩',
      good: ['МА', 'МО', 'МУ', 'МИ', 'МІ'],
      bad: ['КА', 'СО', 'ЛІ'],
      badHint: 'Шукай склад з літерою М!',
    },
    {
      title: 'Змійка: склади з С',
      desc: 'Збери склади СА, СО, СУ, СИ, СІ',
      emoji: '☀️',
      good: ['СА', 'СО', 'СУ', 'СИ', 'СІ'],
      bad: ['НА', 'РО', 'БУ'],
      badHint: 'Шукай склад, що починається з С!',
    },
    {
      title: 'Змійка: склади з Л',
      desc: 'Збери склади ЛА, ЛО, ЛУ, ЛИ, ЛІ',
      emoji: '🦊',
      good: ['ЛА', 'ЛО', 'ЛУ', 'ЛИ', 'ЛІ'],
      bad: ['ВА', 'ТО', 'КИ'],
      badHint: 'Шукай склад з буквою Л!',
    },
  ].map((it) => ({
    title: it.title,
    desc: it.desc,
    emoji: it.emoji,
    payload: {
      mode: 'category' as const,
      instruction: it.desc,
      goalCount: 5,
      goodPool: it.good.map((g) => ({ label: g, speak: g })),
      badPool: it.bad.map((b) => ({ label: b, hint: it.badHint })),
    },
  })),
];

export const LANG_BASKET_CATCH_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: BasketCatchPayload }> = [
  {
    title: 'Кошик голосних букв',
    desc: 'Лови в кошик А, О, У, Е, И, І, Я, Ю, Є, Ї',
    emoji: '🎵',
    payload: {
      instruction: 'Лови ТІЛЬКИ голосні букви',
      goalCount: 6,
      goodItems: ['А', 'О', 'У', 'Е', 'И', 'І', 'Я', 'Ю', 'Є', 'Ї'].map((l) => ({ label: l, emoji: '🎵', speak: l })),
      badItems: ['М', 'Н', 'К', 'С', 'Т', 'П', 'Р'].map((l) => ({ label: l, emoji: '🪨', hint: `Буква ${l} — приголосна!` })),
    },
  },
  {
    title: 'Кошик приголосних букв',
    desc: 'Лови в кошик приголосні (М, Л, С, К, Р, В...)',
    emoji: '📣',
    payload: {
      instruction: 'Лови ТІЛЬКИ приголосні букви',
      goalCount: 6,
      goodItems: ['М', 'Л', 'С', 'К', 'Р', 'В', 'Б', 'Д', 'Н'].map((l) => ({ label: l, emoji: '📣', speak: l })),
      badItems: ['А', 'О', 'У', 'Е', 'И', 'І'].map((l) => ({ label: l, emoji: '🎵', hint: `Буква ${l} — голосна!` })),
    },
  },
  ...Array.from({ length: 18 }, (_, i) => {
    const themes = [
      {
        title: 'Слова з 1 складу',
        desc: 'Лови короткі слова з 1 складом (Кіт, Дім, Ліс, Сніг)',
        good: [{ label: 'Кіт', emoji: '🐱' }, { label: 'Дім', emoji: '🏠' }, { label: 'Ліс', emoji: '🌲' }, { label: 'Сніг', emoji: '❄️' }, { label: 'Сон', emoji: '🌙' }],
        bad: [{ label: 'Сова', emoji: '🦉', hint: 'У слові Со-ва 2 склади!' }, { label: 'Школа', emoji: '🏫', hint: 'Шко-ла — 2 склади!' }],
      },
      {
        title: 'Слова з 2 складів',
        desc: 'Лови слова з 2 складами (Мама, Парта, Книга, Зима)',
        good: [{ label: 'Мама', emoji: '👩' }, { label: 'Парта', emoji: '🪑' }, { label: 'Книга', emoji: '📖' }, { label: 'Зима', emoji: '❄️' }, { label: 'Весна', emoji: '🌷' }],
        bad: [{ label: 'М’яч', emoji: '⚽', hint: 'М’яч — 1 склад!' }, { label: 'Веселка', emoji: '🌈', hint: 'Ве-сел-ка — 3 склади!' }],
      },
      {
        title: 'Слова з великої букви (Імена)',
        desc: 'Лови імена та назви міст, що пишуться з великої літери',
        good: [{ label: 'Тарас', emoji: '👦' }, { label: 'Київ', emoji: '🏛️' }, { label: 'Олена', emoji: '👧' }, { label: 'Дніпро', emoji: '🌊' }, { label: 'Марко', emoji: '🧒' }],
        bad: [{ label: 'ручка', emoji: '🖊️', hint: 'Звичайні слова пишуться з малої літери.' }, { label: 'стіл', emoji: '🪑', hint: 'Стіл — не власна назва.' }],
      },
      {
        title: 'Слова з м’яким знаком (Ь)',
        desc: 'Лови слова, в яких є буква Ь (Осінь, Сіль, Кінь...)',
        good: [{ label: 'Осінь', emoji: '🍂' }, { label: 'Сіль', emoji: '🧂' }, { label: 'Кінь', emoji: '🐴' }, { label: 'Олень', emoji: '🦌' }, { label: 'Тінь', emoji: '🌒' }],
        bad: [{ label: 'Сонце', emoji: '☀️', hint: 'Тут немає м’якого знака!' }, { label: 'Хмара', emoji: '☁️', hint: 'У слові Хмара немає Ь.' }],
      },
      {
        title: 'Слова з апострофом (’)',
        desc: 'Лови слова з апострофом (Сім’я, М’яч, П’ять, Хом’як)',
        good: [{ label: 'Сім’я', emoji: '👨‍👩‍👧' }, { label: 'М’яч', emoji: '⚽' }, { label: 'П’ять', emoji: '5️⃣' }, { label: 'Хом’як', emoji: '🐹' }, { label: 'Солов’ї', emoji: '🐦' }],
        bad: [{ label: 'Школа', emoji: '🏫', hint: 'Тут немає апострофа!' }, { label: 'Листя', emoji: '🍃', hint: 'У слові Листя пишемо без апострофа.' }],
      },
      {
        title: 'Ввічливі слова етикету',
        desc: 'Лови чарівні добрі слова (Дякую, Будь ласка, Вітаю)',
        good: [{ label: 'Дякую', emoji: '💐' }, { label: 'Будь ласка', emoji: '🤝' }, { label: 'Вітаю', emoji: '👋' }, { label: 'Вибач', emoji: '💛' }, { label: 'Доброго дня', emoji: '☀️' }],
        bad: [{ label: 'Сварка', emoji: '⚡', hint: 'Це не ввічливе слово!' }, { label: 'Крик', emoji: '📢', hint: 'Краще говорити лагідно!' }],
      },
    ];
    const t = themes[i % themes.length];
    return {
      title: i >= 6 ? `${t.title} · Тур ${Math.floor(i / 6) + 1}` : t.title,
      desc: t.desc,
      emoji: t.good[0].emoji,
      payload: {
        instruction: t.desc,
        goalCount: 5,
        goodItems: t.good.map((g) => ({ ...g, speak: g.label })),
        badItems: t.bad,
      },
    };
  }),
];

export const LANG_MULTI_SORTER_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: MultiSorterPayload }> = Array.from(
  { length: 20 },
  (_, i) => {
    const sets: MultiSorterPayload[] = [
      {
        title: 'Звуки української мови',
        instruction: 'Розклади літери у 3 кошики: Голосний, Приголосний або Знак Ь',
        buckets: [
          { id: 'v', label: 'Голосні', emoji: '🎵', accent: 'amber' },
          { id: 'c', label: 'Приголосні', emoji: '📣', accent: 'blue' },
          { id: 's', label: 'Без звука (Ь)', emoji: '🪶', accent: 'emerald' },
        ],
        items: [
          { id: '1', label: 'А', emoji: '🍑', bucketId: 'v', hint: 'А — голосний звук!' },
          { id: '2', label: 'М', emoji: '👩', bucketId: 'c', hint: 'М — приголосний звук!' },
          { id: '3', label: 'Ь', emoji: '🍂', bucketId: 's', hint: 'Ь позначає м’якість і не має окремого звука!' },
          { id: '4', label: 'О', emoji: '✏️', bucketId: 'v', hint: 'О — голосний!' },
          { id: '5', label: 'С', emoji: '☀️', bucketId: 'c', hint: 'С — приголосний!' },
          { id: '6', label: 'Ї', emoji: '🦔', bucketId: 'v', hint: 'Ї дає [й]+[і], де [і] — голосний!' },
        ],
      },
      {
        title: 'Скільки складів у слові?',
        instruction: 'Розклади слова по кошиках: 1, 2 або 3 склади',
        buckets: [
          { id: 's1', label: '1 склад', emoji: '1️⃣', accent: 'blue' },
          { id: 's2', label: '2 склади', emoji: '2️⃣', accent: 'amber' },
          { id: 's3', label: '3 склади', emoji: '3️⃣', accent: 'emerald' },
        ],
        items: [
          { id: '1', label: 'Кіт', emoji: '🐱', bucketId: 's1', hint: 'Кіт — 1 голосний І, отже 1 склад.' },
          { id: '2', label: 'Сова', emoji: '🦉', bucketId: 's2', hint: 'Со-ва — 2 склади.' },
          { id: '3', label: 'Малина', emoji: '🍓', bucketId: 's3', hint: 'Ма-ли-на — 3 склади!' },
          { id: '4', label: 'Дім', emoji: '🏠', bucketId: 's1', hint: 'Дім — 1 склад.' },
          { id: '5', label: 'Школа', emoji: '🏫', bucketId: 's2', hint: 'Шко-ла — 2 склади.' },
          { id: '6', label: 'Калина', emoji: '🫐', bucketId: 's3', hint: 'Ка-ли-на — 3 склади!' },
        ],
      },
      {
        title: 'Хто це? чи Що це?',
        instruction: 'Живі істоти відповідають на питання ХТО?, а речі — ЩО?',
        buckets: [
          { id: 'who', label: 'Хто? (Живі)', emoji: '🦊', accent: 'emerald' },
          { id: 'what', label: 'Що? (Предмети)', emoji: '📖', accent: 'blue' },
        ],
        items: [
          { id: '1', label: 'Білка', emoji: '🐿️', bucketId: 'who', hint: 'Білка жива — питання Хто?' },
          { id: '2', label: 'Зошит', emoji: '📓', bucketId: 'what', hint: 'Зошит — предмет, питання Що?' },
          { id: '3', label: 'Бджола', emoji: '🐝', bucketId: 'who', hint: 'Бджола жива істота — Хто?' },
          { id: '4', label: 'Парта', emoji: '🪑', bucketId: 'what', hint: 'Парта — Що?' },
          { id: '5', label: 'Учень', emoji: '🎒', bucketId: 'who', hint: 'Учень — Хто?' },
          { id: '6', label: 'Сонце', emoji: '☀️', bucketId: 'what', hint: 'Сонце — нежива природа, Що?' },
        ],
      },
      {
        title: 'Велика чи мала буква?',
        instruction: 'Розклади власні назви та звичайні слова',
        buckets: [
          { id: 'cap', label: 'З великої літери', emoji: '🏛️', accent: 'blue' },
          { id: 'low', label: 'З малої літери', emoji: '✏️', accent: 'amber' },
        ],
        items: [
          { id: '1', label: 'Київ', emoji: '🇺🇦', bucketId: 'cap', hint: 'Назви міст пишемо з великої літери.' },
          { id: '2', label: 'Дніпро', emoji: '🌊', bucketId: 'cap', hint: 'Назва річки — з великої літери.' },
          { id: '3', label: 'олівець', emoji: '✏️', bucketId: 'low', hint: 'Шкільний предмет — з малої.' },
          { id: '4', label: 'Тарас', emoji: '👦', bucketId: 'cap', hint: 'Ім’я людини — з великої літери!' },
          { id: '5', label: 'дерево', emoji: '🌳', bucketId: 'low', hint: 'Дерево — з малої літери.' },
          { id: '6', label: 'Рекс', emoji: '🐶', bucketId: 'cap', hint: 'Кличка песика — з великої!' },
        ],
      },
      {
        title: 'Предмети, ознаки і дії',
        instruction: 'Що? Який? Що робить? — розклади слова за питаннями',
        buckets: [
          { id: 'n', label: 'Предмет (Що?)', emoji: '🍎', accent: 'blue' },
          { id: 'a', label: 'Ознака (Який?)', emoji: '🎨', accent: 'amber' },
          { id: 'v', label: 'Дія (Що робить?)', emoji: '🏃', accent: 'emerald' },
        ],
        items: [
          { id: '1', label: 'Яблуко', emoji: '🍎', bucketId: 'n', hint: 'Яблуко (Що?) — предмет.' },
          { id: '2', label: 'Солодке', emoji: '🍯', bucketId: 'a', hint: 'Яке? Солодке — ознака.' },
          { id: '3', label: 'Світить', emoji: '☀️', bucketId: 'v', hint: 'Що робить? Світить — дія.' },
          { id: '4', label: 'Книга', emoji: '📖', bucketId: 'n', hint: 'Книга (Що?) — предмет.' },
          { id: '5', label: 'Веселий', emoji: '😊', bucketId: 'a', hint: 'Який? Веселий — ознака.' },
          { id: '6', label: 'Читає', emoji: '👀', bucketId: 'v', hint: 'Що робить? Читає — дія.' },
        ],
      },
    ];
    const base = sets[i % sets.length];
    return {
      title: i >= 5 ? `${base.title} · Рівень ${Math.floor(i / 5) + 1}` : base.title,
      desc: base.instruction,
      emoji: base.buckets[0].emoji,
      payload: base,
    };
  }
);

export const LANG_GARDEN_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: GardenPlantPayload }> = Array.from(
  { length: 15 },
  (_, i) => {
    const mode = i % 3;
    if (mode === 0) {
      return {
        title: `Садок букв: Голосні й Приголосні №${Math.floor(i / 3) + 1}`,
        desc: 'Посади кожну літеру в її будиночок-горщик',
        emoji: '🌸',
        payload: {
          instruction: 'Посади голосні літери до ноти 🎵, а приголосні — до гучномовця 📣',
          pots: [
            { id: 'v', label: 'Голосні літери', emoji: '🎵' },
            { id: 'c', label: 'Приголосні літери', emoji: '📣' },
          ],
          seeds: [
            { id: '1', label: 'А', emoji: '🍑', potId: 'v', bloomEmoji: '🌺' },
            { id: '2', label: 'У', emoji: '🔔', potId: 'v', bloomEmoji: '🌻' },
            { id: '3', label: 'І', emoji: '📏', potId: 'v', bloomEmoji: '🌷' },
            { id: '4', label: 'Б', emoji: '🐝', potId: 'c', bloomEmoji: '🌿' },
            { id: '5', label: 'К', emoji: '📖', potId: 'c', bloomEmoji: '🍀' },
            { id: '6', label: 'Т', emoji: '🌹', potId: 'c', bloomEmoji: '🌱' },
          ],
        },
      };
    }
    if (mode === 1) {
      return {
        title: `Грядка розділових знаків №${Math.floor(i / 3) + 1}`,
        desc: 'Посади речення в горщик із потрібним знаком (., ? або !)',
        emoji: '❓',
        payload: {
          instruction: 'Який знак стоїть у кінці речення?',
          pots: [
            { id: 'dot', label: 'Розповідь (.)', emoji: '📘' },
            { id: 'ask', label: 'Запитання (?)', emoji: '❓' },
            { id: 'wow', label: 'Радість (!)', emoji: '❗' },
          ],
          seeds: [
            { id: '1', label: 'Світить сонце', emoji: '☀️', potId: 'dot', bloomEmoji: '📘' },
            { id: '2', label: 'Котра година', emoji: '🕒', potId: 'ask', bloomEmoji: '❓' },
            { id: '3', label: 'Ура, весна', emoji: '🌷', potId: 'wow', bloomEmoji: '❗' },
            { id: '4', label: 'Іде урок', emoji: '🔔', potId: 'dot', bloomEmoji: '📘' },
            { id: '5', label: 'Де моя книга', emoji: '📖', potId: 'ask', bloomEmoji: '❓' },
            { id: '6', label: 'Вітаємо всіх', emoji: '🎉', potId: 'wow', bloomEmoji: '❗' },
          ],
        },
      };
    }
    return {
      title: `Грядка синонімів і антонімів №${Math.floor(i / 3) + 1}`,
      desc: 'Розсади пари слів: друзі (схожі) чи навпаки (протилежні)',
      emoji: '🌺',
      payload: {
        instruction: 'Це слова-друзі (синоніми) чи слова-навпаки (антоніми)?',
        pots: [
          { id: 'syn', label: 'Слова-друзі', emoji: '🤝' },
          { id: 'ant', label: 'Слова-навпаки', emoji: '↔️' },
        ],
        seeds: [
          { id: '1', label: 'Сміливий — хоробрий', emoji: '🦁', potId: 'syn', bloomEmoji: '🤝' },
          { id: '2', label: 'Дім — оселя', emoji: '🏠', potId: 'syn', bloomEmoji: '🤝' },
          { id: '3', label: 'Гарний — чудовий', emoji: '✨', potId: 'syn', bloomEmoji: '🤝' },
          { id: '4', label: 'День — ніч', emoji: '🌙', potId: 'ant', bloomEmoji: '↔️' },
          { id: '5', label: 'Тепло — холодно', emoji: '❄️', potId: 'ant', bloomEmoji: '↔️' },
          { id: '6', label: 'Великий — малий', emoji: '🐘', potId: 'ant', bloomEmoji: '↔️' },
        ],
      },
    };
  }
);

export const LANG_PATH_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SafePathPayload }> = Array.from(
  { length: 10 },
  (_, i) =>
    ({
      title: `Стежка Букваря №${i + 1}`,
      desc: i % 2 === 0 ? 'Проведи Сову Мудрика тільки через голосні букви' : 'Проведи учня по словах без помилок',
      emoji: '🦉',
      payload:
        i % 2 === 0
          ? buildSafePathGrid(
              'Крокуй ТІЛЬКИ по ГОЛОСНИХ буквах (А, О, У, Е, И, І, Я, Ю, Є, Ї)',
              '🦉',
              '📖',
              'knowledge',
              ['А', 'О', 'У', 'І', 'Я', 'Є', 'Ї'],
              [
                { label: 'М', hint: 'М — приголосна! Шукай голосну.' },
                { label: 'К', hint: 'К — приголосна буква!' },
                { label: 'С', hint: 'С — приголосна!' },
                { label: 'Т', hint: 'Т — приголосна!' },
              ],
              i
            )
          : buildSafePathGrid(
              'Іди до школи ТІЛЬКИ по правильно написаних словах!',
              '🎒',
              '🏫',
              'knowledge',
              ['Сім’я', 'Київ', 'Їжак', 'Щука', 'Бджола', 'Осінь'],
              [
                { label: 'кіїв', hint: 'Назва міста пишеться з великої букви: Київ!' },
                { label: 'сімя', hint: 'Треба писати з апострофом: сім’я!' },
                { label: 'іжак', hint: 'Пишеться буква Ї: їжак!' },
              ],
              i
            ),
    })
);

// ============================================================================
// 3. АНГЛІЙСЬКА ABC (Arcade Payloads)
// ============================================================================
const EN_SNAKE_WORDS = [
  ['CAT', '🐱'], ['DOG', '🐶'], ['SUN', '☀️'], ['PEN', '🖊️'], ['RED', '❤️'],
  ['TEN', '🔟'], ['PIG', '🐷'], ['BOX', '📦'], ['BUS', '🚌'], ['CUP', '🥤'],
  ['HAT', '👒'], ['OWL', '🦉'], ['FOX', '🦊'], ['BAG', '🎒'], ['BEE', '🐝'],
  ['CAR', '🚗'], ['TOY', '🧸'], ['EGG', '🥚'], ['MAP', '🗺️'], ['ANT', '🐜'],
];

export const EN_SNAKE_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SnakePayload }> =
  EN_SNAKE_WORDS.map(([word, emoji]) => ({
    title: `English Snake: Spell «${word}»`,
    desc: `Збери змійкою англійські літери слова ${word}`,
    emoji,
    payload: {
      mode: 'sequence',
      lang: 'en-US',
      instruction: `Spell the word: ${word.split('').join(' → ')}`,
      speakPrompt: word,
      sequenceTargets: word.split('').map((ch) => ({ label: ch, speak: ch })),
      badPool: [
        { label: 'Z', hint: 'Wrong letter Z!' },
        { label: 'Q', hint: 'Wrong letter Q!' },
        { label: '🪨', hint: 'Obstacle!' },
      ],
    },
  }));

export const EN_BASKET_CATCH_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: BasketCatchPayload }> = Array.from(
  { length: 20 },
  (_, i) => {
    const sets = [
      {
        title: 'Catch English Colors',
        desc: 'Лови в кошик назви кольорів (Red, Blue, Green, Yellow)',
        good: [{ label: 'Red', emoji: '❤️' }, { label: 'Blue', emoji: '💙' }, { label: 'Green', emoji: '💚' }, { label: 'Yellow', emoji: '💛' }, { label: 'Pink', emoji: '🩷' }],
        bad: [{ label: 'Cat', emoji: '🐱', hint: 'Cat — це тварина!' }, { label: 'Book', emoji: '📖', hint: 'Book — книга!' }],
      },
      {
        title: 'Catch Animals (Тварини)',
        desc: 'Лови англійські назви тварин (Cat, Dog, Fox, Bird, Fish)',
        good: [{ label: 'Cat', emoji: '🐱' }, { label: 'Dog', emoji: '🐶' }, { label: 'Fox', emoji: '🦊' }, { label: 'Bird', emoji: '🐦' }, { label: 'Duck', emoji: '🦆' }],
        bad: [{ label: 'Pen', emoji: '🖊️', hint: 'Pen — ручка!' }, { label: 'Blue', emoji: '💙', hint: 'Blue — колір!' }],
      },
      {
        title: 'Catch Numbers (Числа 1–10)',
        desc: 'Лови числа англійською (One, Two, Five, Seven, Ten)',
        good: [{ label: 'One', emoji: '1️⃣' }, { label: 'Two', emoji: '2️⃣' }, { label: 'Five', emoji: '5️⃣' }, { label: 'Seven', emoji: '7️⃣' }, { label: 'Ten', emoji: '🔟' }],
        bad: [{ label: 'Apple', emoji: '🍎', hint: 'Apple — яблуко!' }, { label: 'Sun', emoji: '☀️', hint: 'Sun — сонце!' }],
      },
      {
        title: 'Catch School Things (Школа)',
        desc: 'Лови шкільні речі (Book, Pen, Bag, Ruler, Desk)',
        good: [{ label: 'Book', emoji: '📖' }, { label: 'Pen', emoji: '🖊️' }, { label: 'Bag', emoji: '🎒' }, { label: 'Ruler', emoji: '📏' }, { label: 'Desk', emoji: '🪑' }],
        bad: [{ label: 'Milk', emoji: '🥛', hint: 'Milk — молоко!' }, { label: 'Frog', emoji: '🐸', hint: 'Frog — жабка!' }],
      },
      {
        title: 'Catch Yummy Food (Їжа)',
        desc: 'Лови їжу та фрукти (Apple, Banana, Cake, Milk, Juice)',
        good: [{ label: 'Apple', emoji: '🍎' }, { label: 'Banana', emoji: '🍌' }, { label: 'Cake', emoji: '🎂' }, { label: 'Milk', emoji: '🥛' }, { label: 'Juice', emoji: '🧃' }],
        bad: [{ label: 'Hat', emoji: '👒', hint: 'Hat — шапка!' }, { label: 'Bus', emoji: '🚌', hint: 'Bus — автобус!' }],
      },
    ];
    const s = sets[i % sets.length];
    return {
      title: i >= 5 ? `${s.title} · Part ${Math.floor(i / 5) + 1}` : s.title,
      desc: s.desc,
      emoji: s.good[0].emoji,
      payload: {
        instruction: s.desc,
        lang: 'en-US',
        goalCount: 5,
        goodItems: s.good.map((g) => ({ ...g, speak: g.label })),
        badItems: s.bad,
      },
    };
  }
);

export const EN_GARDEN_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: GardenPlantPayload }> = Array.from(
  { length: 20 },
  (_, i) => {
    const themes: GardenPlantPayload[] = [
      {
        instruction: 'Plant Animals (Тварини) vs Colors (Кольори)',
        lang: 'en-US',
        pots: [
          { id: 'an', label: 'Animals', emoji: '🐾' },
          { id: 'co', label: 'Colors', emoji: '🎨' },
        ],
        seeds: [
          { id: '1', label: 'Cat', emoji: '🐱', potId: 'an', bloomEmoji: '🐱' },
          { id: '2', label: 'Bear', emoji: '🐻', potId: 'an', bloomEmoji: '🐻' },
          { id: '3', label: 'Owl', emoji: '🦉', potId: 'an', bloomEmoji: '🦉' },
          { id: '4', label: 'Red', emoji: '❤️', potId: 'co', bloomEmoji: '🌹' },
          { id: '5', label: 'Green', emoji: '💚', potId: 'co', bloomEmoji: '🍀' },
          { id: '6', label: 'Yellow', emoji: '💛', potId: 'co', bloomEmoji: '🌻' },
        ],
      },
      {
        instruction: 'Plant Food (Їжа) vs School (Школа)',
        lang: 'en-US',
        pots: [
          { id: 'fd', label: 'Food', emoji: '🍎' },
          { id: 'sc', label: 'School', emoji: '🎒' },
        ],
        seeds: [
          { id: '1', label: 'Banana', emoji: '🍌', potId: 'fd', bloomEmoji: '🍌' },
          { id: '2', label: 'Milk', emoji: '🥛', potId: 'fd', bloomEmoji: '🥛' },
          { id: '3', label: 'Cake', emoji: '🎂', potId: 'fd', bloomEmoji: '🎂' },
          { id: '4', label: 'Book', emoji: '📖', potId: 'sc', bloomEmoji: '📖' },
          { id: '5', label: 'Pencil', emoji: '✏️', potId: 'sc', bloomEmoji: '✏️' },
          { id: '6', label: 'Bag', emoji: '🎒', potId: 'sc', bloomEmoji: '🎒' },
        ],
      },
      {
        instruction: 'Plant Family (Сім’я) vs Toys (Іграшки)',
        lang: 'en-US',
        pots: [
          { id: 'fm', label: 'Family', emoji: '👨‍👩‍👧' },
          { id: 'ty', label: 'Toys', emoji: '🧸' },
        ],
        seeds: [
          { id: '1', label: 'Mum', emoji: '👩', potId: 'fm', bloomEmoji: '💐' },
          { id: '2', label: 'Dad', emoji: '👨', potId: 'fm', bloomEmoji: '👨' },
          { id: '3', label: 'Sister', emoji: '👧', potId: 'fm', bloomEmoji: '👧' },
          { id: '4', label: 'Ball', emoji: '⚽', potId: 'ty', bloomEmoji: '⚽' },
          { id: '5', label: 'Kite', emoji: '🪁', potId: 'ty', bloomEmoji: '🪁' },
          { id: '6', label: 'Doll', emoji: '🪆', potId: 'ty', bloomEmoji: '🪆' },
        ],
      },
      {
        instruction: 'Plant Actions (Дії) vs Weather (Погода)',
        lang: 'en-US',
        pots: [
          { id: 'ac', label: 'I can... (Дії)', emoji: '🏃' },
          { id: 'wt', label: 'Weather (Погода)', emoji: '☀️' },
        ],
        seeds: [
          { id: '1', label: 'Jump', emoji: '🦘', potId: 'ac', bloomEmoji: '🦘' },
          { id: '2', label: 'Swim', emoji: '🏊', potId: 'ac', bloomEmoji: '🏊' },
          { id: '3', label: 'Sing', emoji: '🎤', potId: 'ac', bloomEmoji: '🎤' },
          { id: '4', label: 'Sunny', emoji: '☀️', potId: 'wt', bloomEmoji: '☀️' },
          { id: '5', label: 'Rainy', emoji: '🌧️', potId: 'wt', bloomEmoji: '🌧️' },
          { id: '6', label: 'Snowy', emoji: '❄️', potId: 'wt', bloomEmoji: '❄️' },
        ],
      },
    ];
    const base = themes[i % themes.length];
    return {
      title: `English Garden · Level ${i + 1}`,
      desc: base.instruction,
      emoji: base.pots[0].emoji,
      payload: base,
    };
  }
);

export const EN_MULTI_SORTER_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: MultiSorterPayload }> = Array.from(
  { length: 20 },
  (_, i) => {
    const themes: MultiSorterPayload[] = [
      {
        title: 'Sort English Words (3 Baskets)',
        instruction: 'Розклади англійські слова: Numbers, Colors, Animals',
        lang: 'en-US',
        buckets: [
          { id: 'num', label: 'Numbers', emoji: '🔢', accent: 'blue' },
          { id: 'col', label: 'Colors', emoji: '🎨', accent: 'amber' },
          { id: 'ani', label: 'Animals', emoji: '🐾', accent: 'emerald' },
        ],
        items: [
          { id: '1', label: 'Three', emoji: '3️⃣', bucketId: 'num', hint: 'Three = 3 (число).' },
          { id: '2', label: 'Orange', emoji: '🧡', bucketId: 'col', hint: 'Orange — помаранчевий колір.' },
          { id: '3', label: 'Fox', emoji: '🦊', bucketId: 'ani', hint: 'Fox — лисиця.' },
          { id: '4', label: 'Eight', emoji: '8️⃣', bucketId: 'num', hint: 'Eight = 8.' },
          { id: '5', label: 'Purple', emoji: '💜', bucketId: 'col', hint: 'Purple — фіолетовий.' },
          { id: '6', label: 'Frog', emoji: '🐸', bucketId: 'ani', hint: 'Frog — жабка.' },
        ],
      },
      {
        title: 'Sort: Body vs Clothes',
        instruction: 'Частини тіла (Body) чи Одяг (Clothes)?',
        lang: 'en-US',
        buckets: [
          { id: 'bd', label: 'My Body', emoji: '👀', accent: 'blue' },
          { id: 'cl', label: 'Clothes', emoji: '👕', accent: 'amber' },
        ],
        items: [
          { id: '1', label: 'Nose', emoji: '👃', bucketId: 'bd', hint: 'Nose — ніс.' },
          { id: '2', label: 'Hat', emoji: '👒', bucketId: 'cl', hint: 'Hat — капелюшок / шапка.' },
          { id: '3', label: 'Hands', emoji: '🙌', bucketId: 'bd', hint: 'Hands — руки.' },
          { id: '4', label: 'Shoes', emoji: '👟', bucketId: 'cl', hint: 'Shoes — взуття.' },
          { id: '5', label: 'Eyes', emoji: '👀', bucketId: 'bd', hint: 'Eyes — очі.' },
          { id: '6', label: 'Coat', emoji: '🧥', bucketId: 'cl', hint: 'Coat — пальто.' },
        ],
      },
    ];
    const base = themes[i % themes.length];
    return {
      title: `${base.title} #${i + 1}`,
      desc: base.instruction,
      emoji: base.buckets[0].emoji,
      payload: base,
    };
  }
);

export const EN_PATH_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SafePathPayload }> = Array.from(
  { length: 10 },
  (_, i) => ({
    title: `English Path to School #${i + 1}`,
    desc: i % 2 === 0 ? 'Проведи песика по англійських числах і кольорах' : 'Іди тільки по назвах тварин (Animals)',
    emoji: '🐶',
    payload:
      i % 2 === 0
        ? buildSafePathGrid(
            'Step ONLY on English Colors (Red, Blue, Green, Yellow...)',
            '🐶',
            '🏫',
            'knowledge',
            ['Red', 'Blue', 'Green', 'Yellow', 'Pink', 'White'],
            [
              { label: 'Table', hint: 'Table is a thing, not a color!' },
              { label: 'Jump', hint: 'Jump is an action!' },
              { label: 'Book', hint: 'Book is not a color!' },
            ],
            i
          )
        : buildSafePathGrid(
            'Step ONLY on English Animals (Cat, Dog, Fox, Owl...)',
            '🦊',
            '🌳',
            'knowledge',
            ['Cat', 'Dog', 'Owl', 'Duck', 'Lion', 'Bear'],
            [
              { label: 'Red', hint: 'Red is a color!' },
              { label: 'Seven', hint: 'Seven is a number!' },
              { label: 'Pen', hint: 'Pen is for writing!' },
            ],
            i
          ),
  })
);

// ============================================================================
// 4. ЯДС І СВІТ — БЕЗПЕЧНА ДОРОГА, ЕКОЛОГІЯ, ПРИРОДА (Arcade Payloads)
// ============================================================================
export const NATURE_ROAD_SAFETY_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SafePathPayload }> = Array.from(
  { length: 25 },
  (_, i) => {
    const scenarios = [
      {
        title: 'Перехід дороги на зелений світлофор',
        desc: 'Проведи школяра до школи по зебрі і зеленому світлу, оминай червоний!',
        hero: '🚶',
        goal: '🏫',
        safe: ['🟢 Зелений', '🦓 Зебра', '👀 Подивись', '🚶 Тротуар'],
        haz: [
          { label: '🔴 Червоний', hint: 'Стій! На червоний сигнал переходити не можна!' },
          { label: '🚗 Машина', hint: 'Небезпечно вибігати перед авто!' },
          { label: '🕳️ Люк', hint: 'Обходь відкриті люки на дорозі!' },
        ],
      },
      {
        title: 'Безпечна стежка в лісі',
        desc: 'Проведи їжачка лісом, збираючи безпечні ягоди і оминаючи небезпеки',
        hero: '🦔',
        goal: '🏡',
        safe: ['🌿 Стежка', '🍄 Білий гриб', '🫐 Малина', '🦉 Вказівник'],
        haz: [
          { label: '🍄 Мухомор', hint: 'Отруйний гриб! Не чіпай мухомор!' },
          { label: '🐍 Гадюка', hint: 'Обережно, змія! Обійди її стороною.' },
          { label: '🔥 Вогнище', hint: 'Не підходь близько до багаття!' },
        ],
      },
      {
        title: 'Безпека вдома без дорослих',
        desc: 'Знайди безпечні речі для гри та навчання, оминай небезпечні прилади',
        hero: '🧒',
        goal: '📚',
        safe: ['🧸 Іграшки', '📖 Книга', '🖍️ Олівці', '🧩 Пазл'],
        haz: [
          { label: '⚡ Розетка', hint: 'Не грайся з розетками та електрикою!' },
          { label: '🔥 Плита', hint: 'Гаряча плита та сірники — не для ігор!' },
          { label: '✂️ Ліки', hint: 'Ніколи не бери ліки без дозволу дорослих!' },
        ],
      },
      {
        title: 'Зимова прогулянка без травм',
        desc: 'Дійди до ковзанки безпечною посипаною доріжкою, оминаючи небезпеки зими',
        hero: '🧣',
        goal: '⛸️',
        safe: ['🧤 Рукавиці', '🧹 Пісок', '❄️ Сніжок', '🛷 Гірка'],
        haz: [
          { label: '🧊 Тонкий лід', hint: 'Не виходь на тонкий лід річки чи ставка!' },
          { label: '🏔️ Бурульки', hint: 'Не ходи під дахами, де висять бурульки!' },
          { label: '🚗 Дорога', hint: 'Не з’їжджай на санчатах на проїжджу частину!' },
        ],
      },
      {
        title: 'Шлях велосипедиста у парку',
        desc: 'Їдь у шоломі велодоріжкою, оминаючи перешкоди',
        hero: '🚲',
        goal: '🌳',
        safe: ['🪖 Шолом', '🛣️ Велодоріжка', '🔔 Дзвінок', '🟢 Дозвіл'],
        haz: [
          { label: '🚧 Ремонт', hint: 'Тут дорога перекрита — об’їжджай!' },
          { label: '🌊 Калюжа', hint: 'Глибока яма з водою — обережно!' },
          { label: '🔴 Стоп', hint: 'На знак СТОП треба зупинитися!' },
        ],
      },
    ];
    const s = scenarios[i % scenarios.length];
    return {
      title: i >= 5 ? `${s.title} · Маршрут ${Math.floor(i / 5) + 1}` : s.title,
      desc: s.desc,
      emoji: s.hero,
      payload: buildSafePathGrid(s.desc, s.hero, s.goal, 'road', s.safe, s.haz, i),
    };
  }
);

export const NATURE_BASKET_CATCH_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: BasketCatchPayload }> = Array.from(
  { length: 20 },
  (_, i) => {
    const sets = [
      {
        title: 'Кошик здорового харчування',
        desc: 'Лови овочі, фрукти і корисну їжу — оминай шкідливі солодощі!',
        good: [{ label: 'Яблуко', emoji: '🍎' }, { label: 'Морква', emoji: '🥕' }, { label: 'Молоко', emoji: '🥛' }, { label: 'Горішки', emoji: '🌰' }, { label: 'Ягоди', emoji: '🫐' }],
        bad: [{ label: 'Чіпси', emoji: '🍟', hint: 'Чіпси краще не їсти щодня!' }, { label: 'Кола', emoji: '🥤', hint: 'Краще пити чисту воду чи компот!' }],
      },
      {
        title: 'Кошик грибника (Їстівні)',
        desc: 'Збирай ТІЛЬКИ їстівні гриби й ягоди — оминай отруйні!',
        good: [{ label: 'Білий гриб', emoji: '🍄' }, { label: 'Лисичка', emoji: '🍄‍🟫' }, { label: 'Суниця', emoji: '🍓' }, { label: 'Ожина', emoji: '🫐' }],
        bad: [{ label: 'Мухомор', emoji: '☠️', hint: 'Мухомор смертельно отруйний!' }, { label: 'Бліда поганка', emoji: '⚠️', hint: 'Небезпечний отруйний гриб!' }],
      },
      {
        title: 'Друзі природи (Еко-кошик)',
        desc: 'Лови правильні екологічні вчинки та сортований папір/скло',
        good: [{ label: 'Посади дерево', emoji: '🌱' }, { label: 'Годівничка', emoji: '🐦' }, { label: 'Маклатура', emoji: '📰' }, { label: 'Скло на переробку', emoji: '🍾' }],
        bad: [{ label: 'Сміття в лісі', emoji: '🗑️', hint: 'Сміття треба забирати до контейнера!' }, { label: 'Зламані гілки', emoji: '🪵', hint: 'Дерева живі — їх не можна ламати!' }],
      },
      {
        title: 'Зимуючі птахи України',
        desc: 'Лови птахів, які залишаються в нас узимку і чекають на годівничку',
        good: [{ label: 'Синичка', emoji: '🐦' }, { label: 'Горобець', emoji: '🐤' }, { label: 'Снігур', emoji: '🕊️' }, { label: 'Дятел', emoji: '🪵' }],
        bad: [{ label: 'Ластівка', emoji: '🕊️', hint: 'Ластівка відлітає восени в теплі краї!' }, { label: 'Лелека', emoji: '🦩', hint: 'Лелека летить у вирій на зиму!' }],
      },
    ];
    const s = sets[i % sets.length];
    return {
      title: i >= 4 ? `${s.title} · Рівень ${Math.floor(i / 4) + 1}` : s.title,
      desc: s.desc,
      emoji: s.good[0].emoji,
      payload: {
        instruction: s.desc,
        goalCount: 5,
        goodItems: s.good.map((g) => ({ ...g, speak: g.label })),
        badItems: s.bad,
      },
    };
  }
);

export const NATURE_MULTI_SORTER_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: MultiSorterPayload }> = Array.from(
  { length: 20 },
  (_, i) => {
    const sets: MultiSorterPayload[] = [
      {
        title: 'Еко-сортування сміття (3 баки)',
        instruction: 'Розклади відходи правильно: Папір, Скло або Пластик',
        buckets: [
          { id: 'pap', label: 'Папір', emoji: '📄', accent: 'blue' },
          { id: 'gls', label: 'Скло', emoji: '🍾', accent: 'emerald' },
          { id: 'pls', label: 'Пластик', emoji: '🥤', accent: 'amber' },
        ],
        items: [
          { id: '1', label: 'Стара газета', emoji: '📰', bucketId: 'pap', hint: 'Газети зроблені з паперу.' },
          { id: '2', label: 'Скляна банка', emoji: '🫙', bucketId: 'gls', hint: 'Банка — у контейнер для скла.' },
          { id: '3', label: 'Пластикова пляшка', emoji: '🧴', bucketId: 'pls', hint: 'Пластик іде окремо на переробку.' },
          { id: '4', label: 'Картонна коробка', emoji: '📦', bucketId: 'pap', hint: 'Картон — це щільний папір!' },
          { id: '5', label: 'Дитяча кришечка', emoji: '⭕', bucketId: 'pls', hint: 'Кришечки від пляшок — пластик.' },
          { id: '6', label: 'Пляшка з-під соку', emoji: '🍾', bucketId: 'gls', hint: 'Скляну тару здаємо у скло!' },
        ],
      },
      {
        title: 'Свійські та дикі тварини',
        instruction: 'Хто живе поруч із людиною, а хто в дикому лісі?',
        buckets: [
          { id: 'farm', label: 'Свійські', emoji: '🏡', accent: 'amber' },
          { id: 'wild', label: 'Дикі', emoji: '🌲', accent: 'emerald' },
        ],
        items: [
          { id: '1', label: 'Корова', emoji: '🐮', bucketId: 'farm', hint: 'Корова живе на фермі — свійська тварина.' },
          { id: '2', label: 'Лисиця', emoji: '🦊', bucketId: 'wild', hint: 'Лисиця живе в лісі.' },
          { id: '3', label: 'Собака', emoji: '🐶', bucketId: 'farm', hint: 'Собака — вірний домашній друг.' },
          { id: '4', label: 'Ведмідь', emoji: '🐻', bucketId: 'wild', hint: 'Ведмідь мешкає у дикому лісі.' },
          { id: '5', label: 'Курка', emoji: '🐔', bucketId: 'farm', hint: 'Курка живе на подвір’ї.' },
          { id: '6', label: 'Їжак', emoji: '🦔', bucketId: 'wild', hint: 'Їжак — лісова дика тварина.' },
        ],
      },
      {
        title: 'Жива і Нежива природа',
        instruction: 'Розклади явища та предмети природи у два кошики',
        buckets: [
          { id: 'lv', label: 'Жива природа', emoji: '🌿', accent: 'emerald' },
          { id: 'nl', label: 'Нежива природа', emoji: '🪨', accent: 'blue' },
        ],
        items: [
          { id: '1', label: 'Калина', emoji: '🫐', bucketId: 'lv', hint: 'Рослина росте й дихає — жива!' },
          { id: '2', label: 'Річка Дніпро', emoji: '🌊', bucketId: 'nl', hint: 'Вода належить до неживої природи.' },
          { id: '3', label: 'Лелека', emoji: '🕊️', bucketId: 'lv', hint: 'Птах — жива істота.' },
          { id: '4', label: 'Гори Карпати', emoji: '⛰️', bucketId: 'nl', hint: 'Гори та каміння — нежива природа.' },
          { id: '5', label: 'Метелик', emoji: '🦋', bucketId: 'lv', hint: 'Комахи ростуть і літають — живі!' },
          { id: '6', label: 'Сніжинка', emoji: '❄️', bucketId: 'nl', hint: 'Сніг — замерзла вода, нежива природа.' },
        ],
      },
      {
        title: 'Безпечно чи Небезпечно?',
        instruction: 'Перевір знання з безпеки життєдіяльності',
        buckets: [
          { id: 'ok', label: 'Безпечно', emoji: '🟢', accent: 'emerald' },
          { id: 'no', label: 'Небезпечно', emoji: '🔴', accent: 'amber' },
        ],
        items: [
          { id: '1', label: 'Перехід по зебрі на зелений', emoji: '🦓', bucketId: 'ok', hint: 'Це єдиний правильний спосіб переходу!' },
          { id: '2', label: 'Ігри з сірниками', emoji: '🔥', bucketId: 'no', hint: 'Сірники спричиняють пожежу!' },
          { id: '3', label: 'Їзда у велошоломі', emoji: '🪖', bucketId: 'ok', hint: 'Шолом захищає голову!' },
          { id: '4', label: 'Своя адреса незнайомцю в мережі', emoji: '📱', bucketId: 'no', hint: 'Особисті дані не можна давати чужим!' },
          { id: '5', label: 'Мити руки перед їжею', emoji: '🧼', bucketId: 'ok', hint: 'Чисті руки бережуть здоров’я!' },
          { id: '6', label: 'Гуляти на тонкій кризі', emoji: '🧊', bucketId: 'no', hint: 'Лід може тріснути!' },
        ],
      },
    ];
    const base = sets[i % sets.length];
    return {
      title: i >= 4 ? `${base.title} · Тур ${Math.floor(i / 4) + 1}` : base.title,
      desc: base.instruction,
      emoji: base.buckets[0].emoji,
      payload: base,
    };
  }
);

export const NATURE_GARDEN_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: GardenPlantPayload }> = Array.from(
  { length: 20 },
  (_, i) => {
    const sets: GardenPlantPayload[] = [
      {
        instruction: 'Посади рослини на город чи в садок',
        pots: [
          { id: 'veg', label: 'Город (Овочі)', emoji: '🥕' },
          { id: 'frt', label: 'Садок (Фрукти і ягоди)', emoji: '🍎' },
        ],
        seeds: [
          { id: '1', label: 'Морква', emoji: '🥕', potId: 'veg', bloomEmoji: '🥕' },
          { id: '2', label: 'Помідор', emoji: '🍅', potId: 'veg', bloomEmoji: '🍅' },
          { id: '3', label: 'Огірок', emoji: '🥒', potId: 'veg', bloomEmoji: '🥒' },
          { id: '4', label: 'Яблуко', emoji: '🍎', potId: 'frt', bloomEmoji: '🍎' },
          { id: '5', label: 'Груша', emoji: '🍐', potId: 'frt', bloomEmoji: '🍐' },
          { id: '6', label: 'Вишня', emoji: '🍒', potId: 'frt', bloomEmoji: '🍒' },
        ],
      },
      {
        instruction: 'Хто до якої групи тварин належить?',
        pots: [
          { id: 'ins', label: 'Комахи (6 ніг)', emoji: '🐝' },
          { id: 'brd', label: 'Птахи (пір’я)', emoji: '🕊️' },
          { id: 'fsh', label: 'Риби (луска)', emoji: '🐟' },
        ],
        seeds: [
          { id: '1', label: 'Бджола', emoji: '🐝', potId: 'ins', bloomEmoji: '🐝' },
          { id: '2', label: 'Метелик', emoji: '🦋', potId: 'ins', bloomEmoji: '🦋' },
          { id: '3', label: 'Сова', emoji: '🦉', potId: 'brd', bloomEmoji: '🦉' },
          { id: '4', label: 'Лелека', emoji: '🕊️', potId: 'brd', bloomEmoji: '🕊️' },
          { id: '5', label: 'Щука', emoji: '🐟', potId: 'fsh', bloomEmoji: '🐟' },
          { id: '6', label: 'Карась', emoji: '🐠', potId: 'fsh', bloomEmoji: '🐠' },
        ],
      },
      {
        instruction: 'Органи чуття: чим ми сприймаємо світ?',
        pots: [
          { id: 'eye', label: 'Очі (Зір)', emoji: '👀' },
          { id: 'ear', label: 'Вуха (Слух)', emoji: '👂' },
          { id: 'nos', label: 'Ніс (Нюх)', emoji: '👃' },
        ],
        seeds: [
          { id: '1', label: 'Веселка', emoji: '🌈', potId: 'eye', bloomEmoji: '🌈' },
          { id: '2', label: 'Кольори прапора', emoji: '🇺🇦', potId: 'eye', bloomEmoji: '🇺🇦' },
          { id: '3', label: 'Спів пташки', emoji: '🎵', potId: 'ear', bloomEmoji: '🎵' },
          { id: '4', label: 'Шкільний дзвоник', emoji: '🔔', potId: 'ear', bloomEmoji: '🔔' },
          { id: '5', label: 'Аромат троянди', emoji: '🌹', potId: 'nos', bloomEmoji: '🌹' },
          { id: '6', label: 'Свіжий хліб', emoji: '🍞', potId: 'nos', bloomEmoji: '🍞' },
        ],
      },
      {
        instruction: 'Пори року: Зима, Весна, Літо чи Осінь?',
        pots: [
          { id: 'win', label: 'Зима', emoji: '❄️' },
          { id: 'spr', label: 'Весна', emoji: '🌷' },
          { id: 'aut', label: 'Осінь', emoji: '🍂' },
        ],
        seeds: [
          { id: '1', label: 'Сніговик і санки', emoji: '⛄', potId: 'win', bloomEmoji: '⛄' },
          { id: '2', label: 'Мороз на вікнах', emoji: '🧊', potId: 'win', bloomEmoji: '🧊' },
          { id: '3', label: 'Проліски в лісі', emoji: '🌷', potId: 'spr', bloomEmoji: '🌷' },
          { id: '4', label: 'Тане сніг', emoji: '💧', potId: 'spr', bloomEmoji: '💧' },
          { id: '5', label: 'Жовте листя', emoji: '🍂', potId: 'aut', bloomEmoji: '🍂' },
          { id: '6', label: 'Збір урожаю', emoji: '🎃', potId: 'aut', bloomEmoji: '🎃' },
        ],
      },
    ];
    const base = sets[i % sets.length];
    return {
      title: `Дослідник природи · Етап ${i + 1}`,
      desc: base.instruction,
      emoji: base.pots[0].emoji,
      payload: base,
    };
  }
);

export const NATURE_SNAKE_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SnakePayload }> = Array.from(
  { length: 15 },
  (_, i) => {
    const sets: Array<{ title: string; desc: string; emoji: string; payload: SnakePayload }> = [
      {
        title: 'Змійка: Пори року по порядку',
        desc: 'Збери пори року: Зима → Весна → Літо → Осінь',
        emoji: '🌍',
        payload: {
          mode: 'sequence',
          instruction: 'Збери пори року: Зима → Весна → Літо → Осінь',
          sequenceTargets: [
            { label: '❄️Зима', speak: 'Зима' },
            { label: '🌷Весна', speak: 'Весна' },
            { label: '☀️Літо', speak: 'Літо' },
            { label: '🍂Осінь', speak: 'Осінь' },
          ],
          badPool: [{ label: '🪨', hint: 'Оминай камінці!' }, { label: '⚡', hint: 'Обійди грозу!' }],
        },
      },
      {
        title: 'Змійка: Три стани води',
        desc: 'Лід (тверда) → Вода (рідка) → Пара (газ)',
        emoji: '💧',
        payload: {
          mode: 'sequence',
          instruction: 'Збери стани води: Лід → Вода → Пара → Дощ',
          sequenceTargets: [
            { label: '🧊Лід', speak: 'Лід' },
            { label: '💧Вода', speak: 'Вода' },
            { label: '💨Пара', speak: 'Пара' },
            { label: '🌧️Дощ', speak: 'Дощ' },
          ],
          badPool: [{ label: '🪨', hint: 'Камінь — не вода!' }, { label: '🔥', hint: 'Обережно, вогонь!' }],
        },
      },
      {
        title: 'Змійка: Символи України',
        desc: 'Збери Прапор, Герб (Тризуб), Калину, Солов’я, Вишиванку',
        emoji: '🇺🇦',
        payload: {
          mode: 'category',
          instruction: 'Збери 5 символів України',
          goalCount: 5,
          goodPool: [
            { label: '🇺🇦Прапор', speak: 'Прапор' },
            { label: '🔱Тризуб', speak: 'Тризуб' },
            { label: '🫐Калина', speak: 'Калина' },
            { label: '🌾Пшениця', speak: 'Пшениця' },
            { label: '🕊️Лелека', speak: 'Лелека' },
          ],
          badPool: [{ label: '🗑️', hint: 'Бережи природу від сміття!' }],
        },
      },
    ];
    const base = sets[i % sets.length];
    return {
      ...base,
      title: i >= 3 ? `${base.title} · Тур ${Math.floor(i / 3) + 1}` : base.title,
    };
  }
);

// ============================================================================
// 5. ЛОГІКА І МУЗИКА (Arcade Payloads)
// ============================================================================
export const LOGIC_SNAKE_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SnakePayload }> = Array.from(
  { length: 20 },
  (_, i) => {
    const sets: Array<{ title: string; desc: string; emoji: string; payload: SnakePayload }> = [
      {
        title: 'Змійка тижня (Пн → Пт)',
        desc: 'Збери робочі дні тижня по порядку: Пн → Вт → Ср → Чт → Пт',
        emoji: '📅',
        payload: {
          mode: 'sequence',
          instruction: 'Шкільні дні по порядку: Пн → Вт → Ср → Чт → Пт',
          sequenceTargets: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'].map((d) => ({ label: d, speak: d })),
          badPool: [{ label: '🪨', hint: 'Камінчик!' }],
        },
      },
      {
        title: 'Змійка нот (До → Соль)',
        desc: 'Збери музичні ноти по порядку: До → Ре → Мі → Фа → Соль',
        emoji: '🎵',
        payload: {
          mode: 'sequence',
          instruction: 'Музична драбинка: До → Ре → Мі → Фа → Соль',
          sequenceTargets: ['До', 'Ре', 'Мі', 'Фа', 'Соль'].map((n) => ({ label: n, speak: n })),
          badPool: [{ label: '🔕', hint: 'Тиша заважає музиці!' }],
        },
      },
      {
        title: 'Змійка веселки',
        desc: 'Збери кольори веселки: 🔴 → 🟠 → 🟡 → 🟢 → 🔵',
        emoji: '🌈',
        payload: {
          mode: 'sequence',
          instruction: 'Кольори веселки по порядку: 🔴 → 🟠 → 🟡 → 🟢 → 🔵',
          sequenceTargets: [
            { label: '🔴', speak: 'Червоний' },
            { label: '🟠', speak: 'Помаранчевий' },
            { label: '🟡', speak: 'Жовтий' },
            { label: '🟢', speak: 'Зелений' },
            { label: '🔵', speak: 'Синій' },
          ],
          badPool: [{ label: '⬛', hint: 'Чорного кольору немає у веселці!' }],
        },
      },
      {
        title: 'Змійка: порядок дня школяра',
        desc: 'Ранок → День → Вечір → Ніч',
        emoji: '⏰',
        payload: {
          mode: 'sequence',
          instruction: 'Час доби по порядку: Ранок → День → Вечір → Ніч',
          sequenceTargets: [
            { label: '🌅Ранок', speak: 'Ранок' },
            { label: '☀️День', speak: 'День' },
            { label: '🌇Вечір', speak: 'Вечір' },
            { label: '🌙Ніч', speak: 'Ніч' },
          ],
          badPool: [{ label: '🪨', hint: 'Обійди перешкоду!' }],
        },
      },
    ];
    const base = sets[i % sets.length];
    return {
      ...base,
      title: i >= 4 ? `${base.title} · №${Math.floor(i / 4) + 1}` : base.title,
    };
  }
);

export const LOGIC_PATH_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: SafePathPayload }> = Array.from(
  { length: 15 },
  (_, i) => ({
    title: `Лабіринт кмітливості №${i + 1}`,
    desc: i % 2 === 0 ? 'Проведи Сову лише через їстівне і фрукти' : 'Проклади шлях тільки через музичні інструменти і ноти',
    emoji: i % 2 === 0 ? '🦉' : '🎵',
    payload:
      i % 2 === 0
        ? buildSafePathGrid(
            'Іди до фінішу, наступаючи ТІЛЬКИ на фрукти й овочі!',
            '🦉',
            '🧺',
            'knowledge',
            ['🍎', '🍐', '🥕', '🍌', '🍓', '🥒'],
            [
              { label: '👞', hint: 'Черевик не їстівний!' },
              { label: '🪨', hint: 'Камінь не їдять!' },
              { label: '🔑', hint: 'Ключ металевий!' },
            ],
            i
          )
        : buildSafePathGrid(
            'Звукова доріжка: крокуй тільки по музичних інструментах і нотах!',
            '🎹',
            '🏆',
            'knowledge',
            ['🎵', '🎸', '🥁', '🎻', '🎺', '🎶'],
            [
              { label: '🔨', hint: 'Молоток — це інструмент майстра, не музичний!' },
              { label: '🥕', hint: 'Морква не грає музику!' },
              { label: '🪑', hint: 'Стілець не співає!' },
            ],
            i
          ),
  })
);

export const LOGIC_GARDEN_LEVELS: Array<{ title: string; desc: string; emoji: string; payload: GardenPlantPayload }> = Array.from(
  { length: 15 },
  (_, i) => {
    const sets: GardenPlantPayload[] = [
      {
        instruction: 'Хто літає в небі, а хто плаває у воді?',
        pots: [
          { id: 'sky', label: 'Літає в небі', emoji: '☁️' },
          { id: 'sea', label: 'Плаває у воді', emoji: '🌊' },
        ],
        seeds: [
          { id: '1', label: 'Літак', emoji: '✈️', potId: 'sky', bloomEmoji: '✈️' },
          { id: '2', label: 'Бджола', emoji: '🐝', potId: 'sky', bloomEmoji: '🐝' },
          { id: '3', label: 'Орел', emoji: '🦅', potId: 'sky', bloomEmoji: '🦅' },
          { id: '4', label: 'Човен', emoji: '⛵', potId: 'sea', bloomEmoji: '⛵' },
          { id: '5', label: 'Дельфін', emoji: '🐬', potId: 'sea', bloomEmoji: '🐬' },
          { id: '6', label: 'Щука', emoji: '🐟', potId: 'sea', bloomEmoji: '🐟' },
        ],
      },
      {
        instruction: 'З якого матеріалу зроблена річ: Дерево чи Метал?',
        pots: [
          { id: 'wood', label: 'Дерево', emoji: '🪵' },
          { id: 'met', label: 'Метал', emoji: '⚙️' },
        ],
        seeds: [
          { id: '1', label: 'Олівець', emoji: '✏️', potId: 'wood', bloomEmoji: '✏️' },
          { id: '2', label: 'Дерев’яна ложка', emoji: '🥄', potId: 'wood', bloomEmoji: '🪵' },
          { id: '3', label: 'Скрипка', emoji: '🎻', potId: 'wood', bloomEmoji: '🎻' },
          { id: '4', label: 'Ключ', emoji: '🔑', potId: 'met', bloomEmoji: '🔑' },
          { id: '5', label: 'Ножиці', emoji: '✂️', potId: 'met', bloomEmoji: '✂️' },
          { id: '6', label: 'Молоток', emoji: '🔨', potId: 'met', bloomEmoji: '🔨' },
        ],
      },
      {
        instruction: 'Ударні чи струнні/духові інструменти?',
        pots: [
          { id: 'hit', label: 'Ударні', emoji: '🥁' },
          { id: 'str', label: 'Струнні та клавішні', emoji: '🎸' },
        ],
        seeds: [
          { id: '1', label: 'Барабан', emoji: '🥁', potId: 'hit', bloomEmoji: '🥁' },
          { id: '2', label: 'Бубон', emoji: '🪘', potId: 'hit', bloomEmoji: '🪘' },
          { id: '3', label: 'Ксилофон', emoji: '🎶', potId: 'hit', bloomEmoji: '🎶' },
          { id: '4', label: 'Гітара', emoji: '🎸', potId: 'str', bloomEmoji: '🎸' },
          { id: '5', label: 'Скрипка', emoji: '🎻', potId: 'str', bloomEmoji: '🎻' },
          { id: '6', label: 'Піаніно', emoji: '🎹', potId: 'str', bloomEmoji: '🎹' },
        ],
      },
    ];
    const base = sets[i % sets.length];
    return {
      title: `Логічна майстерня №${i + 1}`,
      desc: base.instruction,
      emoji: base.pots[0].emoji,
      payload: base,
    };
  }
);
