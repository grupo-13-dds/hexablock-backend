import { PendingLevelContentPolicy } from '../../levels/pending-level-content-policy.js';
import { LevelStarsProgressModel } from '../../progress/level-stars-progress-model.js';
import { MetricSchema } from '../../progress/metric-schema.js';
import { asc, desc, Ranking } from '../../progress/ranking.js';
import { GameId } from '../../shared/game-id.js';
import { GameVariant } from '../game-variant.js';

/**
 * Hexa Fit: levels with stars (assignment §1.5). The client records 1 to 3 stars and the time
 * of each won level (game spec FIT-12, FIT-14).
 * - In a level, more stars win, then less time.
 * - Overall, more stars added up win, then more levels won.
 * Its level content is not validated yet: the format is still to be agreed (D-15).
 */
export const HEXA_FIT = new GameVariant(
  GameId.of('hexa-fit'),
  'Hexa Fit',
  new LevelStarsProgressModel(
    MetricSchema.of([
      { metric: 'stars', min: 1, max: 3 },
      { metric: 'elapsedMs', min: 0 },
    ]),
    Ranking.by(desc('stars'), asc('elapsedMs')),
    Ranking.by(desc('stars'), desc('levels')),
  ),
  new PendingLevelContentPolicy(),
);
