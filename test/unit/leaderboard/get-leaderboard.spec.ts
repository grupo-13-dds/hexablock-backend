import { describe, it } from 'vitest';

import { InvalidInputError } from '../../../src/application/shared/application-error.js';
import {
  GameHasNoLevelsError,
  UnknownGameError,
} from '../../../src/domain/variants/game-catalog.js';
import { LeaderboardTestApi } from '../../support/leaderboard-test-api.js';

describe('Reading the leaderboard', () => {
  it('should_rank_with_the_game_criteria_when_a_level_leaderboard_is_requested', async () => {
    // In a Fit level, more stars first, then less time; other levels stay out.
    const api = new LeaderboardTestApi()
      .givenTheBests(
        'fit',
        'fit-01',
        { player: 'ana', metrics: { stars: 2, elapsedMs: 10000 } },
        { player: 'bea', metrics: { stars: 3, elapsedMs: 50000 } },
        { player: 'cai', metrics: { stars: 3, elapsedMs: 20000 } },
      )
      .givenTheBests('fit', 'fit-02', { player: 'dan', metrics: { stars: 3, elapsedMs: 1000 } });

    await api.whenSomeoneAsksForTheLeaderboard('fit', 'fit-01');

    api.thenTheTopIs('cai', 'bea', 'ana');
  });

  it('should_put_first_who_achieved_it_first_then_the_player_id_when_marks_tie', async () => {
    const api = new LeaderboardTestApi().givenTheBests(
      'lines',
      null,
      { player: 'late', metrics: { score: 500 }, day: 2 },
      { player: 'zed', metrics: { score: 500 }, day: 1 },
      { player: 'early', metrics: { score: 500 }, day: 1 },
    );

    await api.whenSomeoneAsksForTheLeaderboard('lines', null);

    api.thenTheTopIs('early', 'zed', 'late');
  });

  it('should_return_only_the_top_when_the_limit_is_smaller_than_the_players', async () => {
    const api = new LeaderboardTestApi().givenTheBests(
      'merge',
      null,
      { player: 'a', metrics: { score: 1 } },
      { player: 'b', metrics: { score: 3 } },
      { player: 'c', metrics: { score: 2 } },
    );

    await api.whenSomeoneAsksForTheLeaderboard('merge', null, 2);

    api.thenTheTopIs('b', 'c');
  });

  it('should_fail_with_game_has_no_levels_when_a_level_leaderboard_is_requested_for_a_game_without_levels', async () => {
    const api = new LeaderboardTestApi();

    await api.whenSomeoneAsksForTheLeaderboard('lines', 'x');

    api.thenItFailsWith(GameHasNoLevelsError);
  });

  it('should_fail_with_unknown_game_when_the_game_does_not_exist_and_the_level_id_is_invalid', async () => {
    const api = new LeaderboardTestApi();

    await api.whenSomeoneAsksForTheLeaderboard('chess', '');

    api.thenItFailsWith(UnknownGameError);
  });

  it.each([0, -1, 2.5])('should_fail_with_invalid_input_when_the_limit_is_%s', async (limit) => {
    const api = new LeaderboardTestApi();

    await api.whenSomeoneAsksForTheLeaderboard('lines', null, limit);

    api.thenItFailsWith(InvalidInputError);
  });
});
