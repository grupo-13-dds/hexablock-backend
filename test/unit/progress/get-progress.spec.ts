import { describe, it } from 'vitest';

import { NotAuthenticatedError } from '../../../src/application/shared/application-error.js';
import { ProgressMother } from '../../support/progress-mother.js';
import { ProgressTestApi } from '../../support/progress-test-api.js';

describe('Reading progress', () => {
  it('should_return_every_saved_best_when_the_player_asks_for_their_progress', async () => {
    const api = new ProgressTestApi().givenProgress(ProgressMother.fitWithOneLevelWon());

    await api.whenThePlayerAsksForTheirProgress('fit');

    api
      .thenTheBestIs('fit-01', { stars: 3, elapsedMs: 21500 })
      .thenTheBestIs(null, { stars: 3, levels: 1 })
      .thenNothingImproved();
  });

  it('should_return_no_bests_when_the_player_never_synced', async () => {
    const api = new ProgressTestApi();

    await api.whenThePlayerAsksForTheirProgress('fit');

    api.thenThereAreNoBests();
  });

  it('should_fail_with_not_authenticated_when_the_actor_is_anonymous', async () => {
    const api = new ProgressTestApi().givenAnAnonymousVisitor();

    await api.whenThePlayerAsksForTheirProgress('fit');

    api.thenItFailsWith(NotAuthenticatedError);
  });
});
