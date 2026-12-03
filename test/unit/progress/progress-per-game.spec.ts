import { describe, expect, it } from 'vitest';

import { CompletedLevelsProgressModel } from '../../../src/domain/progress/completed-levels-progress-model.js';
import { HighScoreProgressModel } from '../../../src/domain/progress/high-score-progress-model.js';
import { LevelStarsProgressModel } from '../../../src/domain/progress/level-stars-progress-model.js';
import { InvalidMarkError, Mark } from '../../../src/domain/progress/mark.js';
import type { MetricValues } from '../../../src/domain/progress/metric-name.js';
import { MetricSchema } from '../../../src/domain/progress/metric-schema.js';
import { Progress } from '../../../src/domain/progress/progress.js';
import {
  InvalidProgressModelError,
  StageNotSupportedError,
} from '../../../src/domain/progress/progress-model-errors.js';
import { asc, desc, Ranking } from '../../../src/domain/progress/ranking.js';
import { Stage } from '../../../src/domain/progress/stage.js';
import { GameId } from '../../../src/domain/shared/game-id.js';
import { LevelId } from '../../../src/domain/shared/level-id.js';
import { PlayerId } from '../../../src/domain/shared/player-id.js';
import { FIT } from '../../../src/domain/variants/fit/fit.variant.js';

// What counts as "better" in each game: the progress models are the per-game policies that
// `Progress` (the aggregate) applies. Mark, MetricSchema and Ranking are tested through them.

const MONDAY = new Date('2026-11-09T10:00:00Z');
const TUESDAY = new Date('2026-11-10T10:00:00Z');
const level = (id: string): Stage => Stage.level(LevelId.of(id));
const startProgress = (game: string): Progress =>
  Progress.start(PlayerId.of('player-1'), GameId.of(game));

describe('Progress in Hexa Fit (stars per level)', () => {
  const FIT_01 = level('fit-01');
  const fitBest = (progress: Progress): MetricValues | undefined =>
    progress.bestAt(FIT_01)?.mark.toValues();

  it('should_accept_a_level_mark_when_the_client_sends_no_time', () => {
    const progress = startProgress('fit');

    const improved = progress.absorb(
      [{ stage: FIT_01, mark: Mark.of({ stars: 2 }) }],
      FIT.progressModel,
      MONDAY,
    );

    expect(improved.map((stage) => stage.key())).toEqual(['level:fit-01', 'overall']);
  });

  it('should_keep_less_time_when_the_stars_are_equal', () => {
    const progress = startProgress('fit');
    progress.absorb(
      [{ stage: FIT_01, mark: Mark.of({ stars: 2, elapsedMs: 40000 }) }],
      FIT.progressModel,
      MONDAY,
    );

    progress.absorb(
      [{ stage: FIT_01, mark: Mark.of({ stars: 2, elapsedMs: 30000 }) }],
      FIT.progressModel,
      TUESDAY,
    );

    expect(fitBest(progress)).toEqual({ stars: 2, elapsedMs: 30000 });
  });

  it('should_replace_an_untimed_best_when_the_same_stars_arrive_with_time', () => {
    const progress = startProgress('fit');
    progress.absorb([{ stage: FIT_01, mark: Mark.of({ stars: 3 }) }], FIT.progressModel, MONDAY);

    progress.absorb(
      [{ stage: FIT_01, mark: Mark.of({ stars: 3, elapsedMs: 42000 }) }],
      FIT.progressModel,
      TUESDAY,
    );

    expect(fitBest(progress)).toEqual({ stars: 3, elapsedMs: 42000 });
  });

  it('should_keep_a_timed_best_when_the_same_stars_arrive_without_time', () => {
    const progress = startProgress('fit');
    progress.absorb(
      [{ stage: FIT_01, mark: Mark.of({ stars: 3, elapsedMs: 42000 }) }],
      FIT.progressModel,
      MONDAY,
    );

    const improved = progress.absorb(
      [{ stage: FIT_01, mark: Mark.of({ stars: 3 }) }],
      FIT.progressModel,
      TUESDAY,
    );

    expect(improved).toEqual([]);
    expect(fitBest(progress)).toEqual({ stars: 3, elapsedMs: 42000 });
  });

  it('should_report_nothing_improved_when_the_same_untimed_stars_arrive_again', () => {
    const progress = startProgress('fit');
    progress.absorb([{ stage: FIT_01, mark: Mark.of({ stars: 2 }) }], FIT.progressModel, MONDAY);

    const improved = progress.absorb(
      [{ stage: FIT_01, mark: Mark.of({ stars: 2 }) }],
      FIT.progressModel,
      TUESDAY,
    );

    expect(improved).toEqual([]);
    expect(progress.bestAt(FIT_01)?.achievedAt()).toEqual(MONDAY);
  });

  it.each([{ elapsedMs: 5 }, { stars: 2, elapsedMs: -1 }, { stars: 2, moves: 4 }, { stars: 4 }])(
    'should_reject_a_fit_mark_when_it_is_%j',
    (values) => {
      const progress = startProgress('fit');

      expect(() =>
        progress.absorb([{ stage: FIT_01, mark: Mark.of(values) }], FIT.progressModel, MONDAY),
      ).toThrow(InvalidMarkError);
    },
  );
});

describe('Progress in Hexa Sort (completed levels)', () => {
  const MODEL = new CompletedLevelsProgressModel();
  const COMPLETED = Mark.of({ completed: 1 });

  it('should_count_the_completed_levels_overall_when_levels_are_completed', () => {
    const progress = startProgress('sort');

    progress.absorb(
      [
        { stage: level('sort-1'), mark: COMPLETED },
        { stage: level('sort-2'), mark: COMPLETED },
      ],
      MODEL,
      MONDAY,
    );

    expect(progress.bestAt(Stage.overall())?.mark.toValues()).toEqual({ levels: 2 });
  });

  it('should_keep_the_first_completion_when_a_level_is_completed_again', () => {
    const progress = startProgress('sort');
    progress.absorb([{ stage: level('sort-1'), mark: COMPLETED }], MODEL, MONDAY);

    const improved = progress.absorb([{ stage: level('sort-1'), mark: COMPLETED }], MODEL, TUESDAY);

    expect(improved).toEqual([]);
    expect(progress.bestAt(level('sort-1'))?.achievedAt()).toEqual(MONDAY);
  });

  it.each([{ completed: 0 }, { completed: 2 }, { completed: 1, stars: 3 }, { score: 10 }])(
    'should_reject_a_level_mark_when_it_is_%j',
    (values) => {
      const progress = startProgress('sort');

      expect(() =>
        progress.absorb([{ stage: level('sort-1'), mark: Mark.of(values) }], MODEL, MONDAY),
      ).toThrow(InvalidMarkError);
    },
  );

  it('should_reject_an_overall_mark_when_the_client_sends_it', () => {
    const progress = startProgress('sort');

    expect(() =>
      progress.absorb([{ stage: Stage.overall(), mark: Mark.of({ levels: 5 }) }], MODEL, MONDAY),
    ).toThrow(StageNotSupportedError);
  });
});

describe('Defining a progress model', () => {
  const LEVEL_SCHEMA = MetricSchema.of([
    { metric: 'stars', min: 1, max: 3 },
    { metric: 'elapsedMs', min: 0 },
  ]);

  it('should_fail_when_a_high_score_ranking_uses_a_metric_outside_the_schema', () => {
    const schema = MetricSchema.of([{ metric: 'score', min: 0 }]);

    expect(() => new HighScoreProgressModel(schema, Ranking.by(desc('stars')))).toThrow(
      InvalidProgressModelError,
    );
  });

  it('should_fail_when_a_level_stars_model_is_inconsistent', () => {
    const overall = Ranking.by(desc('stars'), desc('levels'));
    const noStars = MetricSchema.of([{ metric: 'elapsedMs', min: 0 }]);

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
