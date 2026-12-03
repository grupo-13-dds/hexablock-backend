import { describe, it } from 'vitest';

import { LevelOrderGapError } from '../../../src/application/shared/application-error.js';
import { InvalidLevelError } from '../../../src/domain/levels/level-definition.js';
import { InvalidLevelIdError } from '../../../src/domain/shared/level-id.js';
import { InvalidLevelOrderError } from '../../../src/domain/shared/level-order.js';
import { GameHasNoLevelsError } from '../../../src/domain/variants/game-catalog.js';
import { LevelMother } from '../../support/level-mother.js';
import { LevelsTestApi } from '../../support/levels-test-api.js';

describe('Saving a level', () => {
  it('should_create_the_first_level_with_revision_1_when_the_game_has_none', async () => {
    const api = new LevelsTestApi();

    await api.whenTheAdminSavesLevel(1);

    api
      .thenTheSavedLevelIs({ levelId: 'fit-1', order: 1, revision: 1 })
      .thenTheSavedLevelWasChangedNow();
  });

  it('should_give_the_change_the_next_revision_when_an_existing_level_is_saved_again', async () => {
    const api = new LevelsTestApi().givenTheLevels(LevelMother.fit(1), LevelMother.fit(2));

    await api.whenTheAdminSavesLevel(1, { title: 'Easier start' });

    api
      .thenTheSavedLevelIs({ levelId: 'fit-1', order: 1, title: 'Easier start', revision: 3 })
      .thenTheSavedLevelWasChangedNow();
  });

  it('should_fail_with_level_order_gap_and_save_nothing_when_a_new_level_skips_a_place', async () => {
    const api = new LevelsTestApi().givenTheLevels(LevelMother.fit(1));

    await api.whenTheAdminSavesLevel(3);

    api.thenItFailsWith(LevelOrderGapError).thenNothingWasSaved();
  });

  it('should_fail_with_invalid_level_and_save_nothing_when_an_existing_level_moves_to_another_place', async () => {
    const api = new LevelsTestApi().givenTheLevels(LevelMother.fit(1), LevelMother.fit(2));

    await api.whenTheAdminSavesLevel(2, { levelId: 'fit-1' });

    api.thenItFailsWith(InvalidLevelError).thenNothingWasSaved();
  });

  it('should_fail_with_invalid_level_and_save_nothing_when_the_fit_content_breaks_the_format', async () => {
    const api = new LevelsTestApi();

    await api.whenTheAdminSavesLevel(1, { content: { figure: [] } });

    api.thenItFailsWith(InvalidLevelError).thenNothingWasSaved();
  });

  it('should_fail_with_game_has_no_levels_and_save_nothing_when_the_game_has_no_levels', async () => {
    const api = new LevelsTestApi();

    await api.whenTheAdminSavesLevel(1, { gameId: 'lines' });

    api.thenItFailsWith(GameHasNoLevelsError).thenNothingWasSaved();
  });

  it.each([0, -1, 1.5])(
    'should_fail_with_invalid_level_order_and_save_nothing_when_the_order_is_%s',
    async (order) => {
      const api = new LevelsTestApi();

      await api.whenTheAdminSavesLevel(order);

      api.thenItFailsWith(InvalidLevelOrderError).thenNothingWasSaved();
    },
  );

  it('should_fail_with_invalid_level_id_and_save_nothing_when_the_level_id_is_blank', async () => {
    const api = new LevelsTestApi();

    await api.whenTheAdminSavesLevel(1, { levelId: '  ' });

    api.thenItFailsWith(InvalidLevelIdError).thenNothingWasSaved();
  });
});
