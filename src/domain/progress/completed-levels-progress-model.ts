import type { IProgressModel } from './i-progress-model.js';
import { Mark } from './mark.js';
import { MetricSchema } from './metric-schema.js';
import type { PersonalBest } from './personal-best.js';
import { StageNotSupportedError } from './progress-model-errors.js';
import { desc, Ranking } from './ranking.js';
import type { Stage } from './stage.js';

const LEVEL_SCHEMA = MetricSchema.of([{ metric: 'completed', min: 1, max: 1 }]);
const LEVEL_RANKING = Ranking.by(desc('completed'));
const OVERALL_RANKING = Ranking.by(desc('levels'));

/**
 * "Levels" progress (assignment §1.5), with no stars: the client reports each completed level
 * as `{ completed: 1 }`, and the server computes the overall mark, how many levels were completed.
 * Two marks of the same level always tie, so the first one stays. Used by Hexa Sort.
 *
 * Strategy pattern: a concrete strategy of `IProgressModel`.
 */
export class CompletedLevelsProgressModel implements IProgressModel {
  /** Only level stages: the overall mark is never sent, the server computes it. */
  assertAdmits(stage: Stage, mark: Mark): void {
    if (!stage.isLevel()) throw new StageNotSupportedError(stage);
    LEVEL_SCHEMA.assertConforms(mark);
  }

  rankingFor(stage: Stage): Ranking {
    return stage.isLevel() ? LEVEL_RANKING : OVERALL_RANKING;
  }

  summarize(levelBests: readonly PersonalBest[]): Mark | null {
    if (levelBests.length === 0) return null;
    return Mark.of({ levels: levelBests.length });
  }
}
