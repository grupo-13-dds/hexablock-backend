import type { GameVariant } from './game-variant.js';
import { HEXA_FIT } from './hexa-fit/hexa-fit.variant.js';
import { HEXA_LINES } from './hexa-lines/hexa-lines.variant.js';
import { HEXA_MERGE } from './hexa-merge/hexa-merge.variant.js';

/**
 * Every game the backend serves. Adding a game is one file in `variants/<game>/` and one line here.
 * Hexa Sort joins once the game repository defines its progress model (question Q-2 there).
 */
export const REGISTERED_VARIANTS: readonly GameVariant[] = [HEXA_LINES, HEXA_MERGE, HEXA_FIT];
