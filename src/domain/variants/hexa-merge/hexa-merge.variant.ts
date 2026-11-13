import { NoLevelsPolicy } from '../../levels/no-levels-policy.js';
import { HighScoreProgressModel } from '../../progress/high-score-progress-model.js';
import { MetricSchema } from '../../progress/metric-schema.js';
import { desc, Ranking } from '../../progress/ranking.js';
import { GameId } from '../../shared/game-id.js';
import { GameVariant } from '../game-variant.js';

/** Hexa Merge: endless, keeps the high score (assignment §1.5). */
export const HEXA_MERGE = new GameVariant(
  GameId.of('hexa-merge'),
  'Hexa Merge',
  new HighScoreProgressModel(
    MetricSchema.of([{ metric: 'score', min: 0 }]),
    Ranking.by(desc('score')),
  ),
  new NoLevelsPolicy(),
);
