import { describe, it } from 'vitest';

import { InvalidLevelError } from '../../../src/domain/levels/level-definition.js';
import { LevelMother } from '../../support/level-mother.js';
import { LevelTestApi } from '../../support/level-test-api.js';

describe('A valid level', () => {
  it('should_keep_game_id_order_and_revision_when_level_is_created', () => {
    const api = new LevelTestApi();

    api.whenALevelIsCreated({ title: '  First steps  ', revision: 1 });

    api.thenTheLevelIs({
      gameId: 'fit',
      levelId: 'fit-1',
      order: 1,
      title: 'First steps',
      revision: 1,
      changedOn: 'monday',
    });
  });

  it('should_take_new_data_and_revision_when_level_is_revised', () => {
    const api = new LevelTestApi().givenALevel();

    api.whenTheLevelIsRevisedWith({ title: 'Easier start', difficulty: 2, revision: 5 });

    api.thenTheLevelIs({ title: 'Easier start', difficulty: 2, revision: 5, changedOn: 'tuesday' });
  });

  it('should_reject_revision_when_draft_changes_the_id', () => {
    const api = new LevelTestApi().givenALevel({ revision: 1 });

    api.whenTheLevelIsRevisedWith({ levelId: 'fit-9', revision: 2 });

    api.thenItFailsWith(InvalidLevelError).thenTheLevelIs({ revision: 1 });
  });

  it('should_reject_revision_when_draft_changes_the_order', () => {
    const api = new LevelTestApi().givenALevel({ revision: 1 });

    api.whenTheLevelIsRevisedWith({ order: 2, revision: 2 });

    api.thenItFailsWith(InvalidLevelError).thenTheLevelIs({ revision: 1 });
  });

  it.each([
    ['', 1, 1],
    ['x'.repeat(61), 1, 1],
    ['Fine', 0, 1],
    ['Fine', 6, 1],
    ['Fine', 1, 0],
  ])(
    'should_reject_level_when_title_is_%j_difficulty_is_%s_and_revision_is_%s',
    (title, difficulty, revision) => {
      const api = new LevelTestApi();

      api.whenALevelIsCreated({ title, difficulty, revision });

      api.thenItFailsWith(InvalidLevelError);
    },
  );

  it('should_tell_it_changed_when_its_revision_is_newer', () => {
    const api = new LevelTestApi().givenALevel({ revision: 4 });

    api.whenAskedWhetherItChangedAfter(3);

    api.thenItChanged();
  });

  it('should_tell_it_did_not_change_when_its_revision_is_the_same', () => {
    const api = new LevelTestApi().givenALevel({ revision: 4 });

    api.whenAskedWhetherItChangedAfter(4);

    api.thenItDidNotChange();
  });

  it('should_keep_its_content_unchanged_when_a_snapshot_is_modified', () => {
    const api = new LevelTestApi().givenALevel();

    api.whenACopyOfTheLevelIsModified();

    api.thenItsContentIs(LevelMother.fitContent());
  });

  it('should_restore_equal_level_when_built_from_its_own_snapshot', () => {
    const api = new LevelTestApi().givenALevel({ order: 2, revision: 3 });

    api.whenTheLevelIsSavedAndRestored();

    api.thenTheRestoredLevelIsTheSame();
  });
});
