import { describe, it } from 'vitest';

import { InvalidMarkError } from '../../../src/domain/progress/mark.js';
import { InvalidMetricNameError } from '../../../src/domain/progress/metric-name.js';
import { InvalidGameIdError } from '../../../src/domain/shared/game-id.js';
import {
  GameHasNoLevelsError,
  UnknownGameError,
} from '../../../src/domain/variants/game-catalog.js';
import { GameCatalogMother } from '../../support/game-catalog-mother.js';
import { ProgressMother } from '../../support/progress-mother.js';
import { ProgressTestApi } from '../../support/progress-test-api.js';

describe('Syncing progress', () => {
  it('should_create_the_level_and_overall_bests_when_a_fit_player_syncs_for_the_first_time', async () => {
    const api = new ProgressTestApi();

    await api.whenThePlayerSyncs('fit', {
      levelId: 'fit-01',
      metrics: { stars: 2, elapsedMs: 30000 },
    });

    api
      .thenTheImprovedStagesAre('fit-01', null)
      .thenTheBestIs('fit-01', { stars: 2, elapsedMs: 30000 })
      .thenTheBestIs(null, { stars: 2, levels: 1 });
  });

  it('should_keep_the_saved_best_when_the_client_sends_an_older_mark', async () => {
    const api = new ProgressTestApi().givenProgress(ProgressMother.linesBest(900));

    await api.whenThePlayerSyncs('lines', { metrics: { score: 400 } });

    api.thenTheBestIs(null, { score: 900 }).thenNothingImproved();
  });

  it('should_report_nothing_improved_when_the_same_marks_are_synced_again', async () => {
    const api = new ProgressTestApi().givenProgress(ProgressMother.linesBest(1200));

    await api.whenThePlayerSyncs('lines', { metrics: { score: 1200 } });

    api.thenTheBestIs(null, { score: 1200 }).thenNothingImproved();
  });

  it('should_keep_the_fewest_moves_when_a_test_game_ranks_ascending', async () => {
    const api = new ProgressTestApi()
      .givenTheGamesAre(GameCatalogMother.withTestPuzzle())
      .givenProgress(ProgressMother.withOverallBest('test-puzzle', { moves: 12 }));

    await api.whenThePlayerSyncs('test-puzzle', { metrics: { moves: 7 } });

    api.thenTheBestIs(null, { moves: 7 }).thenTheImprovedStagesAre(null);
  });

  it('should_fail_with_unknown_game_and_save_nothing_when_the_game_is_not_registered', async () => {
    const api = new ProgressTestApi();

    await api.whenThePlayerSyncs('chess', { metrics: { score: 10 } });

    api.thenItFailsWith(UnknownGameError).thenNothingWasSaved();
  });

  it('should_fail_with_game_has_no_levels_and_save_nothing_when_a_level_mark_goes_to_a_game_without_levels', async () => {
    const api = new ProgressTestApi();

    await api.whenThePlayerSyncs('lines', { levelId: 'lines-1', metrics: { score: 100 } });

    api.thenItFailsWith(GameHasNoLevelsError).thenNothingWasSaved();
  });

  it('should_reject_every_mark_and_save_nothing_when_one_mark_breaks_the_game_schema', async () => {
    const api = new ProgressTestApi();

    await api.whenThePlayerSyncs(
      'fit',
      { levelId: 'fit-01', metrics: { stars: 2 } },
      { levelId: 'fit-02', metrics: { stars: 4 } },
    );

    api.thenItFailsWith(InvalidMarkError).thenNothingWasSaved();
  });

  it('should_fail_with_invalid_mark_and_save_nothing_when_a_mark_has_no_metrics', async () => {
    const api = new ProgressTestApi();

    await api.whenThePlayerSyncs('lines', { metrics: {} });

    api.thenItFailsWith(InvalidMarkError).thenNothingWasSaved();
  });

  it.each([
    { case: 'spaces_and_capitals', gameId: 'Hexa Lines' },
    { case: 'a_leading_hyphen', gameId: '-lines' },
    { case: 'a_trailing_hyphen', gameId: 'lines-' },
    { case: 'two_hyphens_together', gameId: 'hexa--lines' },
    { case: '33_characters', gameId: 'g'.repeat(33) },
  ])(
    'should_fail_with_invalid_game_id_and_save_nothing_when_the_game_id_has_$case',
    async ({ gameId }) => {
      const api = new ProgressTestApi();

      await api.whenThePlayerSyncs(gameId, { metrics: { score: 10 } });

      api.thenItFailsWith(InvalidGameIdError).thenNothingWasSaved();
    },
  );

  it('should_look_for_the_game_when_its_id_has_32_characters', async () => {
    // 32 characters is still a well-formed id, so the request gets as far as the catalog.
    const api = new ProgressTestApi();

    await api.whenThePlayerSyncs('g'.repeat(32), { metrics: { score: 10 } });

    api.thenItFailsWith(UnknownGameError).thenNothingWasSaved();
  });

  it('should_fail_with_invalid_metric_name_and_save_nothing_when_a_metric_name_is_malformed', async () => {
    const api = new ProgressTestApi();

    await api.whenThePlayerSyncs('lines', { metrics: { high_score: 10 } });

    api.thenItFailsWith(InvalidMetricNameError).thenNothingWasSaved();
  });
});
