import { LevelStarsProgressModel } from '../../src/domain/progress/level-stars-progress-model.js';
import { type MetricRule, MetricSchema } from '../../src/domain/progress/metric-schema.js';
import { rankingOf, type TestCriterion } from './game-catalog-mother.js';

/** How a "levels with stars" model is defined. By default, as Hexa Fit defines it. */
export interface LevelStarsDefinition {
  readonly levelMetrics?: readonly MetricRule[];
  readonly levelRanking?: readonly TestCriterion[];
  readonly overallRanking?: readonly TestCriterion[];
}

/**
 * Progress models a test defines itself, to check the rules every model definition must follow.
 * A high-score model is defined through `GameCatalogMother.withTestPuzzle`.
 */
export const ProgressModelMother = {
  levelStars(definition: LevelStarsDefinition = {}): LevelStarsProgressModel {
    return new LevelStarsProgressModel(
      MetricSchema.of(
        definition.levelMetrics ?? [
          { metric: 'stars', min: 1, max: 3 },
          { metric: 'elapsedMs', min: 0 },
        ],
      ),
      rankingOf(
        definition.levelRanking ?? [
          { metric: 'stars', wins: 'more' },
          { metric: 'elapsedMs', wins: 'less' },
        ],
      ),
      rankingOf(
        definition.overallRanking ?? [
          { metric: 'stars', wins: 'more' },
          { metric: 'levels', wins: 'more' },
        ],
      ),
    );
  },
};
