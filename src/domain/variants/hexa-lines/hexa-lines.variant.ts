import { NoLevelsPolicy } from '../../levels/no-levels-policy.js';
import { HighScoreProgressModel } from '../../progress/high-score-progress-model.js';
import { MetricSchema } from '../../progress/metric-schema.js';
import { desc, Ranking } from '../../progress/ranking.js';
import { GameId } from '../../shared/game-id.js';
import { GameVariant } from '../game-variant.js';

/** Hexa Lines: endless, keeps the high score (assignment §1.5). */
export const HEXA_LINES = new GameVariant(
  GameId.of('hexa-lines'),
  'Hexa Lines',
  new HighScoreProgressModel(
    MetricSchema.of([{ metric: 'score', min: 0 }]),
    Ranking.by(desc('score')),
  ),
  new NoLevelsPolicy(),
);
