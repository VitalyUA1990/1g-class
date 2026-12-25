import { ENGLISH_600_PART_1 } from './english600Part1';
import { ENGLISH_600_PART_2 } from './english600Part2';
import { ENGLISH_600_PART_3 } from './english600Part3';
import { EnglishPicTopic, EnglishPicWord } from './english600Types';

export type { EnglishPicTopic, EnglishPicWord };

export const ENGLISH_600_TOPICS: EnglishPicTopic[] = [
  ...ENGLISH_600_PART_1,
  ...ENGLISH_600_PART_2,
  ...ENGLISH_600_PART_3,
];

export const ENGLISH_600_WORDS: Array<EnglishPicWord & { topicId: string; topicTitleUk: string; topicTitleRu: string }> =
  ENGLISH_600_TOPICS.flatMap((topic) =>
    topic.words.map((word) => ({
      ...word,
      topicId: topic.id,
      topicTitleUk: topic.titleUk,
      topicTitleRu: topic.titleRu,
    }))
  );
