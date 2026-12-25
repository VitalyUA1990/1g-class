import { FairyTale } from '../types';
import { FAIRY_TALES_PART_1 } from './fairyTalesPart1';
import { FAIRY_TALES_PART_2 } from './fairyTalesPart2';
import { FAIRY_TALES_WORLD_1 } from './fairyTalesWorld1';
import { FAIRY_TALES_WORLD_2 } from './fairyTalesWorld2';
import { FAIRY_TALES_WORLD_3 } from './fairyTalesWorld3';

export const ALL_FAIRY_TALES: FairyTale[] = [
  ...FAIRY_TALES_PART_1,
  ...FAIRY_TALES_PART_2,
  ...FAIRY_TALES_WORLD_1,
  ...FAIRY_TALES_WORLD_2,
  ...FAIRY_TALES_WORLD_3,
];

// Backward-compatible alias used across existing views
export const FAIRY_TALES_30: FairyTale[] = ALL_FAIRY_TALES;
