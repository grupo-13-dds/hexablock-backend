import type { GameVariant } from './game-variant.js';
import { FIT } from './fit/fit.variant.js';
import { LINES } from './lines/lines.variant.js';
import { MERGE } from './merge/merge.variant.js';
import { SORT } from './sort/sort.variant.js';

/**
 * Every game the backend serves. Adding a game is one file in `variants/<game>/` and one line here.
 */
export const REGISTERED_VARIANTS: readonly GameVariant[] = [LINES, MERGE, FIT, SORT];
