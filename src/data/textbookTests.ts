import { QuizQuestion, TopicTestDefinition } from '../types';
import { BUKVAR_AND_MATH_TESTS } from './textbookTestsPart1';
import { YDS_AND_ENGLISH_TESTS } from './textbookTestsPart2';
import { EXTRA_UKRAINIAN_AND_MATH_TESTS } from './textbookTestsExtraUkMath';
import { EXTRA_NATURE_AND_ENGLISH_TESTS } from './textbookTestsExtraNatureEng';
import { EXTRA_2X_UK_MATH_TESTS } from './textbookTestsExtraUkMath2x';
import { EXTRA_2X_NATURE_ENG_TESTS } from './textbookTestsExtraNatEng2x';

const COMBINED_RAW: TopicTestDefinition[] = [
  ...BUKVAR_AND_MATH_TESTS,
  ...YDS_AND_ENGLISH_TESTS,
  ...EXTRA_UKRAINIAN_AND_MATH_TESTS,
  ...EXTRA_NATURE_AND_ENGLISH_TESTS,
  ...EXTRA_2X_UK_MATH_TESTS,
  ...EXTRA_2X_NATURE_ENG_TESTS,
];

const SUBJECT_ORDER = {
  ukrainian: 1,
  math: 2,
  nature: 3,
  english: 4,
} as const;

export const ALL_TOPIC_TESTS: TopicTestDefinition[] = [...COMBINED_RAW].sort(
  (a, b) => SUBJECT_ORDER[a.subject] - SUBJECT_ORDER[b.subject]
);

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleQuestionOptions(q: QuizQuestion): QuizQuestion {
  // Keep true/false in standard order ['Правда', 'Неправда']
  if (q.type === 'truefalse') {
    return q;
  }
  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
  const shuffled = shuffleArray(indexed);
  return {
    ...q,
    options: shuffled.map((item) => item.text),
    correctIndex: shuffled.findIndex((item) => item.isCorrect),
  };
}

function generateDynamicMathQuestions(topicId: string, salt: number): QuizQuestion[] {
  const generated: QuizQuestion[] = [];
  if (topicId === 'math-t1' || topicId === 'math-t6' || topicId === 'math-t7') {
    const target = topicId === 'math-t6' ? 3 + (salt % 3) : 6 + (salt % 5); // 3..5 or 6..10
    const partA = 1 + (salt % (target - 1));
    const partB = target - partA;
    generated.push({
      id: `dyn-m1-${salt}-1`,
      type: 'fill',
      prompt: `Доповни склад числа ${target}: це ${partA} і ___`,
      options: [String(partB), String(partB + 1), String(Math.max(0, partB - 1))],
      correctIndex: 0,
      explanation: `${partA} + ${partB} = ${target}.`,
    });
    const left = 2 + (salt % 7);
    const right = left + 2;
    generated.push({
      id: `dyn-m1-${salt}-2`,
      type: 'choice',
      prompt: `Який знак треба поставити між числами ${left} і ${right}?`,
      options: ['<', '>', '='],
      correctIndex: 0,
      explanation: `${left} менше від ${right}, тому ${left} < ${right}.`,
    });
  } else if (
    topicId === 'math-t2' ||
    topicId === 'math-t3' ||
    topicId === 'math-t8' ||
    topicId === 'math-t9' ||
    topicId === 'math-t10' ||
    topicId === 'math-t11' ||
    topicId === 'math-t12' ||
    topicId === 'math-t13' ||
    topicId.startsWith('math-x2-')
  ) {
    const a = 2 + (salt % 5);
    const b = 1 + ((salt + 2) % 4);
    const sum = a + b;
    generated.push({
      id: `dyn-m2-${salt}-1`,
      type: 'choice',
      prompt: `Обчисли суму: ${a} + ${b} = ?`,
      options: [String(sum), String(sum + 1), String(Math.max(1, sum - 1))],
      correctIndex: 0,
      explanation: `${a} + ${b} = ${sum}.`,
    });
    const big = 7 + (salt % 4);
    const sub = 2 + (salt % 4);
    const diff = big - sub;
    generated.push({
      id: `dyn-m2-${salt}-2`,
      type: 'fill',
      prompt: `Обчисли різницю: ${big} - ${sub} = ___`,
      options: [String(diff), String(diff + 2), String(Math.max(0, diff - 1))],
      correctIndex: 0,
      explanation: `${big} - ${sub} = ${diff}.`,
    });
  } else if (topicId === 'math-t4' || topicId === 'math-t14' || topicId === 'math-t15') {
    const tens = topicId === 'math-t14' ? 1 : 1 + (salt % 4);
    const ones = 1 + ((salt + 3) % 8);
    const value = tens * 10 + ones;
    generated.push({
      id: `dyn-m4-${salt}-1`,
      type: 'choice',
      prompt: `Скільки десятків і одиниць у числі ${value}?`,
      options: [
        `${tens} дес. і ${ones} од.`,
        `${ones} дес. і ${tens} од.`,
        `${value} дес.`,
      ],
      correctIndex: 0,
      explanation: `${value} = ${tens * 10} + ${ones}, тобто ${tens} десятків і ${ones} одиниць.`,
    });
  }
  return generated;
}

export function buildFresh15QuestionSession(
  topicTest: TopicTestDefinition,
  attemptSeed = Date.now()
): QuizQuestion[] {
  const dynamicExtras = generateDynamicMathQuestions(topicTest.topicId, attemptSeed % 100);
  const combinedPool = [...dynamicExtras, ...topicTest.questionPool];

  // Prioritize dynamic variations + random sample from the pool to yield 15 distinct questions
  const picked = shuffleArray(combinedPool).slice(0, 15);
  return picked.map(shuffleQuestionOptions);
}

export function calculateScale100(correctCount: number, totalCount: number): number {
  if (totalCount <= 0) return 1;
  const raw = Math.round((correctCount / totalCount) * 100);
  return Math.max(1, Math.min(100, raw));
}
