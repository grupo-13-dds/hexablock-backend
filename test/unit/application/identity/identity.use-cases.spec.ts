import { beforeEach, describe, expect, it } from 'vitest';

import { LoginUseCase } from '../../../../src/application/identity/login.use-case.js';
import { RegisterPlayerUseCase } from '../../../../src/application/identity/register-player.use-case.js';
import {
  EmailAlreadyRegisteredError,
  InvalidCredentialsError,
  UsernameTakenError,
  WeakPasswordError,
} from '../../../../src/application/shared/application-error.js';
import { Email } from '../../../../src/domain/identity/email.js';
import {
  FakePasswordHasher,
  FakeTokenService,
  FixedClock,
  SequentialIdGenerator,
} from '../../../fakes/fake-services.js';
import { InMemoryPlayerRepository } from '../../../fakes/in-memory-repositories.js';

const NOW = new Date('2026-11-21T10:00:00Z');
const VALID = { email: 'Cesar@Example.com', username: 'cesar', password: 'hexagons1' };

describe('RegisterPlayerUseCase and LoginUseCase', () => {
  let players: InMemoryPlayerRepository;
  let tokens: FakeTokenService;
  let hasher: FakePasswordHasher;
  let register: RegisterPlayerUseCase;
  let login: LoginUseCase;

  beforeEach(() => {
    players = new InMemoryPlayerRepository();
    tokens = new FakeTokenService();
    hasher = new FakePasswordHasher();
    const clock = new FixedClock(NOW);
    register = new RegisterPlayerUseCase(
      players,
      hasher,
      new SequentialIdGenerator(),
      tokens,
      clock,
    );
    login = new LoginUseCase(players, hasher, tokens, clock);
  });

  it('should_return_session_when_registration_data_is_valid', async () => {
    // Act
    const session = await register.execute(VALID);

    // Assert
    expect(session).toEqual({
      accessToken: 'token-for-player-1',
      expiresAt: '2026-11-21T11:00:00.000Z',
      player: { id: 'player-1', username: 'cesar', role: 'PLAYER' },
    });
    const stored = await players.findByEmail(Email.of('cesar@example.com'));
    expect(stored?.toSnapshot().passwordHash).toBe('hashed:hexagons1');
  });

  it('should_reject_registration_when_email_is_already_registered', async () => {
    // Arrange
    await register.execute(VALID);

    // Act and Assert
    await expect(register.execute({ ...VALID, username: 'other' })).rejects.toThrow(
      EmailAlreadyRegisteredError,
    );
    expect(players.count()).toBe(1);
  });

  it('should_reject_registration_when_username_is_taken', async () => {
    // Arrange
    await register.execute(VALID);

    // Act and Assert
    await expect(register.execute({ ...VALID, email: 'other@example.com' })).rejects.toThrow(
      UsernameTakenError,
    );
  });

  it('should_reject_registration_when_password_has_fewer_than_8_characters', async () => {
    // Act and Assert
    await expect(register.execute({ ...VALID, password: 'short12' })).rejects.toThrow(
      WeakPasswordError,
    );
    expect(players.count()).toBe(0);
  });

  it('should_return_session_with_role_when_password_matches', async () => {
    // Arrange
    await register.execute(VALID);

    // Act
    const session = await login.execute({ email: 'cesar@example.com', password: 'hexagons1' });

    // Assert
    expect(session.player).toEqual({ id: 'player-1', username: 'cesar', role: 'PLAYER' });
    expect(session.accessToken).toBe('token-for-player-1');
  });

  it('should_reject_login_when_password_does_not_match', async () => {
    // Arrange
    await register.execute(VALID);

    // Act and Assert
    await expect(
      login.execute({ email: 'cesar@example.com', password: 'wrong-pass' }),
    ).rejects.toThrow(InvalidCredentialsError);
  });

  it('should_reject_login_with_the_same_error_and_a_password_check_when_email_is_unknown', async () => {
    // Act and Assert
    await expect(
      login.execute({ email: 'nobody@example.com', password: 'hexagons1' }),
    ).rejects.toThrow(InvalidCredentialsError);
    expect(tokens.issued).toHaveLength(0);
    expect(hasher.verifications).toBe(1);
  });
});
