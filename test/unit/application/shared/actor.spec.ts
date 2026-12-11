import { describe, it } from 'vitest';

import {
  ForbiddenError,
  NotAuthenticatedError,
} from '../../../../src/application/shared/application-error.js';
import { ActorMother } from '../../../support/actor-mother.js';
import { AspectsTestApi } from '../../../support/aspects-test-api.js';

describe('Actor', () => {
  it('should_allow_player_actions_when_actor_is_an_admin', async () => {
    const api = new AspectsTestApi().givenTheActor(ActorMother.admin());

    await api.whenItRunsThrough('requires-player');
    api.thenTheUseCaseRan(1);

    await api.whenItRunsThrough('requires-admin');
    api.thenTheUseCaseRan(1);
  });

  it('should_refuse_admin_actions_when_actor_is_a_player', async () => {
    const api = new AspectsTestApi().givenTheActor(ActorMother.player());

    await api.whenItRunsThrough('requires-player');
    api.thenTheUseCaseRan(1);

    await api.whenItRunsThrough('requires-admin');
    api.thenItFailsWith(ForbiddenError).thenTheUseCaseRan(0);
  });

  it('should_throw_not_authenticated_when_anonymous_actor_is_asked_for_its_player', async () => {
    const api = new AspectsTestApi().givenTheActor(ActorMother.anonymous());

    await api.whenItRunsThrough('requires-player');

    api.thenItFailsWith(NotAuthenticatedError).thenTheUseCaseRan(0).thenTheActorHasNoPlayer();
  });
});
