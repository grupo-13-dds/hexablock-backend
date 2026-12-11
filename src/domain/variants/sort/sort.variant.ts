import { PendingLevelContentPolicy } from '../../levels/pending-level-content-policy.js';
import { CompletedLevelsProgressModel } from '../../progress/completed-levels-progress-model.js';
import { GameId } from '../../shared/game-id.js';
import { LevelBasedGameVariant } from '../level-based-game-variant.js';

/**
 * Hexa Sort: levels, with no stars (assignment §1.5). It keeps which levels were completed;
 * overall, more levels completed win.
 * Its level content is not validated: Hexa Sort is out of scope since 2026-12-08, as agreed with the
 * teacher, so the game client has no Sort levels and there is no format to check. It keeps
 * `PendingLevelContentPolicy`, which accepts any JSON object.
 */
export const SORT = new LevelBasedGameVariant(
  GameId.of('sort'),
  'Hexa Sort',
  new CompletedLevelsProgressModel(),
  new PendingLevelContentPolicy(),
);
