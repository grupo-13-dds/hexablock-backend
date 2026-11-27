import { PendingLevelContentPolicy } from '../../levels/pending-level-content-policy.js';
import { LevelStarsProgressModel } from '../../progress/level-stars-progress-model.js';
import { MetricSchema } from '../../progress/metric-schema.js';
import { asc, desc, Ranking } from '../../progress/ranking.js';
import { GameId } from '../../shared/game-id.js';
import { LevelBasedGameVariant } from '../level-based-game-variant.js';

/**
 * Hexa Fit: levels with stars (assignment §1.5). The client records 1 to 3 stars for each won level
 * (game spec FIT-12, FIT-14). The time is optional, because the game client does not keep it yet.
 * - In a level, more stars win; with equal stars, a mark with time beats one without, then less time wins.
 * - Overall, more stars added up win, then more levels won.
 * Its level content is not validated yet: the format is still to be agreed.
 */
export const FIT = new LevelBasedGameVariant(
  GameId.of('fit'),
  'Hexa Fit',
  new LevelStarsProgressModel(
    MetricSchema.of([
      { metric: 'stars', min: 1, max: 3 },
      { metric: 'elapsedMs', min: 0, optional: true },
    ]),
    Ranking.by(desc('stars'), asc('elapsedMs')),
    Ranking.by(desc('stars'), desc('levels')),
  ),
  new PendingLevelContentPolicy(),
);
