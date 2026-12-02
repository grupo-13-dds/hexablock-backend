import { describe, it } from 'vitest';

import { InvalidCredentialsError } from '../../../src/application/shared/application-error.js';
import { IdentityTestApi } from '../../support/identity-test-api.js';

describe('Logging in', () => {
  it('should_open_a_session_with_the_role_when_the_password_matches', async () => {
    const api = new IdentityTestApi().givenARegisteredPlayer({
      email: 'cesar@example.com',
      password: 'hexagons1',
    });

    await api.whenThePlayerLogsIn('cesar@example.com', 'hexagons1');

    api.thenTheSessionIs({
      accessToken: 'token-for-player-1',
      player: { id: 'player-1', username: 'cesar', role: 'PLAYER' },
    });
  });

  it('should_fail_with_invalid_credentials_when_the_password_does_not_match', async () => {
    const api = new IdentityTestApi().givenARegisteredPlayer({ password: 'hexagons1' });

    await api.whenThePlayerLogsIn('cesar@example.com', 'wrong-pass');

    api.thenItFailsWith(InvalidCredentialsError).thenNoSessionWasOpened();
  });

  it('should_fail_with_the_same_error_after_one_password_check_when_the_email_is_unknown', async () => {
    const api = new IdentityTestApi();

    await api.whenThePlayerLogsIn('nobody@example.com', 'hexagons1');

    api.thenItFailsWith(InvalidCredentialsError).thenNoSessionWasOpened().thenPasswordChecksAre(1);
  });
});
