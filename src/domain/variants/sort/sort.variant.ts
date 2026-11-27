import { PendingLevelContentPolicy } from '../../levels/pending-level-content-policy.js';
import { CompletedLevelsProgressModel } from '../../progress/completed-levels-progress-model.js';
import { GameId } from '../../shared/game-id.js';
import { LevelBasedGameVariant } from '../level-based-game-variant.js';

/**
 * Hexa Sort: levels, with no stars (assignment §1.5). It keeps which levels were completed;
 * overall, more levels completed win.
 * Its level content is not validated yet: the game client has no Sort levels, so there is no agreed
 * format to check (game repository Q-4). It stays on `PendingLevelContentPolicy` until that format exists;
 * then Sort gets its own policy, as Fit has `FitLevelContentPolicy`.
 */
export const SORT = new LevelBasedGameVariant(
  GameId.of('sort'),
  'Hexa Sort',
  new CompletedLevelsProgressModel(),
  new PendingLevelContentPolicy(),
);
