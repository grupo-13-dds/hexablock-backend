import { describe, it } from 'vitest';

import {
  EmailAlreadyRegisteredError,
  UsernameTakenError,
  WeakPasswordError,
} from '../../../src/application/shared/application-error.js';
import { InvalidEmailError } from '../../../src/domain/identity/email.js';
import { InvalidUsernameError } from '../../../src/domain/identity/username.js';
import { IdentityTestApi } from '../../support/identity-test-api.js';

describe('Registering a player', () => {
  it('should_open_a_session_and_store_only_the_password_hash_when_the_data_is_valid', async () => {
    const api = new IdentityTestApi();

    await api.whenSomeoneRegisters({ email: 'Cesar@Example.com', password: 'hexagons1' });

    api
      .thenTheSessionIs({
        accessToken: 'token-for-player-1',
        expiresAt: '2026-11-21T11:00:00.000Z',
        player: { id: 'player-1', username: 'cesar', role: 'PLAYER' },
      })
      .thenThePasswordIsStoredHashed('cesar@example.com', 'hexagons1');
  });

  it('should_fail_with_email_already_registered_and_save_nothing_when_the_email_has_an_account', async () => {
    const api = new IdentityTestApi().givenARegisteredPlayer({ email: 'cesar@example.com' });

    await api.whenSomeoneRegisters({ email: 'cesar@example.com', username: 'other' });

    api.thenItFailsWith(EmailAlreadyRegisteredError).thenNothingWasSaved();
  });

  it('should_fail_with_username_taken_and_save_nothing_when_another_account_has_the_username', async () => {
    const api = new IdentityTestApi().givenARegisteredPlayer({ username: 'cesar' });

    await api.whenSomeoneRegisters({ email: 'other@example.com', username: 'cesar' });

    api.thenItFailsWith(UsernameTakenError).thenNothingWasSaved();
  });

  it('should_fail_with_weak_password_and_save_nothing_when_the_password_has_fewer_than_8_characters', async () => {
    const api = new IdentityTestApi();

    await api.whenSomeoneRegisters({ password: 'short12' });

    api.thenItFailsWith(WeakPasswordError).thenNothingWasSaved();
  });

  it('should_fail_with_invalid_email_and_save_nothing_when_the_email_is_malformed', async () => {
    const api = new IdentityTestApi();

    await api.whenSomeoneRegisters({ email: 'cesar@' });

    api.thenItFailsWith(InvalidEmailError).thenNothingWasSaved();
  });

  it('should_fail_with_invalid_username_and_save_nothing_when_the_username_has_forbidden_characters', async () => {
    const api = new IdentityTestApi();

    await api.whenSomeoneRegisters({ username: 'cé sar' });

    api.thenItFailsWith(InvalidUsernameError).thenNothingWasSaved();
  });
});
