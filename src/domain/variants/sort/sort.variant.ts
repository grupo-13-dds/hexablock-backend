import { PendingLevelContentPolicy } from '../../levels/pending-level-content-policy.js';
import { CompletedLevelsProgressModel } from '../../progress/completed-levels-progress-model.js';
import { GameId } from '../../shared/game-id.js';
import { LevelBasedGameVariant } from '../level-based-game-variant.js';

/**
 * Hexa Sort: levels, with no stars (assignment §1.5). It keeps which levels were completed;
 * overall, more levels completed win.
 * Its level content is not validated yet: the format is still to be agreed.
 */
export const SORT = new LevelBasedGameVariant(
  GameId.of('sort'),
  'Hexa Sort',
  new CompletedLevelsProgressModel(),
  new PendingLevelContentPolicy(),
);
