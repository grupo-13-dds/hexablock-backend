import { describe, it } from 'vitest';

import { InvalidMarkError } from '../../../src/domain/progress/mark.js';
import {
  InvalidProgressModelError,
  StageNotSupportedError,
} from '../../../src/domain/progress/progress-model-errors.js';
import { KeepTheBestTestApi } from '../../support/keep-the-best-test-api.js';

// What counts as "better" in each game: the progress models are the per-game policies that
// `Progress` applies. Mark, MetricSchema and Ranking are tested through them.

describe('Progress in Hexa Fit (stars per level)', () => {
  it('should_accept_a_level_mark_when_the_client_sends_no_time', () => {
    const api = new KeepTheBestTestApi().givenTheGame('fit');

    api.whenThePlayerFinishes({ levelId: 'fit-01', metrics: { stars: 2 } });

    api.thenTheImprovedStagesAre('fit-01', null);
  });

  it('should_keep_less_time_when_the_stars_are_equal', () => {
    const api = new KeepTheBestTestApi()
      .givenTheGame('fit')
      .givenThePlayerFinished({ levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 40000 } });

    api.whenThePlayerFinishes({ levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 30000 } });

    api.thenTheBestIs('fit-01', { stars: 2, elapsedMs: 30000 });
  });

  it('should_replace_an_untimed_best_when_the_same_stars_arrive_with_time', () => {
    const api = new KeepTheBestTestApi()
      .givenTheGame('fit')
      .givenThePlayerFinished({ levelId: 'fit-01', metrics: { stars: 3 } });

    api.whenThePlayerFinishes({ levelId: 'fit-01', metrics: { stars: 3, elapsedMs: 42000 } });

    api.thenTheBestIs('fit-01', { stars: 3, elapsedMs: 42000 });
  });

  it('should_keep_a_timed_best_when_the_same_stars_arrive_without_time', () => {
    const api = new KeepTheBestTestApi()
      .givenTheGame('fit')
      .givenThePlayerFinished({ levelId: 'fit-01', metrics: { stars: 3, elapsedMs: 42000 } });

    api.whenThePlayerFinishes({ levelId: 'fit-01', metrics: { stars: 3 } });

    api.thenNothingImproved().thenTheBestIs('fit-01', { stars: 3, elapsedMs: 42000 });
  });

  it('should_report_nothing_improved_when_the_same_untimed_stars_arrive_again', () => {
    const api = new KeepTheBestTestApi()
      .givenTheGame('fit')
      .givenThePlayerFinished({ levelId: 'fit-01', metrics: { stars: 2 } });

    api.whenThePlayerFinishes({ levelId: 'fit-01', metrics: { stars: 2 } });

    api.thenNothingImproved().thenTheBestWasAchievedOn('fit-01', 'monday');
  });

  it.each([{ elapsedMs: 5 }, { stars: 2, elapsedMs: -1 }, { stars: 2, moves: 4 }, { stars: 4 }])(
    'should_reject_a_fit_mark_when_it_is_%j',
    (metrics) => {
      const api = new KeepTheBestTestApi().givenTheGame('fit');

      api.whenThePlayerFinishes({ levelId: 'fit-01', metrics });

      api.thenItFailsWith(InvalidMarkError).thenNothingChanged();
    },
  );
});

describe('Progress in Hexa Sort (completed levels)', () => {
  it('should_count_the_completed_levels_overall_when_levels_are_completed', () => {
    const api = new KeepTheBestTestApi().givenTheGame('sort');

    api.whenThePlayerFinishes(
      { levelId: 'sort-1', metrics: { completed: 1 } },
      { levelId: 'sort-2', metrics: { completed: 1 } },
    );

    api.thenTheBestIs(null, { levels: 2 });
  });

  it('should_keep_the_first_completion_when_a_level_is_completed_again', () => {
    const api = new KeepTheBestTestApi()
      .givenTheGame('sort')
      .givenThePlayerFinished({ levelId: 'sort-1', metrics: { completed: 1 } });

    api.whenThePlayerFinishes({ levelId: 'sort-1', metrics: { completed: 1 } });

    api.thenNothingImproved().thenTheBestWasAchievedOn('sort-1', 'monday');
  });

  it.each([{ completed: 0 }, { completed: 2 }, { completed: 1, stars: 3 }, { score: 10 }])(
    'should_reject_a_level_mark_when_it_is_%j',
    (metrics) => {
      const api = new KeepTheBestTestApi().givenTheGame('sort');

      api.whenThePlayerFinishes({ levelId: 'sort-1', metrics });

      api.thenItFailsWith(InvalidMarkError).thenNothingChanged();
    },
  );

  it('should_reject_an_overall_mark_when_the_client_sends_it', () => {
    const api = new KeepTheBestTestApi().givenTheGame('sort');

    api.whenThePlayerFinishes({ metrics: { levels: 5 } });

    api.thenItFailsWith(StageNotSupportedError).thenNothingChanged();
  });
});

describe('Defining a progress model', () => {
  it('should_fail_when_a_high_score_ranking_uses_a_metric_outside_the_schema', () => {
    const api = new KeepTheBestTestApi();

    api.whenAHighScoreGameIsDefinedAs({
      metrics: [{ metric: 'score', min: 0 }],
      ranking: [{ metric: 'stars', wins: 'more' }],
    });

    api.thenItFailsWith(InvalidProgressModelError);
  });

  it('should_fail_when_a_level_stars_model_has_no_stars', () => {
    const api = new KeepTheBestTestApi();

    api.whenALevelStarsModelIsDefinedAs({
      levelMetrics: [{ metric: 'elapsedMs', min: 0 }],
      levelRanking: [{ metric: 'elapsedMs', wins: 'less' }],
    });

    api.thenItFailsWith(InvalidProgressModelError);
  });

  it('should_fail_when_a_level_stars_ranking_uses_a_metric_outside_the_schema', () => {
    const api = new KeepTheBestTestApi();

    api.whenALevelStarsModelIsDefinedAs({ levelRanking: [{ metric: 'score', wins: 'more' }] });

    api.thenItFailsWith(InvalidProgressModelError);
  });

  it('should_fail_when_the_overall_ranking_uses_a_metric_other_than_stars_or_levels', () => {
    const api = new KeepTheBestTestApi();

    api.whenALevelStarsModelIsDefinedAs({
      levelRanking: [{ metric: 'stars', wins: 'more' }],
      overallRanking: [{ metric: 'elapsedMs', wins: 'less' }],
    });

    api.thenItFailsWith(InvalidProgressModelError);
  });
});
