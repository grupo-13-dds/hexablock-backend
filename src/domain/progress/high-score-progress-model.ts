import type { IProgressModel } from './i-progress-model.js';
import type { Mark } from './mark.js';
import type { MetricSchema } from './metric-schema.js';
import { InvalidProgressModelError, StageNotSupportedError } from './progress-model-errors.js';
import type { Ranking } from './ranking.js';
import type { Stage } from './stage.js';

/**
 * "High score" progress (assignment §1.5): only the overall stage, one mark per game.
 * Used by Hexa Lines and Hexa Merge.
 *
 * Strategy pattern: a concrete strategy of `IProgressModel`.
 */
export class HighScoreProgressModel implements IProgressModel {
  constructor(
    private readonly schema: MetricSchema,
    private readonly ranking: Ranking,
  ) {
    if (!ranking.metrics().every((metric) => schema.includes(metric))) {
      throw new InvalidProgressModelError('the ranking uses a metric outside the schema');
    }
  }

  assertAdmits(stage: Stage, mark: Mark): void {
    if (stage.isLevel()) throw new StageNotSupportedError(stage);
    this.schema.assertConforms(mark);
  }

  rankingFor(): Ranking {
    return this.ranking;
  }

  summarize(): Mark | null {
    return null;
  }
}
