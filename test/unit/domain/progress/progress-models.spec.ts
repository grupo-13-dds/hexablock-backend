import { describe, expect, it } from 'vitest';

import { HighScoreProgressModel } from '../../../../src/domain/progress/high-score-progress-model.js';
import { LevelStarsProgressModel } from '../../../../src/domain/progress/level-stars-progress-model.js';
import { MetricSchema } from '../../../../src/domain/progress/metric-schema.js';
import { InvalidProgressModelError } from '../../../../src/domain/progress/progress-model-errors.js';
import { asc, desc, Ranking } from '../../../../src/domain/progress/ranking.js';

const LEVEL_SCHEMA = MetricSchema.of([
  { metric: 'stars', min: 1, max: 3 },
  { metric: 'elapsedMs', min: 0 },
]);

describe('progress models', () => {
  it('should_fail_at_construction_when_high_score_ranking_uses_metric_outside_schema', () => {
    // Arrange
    const schema = MetricSchema.of([{ metric: 'score', min: 0 }]);

    // Act and Assert
    expect(() => new HighScoreProgressModel(schema, Ranking.by(desc('stars')))).toThrow(
      InvalidProgressModelError,
    );
  });

  it('should_fail_at_construction_when_level_stars_model_is_inconsistent', () => {
    // Arrange
    const overall = Ranking.by(desc('stars'), desc('levels'));
    const noStars = MetricSchema.of([{ metric: 'elapsedMs', min: 0 }]);

    // Act and Assert
    expect(
      () => new LevelStarsProgressModel(noStars, Ranking.by(asc('elapsedMs')), overall),
    ).toThrow(InvalidProgressModelError);
    expect(
      () => new LevelStarsProgressModel(LEVEL_SCHEMA, Ranking.by(desc('score')), overall),
    ).toThrow(InvalidProgressModelError);
    expect(
      () =>
        new LevelStarsProgressModel(
          LEVEL_SCHEMA,
          Ranking.by(desc('stars')),
          Ranking.by(asc('elapsedMs')),
        ),
    ).toThrow(InvalidProgressModelError);
  });
});
