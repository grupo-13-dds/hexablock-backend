import { describe, it } from 'vitest';

import { InvalidInputError } from '../../../src/application/shared/application-error.js';
import { GameHasNoLevelsError } from '../../../src/domain/variants/game-catalog.js';
import { LevelMother } from '../../support/level-mother.js';
import { LevelsTestApi } from '../../support/levels-test-api.js';

describe('Listing levels', () => {
  it('should_return_every_level_in_order_when_since_revision_is_zero', async () => {
    const api = new LevelsTestApi().givenTheLevels(LevelMother.fit(2), LevelMother.fit(1));

    await api.whenSomeoneListsTheLevels('fit', 0);

    api.thenTheListedLevelsAre(['fit-1', true], ['fit-2', true]).thenTheLatestRevisionIs(2);
  });

  it('should_return_only_newer_levels_including_unpublished_when_since_revision_is_given', async () => {
    const api = new LevelsTestApi().givenTheLevels(
      LevelMother.fit(1),
      LevelMother.fit(2, { published: false, revision: 4 }),
      LevelMother.fit(3),
    );

    await api.whenSomeoneListsTheLevels('fit', 3);

    api.thenTheListedLevelsAre(['fit-2', false]).thenTheLatestRevisionIs(4);
  });

  it('should_fail_with_game_has_no_levels_when_the_game_has_no_levels', async () => {
    const api = new LevelsTestApi();

    await api.whenSomeoneListsTheLevels('merge', 0);

    api.thenItFailsWith(GameHasNoLevelsError);
  });

  it('should_fail_with_invalid_input_when_since_revision_is_negative', async () => {
    const api = new LevelsTestApi();

    await api.whenSomeoneListsTheLevels('fit', -1);

    api.thenItFailsWith(InvalidInputError);
  });
});
