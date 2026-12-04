import { describe, it } from 'vitest';

import { ForbiddenError } from '../../../src/application/shared/application-error.js';
import { GameId } from '../../../src/domain/shared/game-id.js';
import { UnknownGameError } from '../../../src/domain/variants/game-catalog.js';
import { ActorMother } from '../../support/actor-mother.js';
import { AspectsTestApi, USE_CASE_NAME } from '../../support/aspects-test-api.js';

describe('Logging aspect', () => {
  it('should_log_the_name_and_duration_when_the_use_case_succeeds', async () => {
    const api = new AspectsTestApi();

    await api.whenItRunsThrough('logging');

    api.thenTheLogIs({
      level: 'info',
      event: 'use-case.succeeded',
      fields: { useCase: USE_CASE_NAME, durationMs: 25 },
    });
  });

  it('should_warn_with_the_duration_and_code_and_pass_on_the_error_when_the_use_case_refuses', async () => {
    const refusal = new UnknownGameError(GameId.of('chess'));
    const api = new AspectsTestApi().givenTheUseCaseFailsWith(refusal);

    await api.whenItRunsThrough('logging');

    api.thenItPassesOnTheError(refusal).thenTheLogIs({
      level: 'warn',
      event: 'use-case.rejected',
      fields: { useCase: USE_CASE_NAME, durationMs: 25, code: 'UNKNOWN_GAME' },
    });
  });

  it('should_log_an_unexpected_error_and_pass_it_on_when_the_use_case_throws_a_plain_error', async () => {
    const error = new Error('disk full');
    const api = new AspectsTestApi().givenTheUseCaseFailsWith(error);

    await api.whenItRunsThrough('logging');

    api
      .thenItPassesOnTheError(error)
      .thenTheLogIs({ level: 'error', fields: { code: 'UNEXPECTED' } });
  });

  it('should_log_the_refused_attempt_when_logging_wraps_authorization', async () => {
    // Logging outside, so it also records the requests that authorization refuses.
    const api = new AspectsTestApi().givenTheActor(ActorMother.player());

    await api.whenItRunsThrough('logging', 'requires-admin');

    api
      .thenItFailsWith(ForbiddenError)
      .thenTheUseCaseRan(0)
      .thenTheLogIs({ fields: { useCase: USE_CASE_NAME, code: 'FORBIDDEN' } });
  });
});
