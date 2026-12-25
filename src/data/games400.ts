import { buildEnglish125 } from './gamesEnglish125';
import { buildLanguage125 } from './gamesLanguage125';
import { buildMath125 } from './gamesMath125';
import { buildNature125 } from './gamesNature125';
import {
  ADVENTURE_RANKS,
  COMPANION_HEROES,
  DIFFICULTY_META,
  DifficultyLevel,
  GAME_CATEGORIES_400,
  GAME_ENGINE_META,
  GameCategory,
  GameEngine,
  GameEntry400,
  GameEntry500,
  SubjectCategory,
} from './gameTypes';

export {
  ADVENTURE_RANKS,
  COMPANION_HEROES,
  DIFFICULTY_META,
  GAME_CATEGORIES_400,
  GAME_ENGINE_META,
};
export type {
  DifficultyLevel,
  GameCategory,
  GameEngine,
  GameEntry400,
  GameEntry500,
  SubjectCategory,
};

function buildAll500Games(): GameEntry500[] {
  const groups: Array<{
    category: SubjectCategory;
    items: ReturnType<typeof buildLanguage125>;
    seedBase: number;
  }> = [
    { category: 'language', items: buildLanguage125(), seedBase: 1000 },
    { category: 'math', items: buildMath125(), seedBase: 2000 },
    { category: 'english', items: buildEnglish125(), seedBase: 3000 },
    { category: 'nature', items: buildNature125(), seedBase: 4000 },
  ];

  const combined: GameEntry500[] = [];
  let seq = 1;

  for (const grp of groups) {
    grp.items.forEach((item, idx) => {
      combined.push({
        ...item,
        category: grp.category,
        seed: grp.seedBase + idx + 1,
        number: seq++,
      });
    });
  }

  return combined;
}

export const ALL_500_GAMES: GameEntry500[] = buildAll500Games();
export const ALL_1000_GAMES = ALL_500_GAMES;
export const ALL_400_GAMES = ALL_500_GAMES;
