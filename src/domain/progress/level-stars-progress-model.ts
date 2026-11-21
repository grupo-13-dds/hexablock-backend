import type { IProgressModel } from './i-progress-model.js';
import { Mark } from './mark.js';
import { MetricName } from './metric-name.js';
import type { MetricSchema } from './metric-schema.js';
import type { PersonalBest } from './personal-best.js';
import { InvalidProgressModelError, StageNotSupportedError } from './progress-model-errors.js';
import type { Ranking } from './ranking.js';
import type { Stage } from './stage.js';

const STARS = MetricName.of('stars');
const LEVELS = MetricName.of('levels');

/**
 * "Levels with stars" progress (assignment §1.5): one best mark per level, sent by the client,
 * and an overall mark the server computes: the stars of every level added up, and how many levels were won.
 * Used by Hexa Fit.
 *
 * Strategy pattern: a concrete strategy of `IProgressModel`.
 */
export class LevelStarsProgressModel implements IProgressModel {
  constructor(
    private readonly levelSchema: MetricSchema,
    private readonly levelRanking: Ranking,
    private readonly overallRanking: Ranking,
  ) {
    if (!levelSchema.includes(STARS)) {
      throw new InvalidProgressModelError('the level schema has no stars');
    }
    if (!levelRanking.metrics().every((metric) => levelSchema.includes(metric))) {
      throw new InvalidProgressModelError(
        'the level ranking uses a metric outside the level schema',
      );
    }
    if (
      !overallRanking.metrics().every((metric) => metric.equals(STARS) || metric.equals(LEVELS))
    ) {
      throw new InvalidProgressModelError('the overall ranking may only use stars and levels');
    }
  }

  /** Only level stages: the overall mark is never sent, the server computes it. */
  assertAdmits(stage: Stage, mark: Mark): void {
    if (!stage.isLevel()) throw new StageNotSupportedError(stage);
    this.levelSchema.assertConforms(mark);
  }

  rankingFor(stage: Stage): Ranking {
    return stage.isLevel() ? this.levelRanking : this.overallRanking;
  }

  summarize(levelBests: readonly PersonalBest[]): Mark | null {
    if (levelBests.length === 0) return null;
    const stars = levelBests.reduce((total, best) => total + best.mark.get(STARS), 0);
    return Mark.of({ stars, levels: levelBests.length });
  }
}
