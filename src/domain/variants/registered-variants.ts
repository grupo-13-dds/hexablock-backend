import type { GameVariantLists } from './game-catalog.js';
import { FIT } from './fit/fit.variant.js';
import { LINES } from './lines/lines.variant.js';
import { MERGE } from './merge/merge.variant.js';
import { SORT } from './sort/sort.variant.js';

/**
 * Every game the backend serves. Adding a game is one file in `variants/<game>/` and one line here,
 * in `withLevels` when the game has levels and in `withoutLevels` when it does not.
 */
export const REGISTERED_VARIANTS: GameVariantLists = {
  withoutLevels: [LINES, MERGE],
  withLevels: [FIT, SORT],
};
