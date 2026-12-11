import { describe, it } from 'vitest';

import { InvalidMarkError } from '../../../src/domain/progress/mark.js';
import { InvalidProgressError } from '../../../src/domain/progress/progress.js';
import { StageNotSupportedError } from '../../../src/domain/progress/progress-model-errors.js';
import { KeepTheBestTestApi } from '../../support/keep-the-best-test-api.js';

describe('Keeping the best progress', () => {
  it('should_keep_current_best_when_incoming_mark_is_worse', () => {
    const api = new KeepTheBestTestApi()
      .givenTheGame('fit')
      .givenThePlayerFinished({ levelId: 'level-3', metrics: { stars: 3, elapsedMs: 40000 } });

    api.whenThePlayerFinishes({ levelId: 'level-3', metrics: { stars: 1, elapsedMs: 10000 } });

    api
      .thenNothingImproved()
      .thenTheBestIs('level-3', { stars: 3, elapsedMs: 40000 })
      .thenTheBestWasAchievedOn('level-3', 'monday');
  });

  it('should_replace_best_when_incoming_mark_is_better', () => {
    const api = new KeepTheBestTestApi()
      .givenTheGame('lines')
      .givenThePlayerFinished({ metrics: { score: 100 } });

    api.whenThePlayerFinishes({ metrics: { score: 250 } });

    api
      .thenTheImprovedStagesAre(null)
      .thenTheBestIs(null, { score: 250 })
      .thenTheBestWasAchievedOn(null, 'tuesday');
  });

  it('should_end_with_the_same_best_when_marks_arrive_in_any_order', () => {
    const marks = [
      { levelId: 'level-1', metrics: { stars: 1, elapsedMs: 9000 } },
      { levelId: 'level-1', metrics: { stars: 3, elapsedMs: 50000 } },
      { levelId: 'level-1', metrics: { stars: 2, elapsedMs: 1000 } },
    ];
    const forward = new KeepTheBestTestApi().givenTheGame('fit');
    const backward = new KeepTheBestTestApi().givenTheGame('fit');

    forward.whenThePlayerFinishesOneByOne(...marks);
    backward.whenThePlayerFinishesOneByOne(...[...marks].reverse());

    forward.thenTheBestIs('level-1', { stars: 3, elapsedMs: 50000 });
    backward.thenTheBestIs('level-1', { stars: 3, elapsedMs: 50000 });
  });

  it('should_sum_stars_into_overall_when_level_marks_are_absorbed', () => {
    const api = new KeepTheBestTestApi().givenTheGame('fit');

    api.whenThePlayerFinishes(
      { levelId: 'level-1', metrics: { stars: 3, elapsedMs: 30000 } },
      { levelId: 'level-2', metrics: { stars: 2, elapsedMs: 45000 } },
    );

    api
      .thenTheImprovedStagesAre('level-1', 'level-2', null)
      .thenTheBestIs(null, { stars: 5, levels: 2 });
  });

  it('should_change_nothing_when_one_incoming_mark_is_not_admitted', () => {
    const api = new KeepTheBestTestApi().givenTheGame('fit');

    api.whenThePlayerFinishes(
      { levelId: 'level-1', metrics: { stars: 3, elapsedMs: 30000 } },
      { levelId: 'level-2', metrics: { stars: 4, elapsedMs: 30000 } },
    );

    api.thenItFailsWith(InvalidMarkError).thenNothingChanged();
  });

  it('should_reject_stage_when_the_model_does_not_keep_it', () => {
    const lines = new KeepTheBestTestApi().givenTheGame('lines');
    const fit = new KeepTheBestTestApi().givenTheGame('fit');

    lines.whenThePlayerFinishes({ levelId: 'level-1', metrics: { score: 5 } });
    fit.whenThePlayerFinishes({ metrics: { stars: 9, levels: 3 } });

    lines.thenItFailsWith(StageNotSupportedError).thenNothingChanged();
    fit.thenItFailsWith(StageNotSupportedError).thenNothingChanged();
  });

  it('should_restore_equal_progress_when_built_from_its_own_snapshot', () => {
    const api = new KeepTheBestTestApi()
      .givenTheGame('fit')
      .givenThePlayerFinished({ levelId: 'level-1', metrics: { stars: 2, elapsedMs: 20000 } });

    api.whenTheProgressIsSavedAndRestored();

    api.thenTheRestoredProgressIsTheSame().thenTheRestoredProgressIsNotTheOneOf('lines');
  });

  it('should_reject_snapshot_when_a_stage_has_two_bests', () => {
    const best = { levelId: 'level-1', metrics: { stars: 1, elapsedMs: 1 } };
    const api = new KeepTheBestTestApi().givenTheGame('fit');

    api.whenASavedProgressIsRestored({ bests: [best, best], version: 1 });

    api.thenItFailsWith(InvalidProgressError);
  });

  it('should_start_at_version_0_and_keep_the_version_when_restored', () => {
    const api = new KeepTheBestTestApi().givenTheGame('fit');

    api.whenTheProgressIsSavedAndRestored({ version: 4 });

    api.thenTheVersionIs(0).thenTheRestoredVersionIs(4);
  });

  it.each([[-1], [1.5]])('should_reject_snapshot_when_the_version_is_%s', (version) => {
    const api = new KeepTheBestTestApi().givenTheGame('fit');

    api.whenASavedProgressIsRestored({ version });

    api.thenItFailsWith(InvalidProgressError);
  });
});
