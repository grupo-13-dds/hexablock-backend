import { describe, it } from 'vitest';

import {
  ForbiddenError,
  NotAuthenticatedError,
} from '../../../src/application/shared/application-error.js';
import { ActorMother } from '../../support/actor-mother.js';
import { AspectsTestApi } from '../../support/aspects-test-api.js';

describe('Authorization aspect', () => {
  it('should_fail_with_not_authenticated_and_not_run_the_use_case_when_the_actor_is_anonymous', async () => {
    const api = new AspectsTestApi().givenTheActor(ActorMother.anonymous());

    await api.whenItRunsThrough('requires-player');

    api.thenItFailsWith(NotAuthenticatedError).thenTheUseCaseRan(0);
  });

  it('should_fail_with_forbidden_and_not_run_the_use_case_when_the_actor_lacks_the_role', async () => {
    const api = new AspectsTestApi().givenTheActor(ActorMother.player());

    await api.whenItRunsThrough('requires-admin');

    api.thenItFailsWith(ForbiddenError).thenTheUseCaseRan(0);
  });

  it('should_run_the_use_case_when_the_actor_has_the_role', async () => {
    const api = new AspectsTestApi().givenTheActor(ActorMother.admin());

    await api.whenItRunsThrough('requires-admin');

    api.thenTheAnswerIs('done').thenTheUseCaseRan(1);
  });
});
