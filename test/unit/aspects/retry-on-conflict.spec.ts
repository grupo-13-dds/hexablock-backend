import { describe, it } from 'vitest';

import {
  ConcurrentUpdateError,
  NotAuthenticatedError,
} from '../../../src/application/shared/application-error.js';
import { AspectsTestApi } from '../../support/aspects-test-api.js';

describe('Retry-on-conflict aspect', () => {
  it('should_run_once_when_the_use_case_succeeds', async () => {
    const api = new AspectsTestApi();

    await api.whenItRunsThrough('retry');

    api.thenTheAnswerIs('done').thenTheUseCaseRan(1);
  });

  it('should_run_again_when_another_save_came_first', async () => {
    const api = new AspectsTestApi().givenTheUseCaseFailsWith(
      new ConcurrentUpdateError(),
      new ConcurrentUpdateError(),
    );

    await api.whenItRunsThrough('retry');

    api.thenTheAnswerIs('done').thenTheUseCaseRan(3);
  });

  it('should_fail_with_the_conflict_when_every_attempt_loses', async () => {
    const api = new AspectsTestApi().givenTheUseCaseFailsWith(
      new ConcurrentUpdateError(),
      new ConcurrentUpdateError(),
      new ConcurrentUpdateError(),
    );

    await api.whenItRunsThrough('retry');

    api.thenItFailsWith(ConcurrentUpdateError).thenTheUseCaseRan(3);
  });

  it('should_not_retry_when_the_error_is_not_a_conflict', async () => {
    const api = new AspectsTestApi().givenTheUseCaseFailsWith(new NotAuthenticatedError());

    await api.whenItRunsThrough('retry');

    api.thenItFailsWith(NotAuthenticatedError).thenTheUseCaseRan(1);
  });

  it('should_log_one_success_when_logging_wraps_a_retry_that_recovers', async () => {
    // Logging outside retry, as app.module.ts wires it, so a recovered race is one request.
    const api = new AspectsTestApi().givenTheUseCaseFailsWith(new ConcurrentUpdateError());

    await api.whenItRunsThrough('logging', 'retry');

    api.thenTheAnswerIs('done').thenTheUseCaseRan(2).thenTheLogIs({ level: 'info' });
  });
});
