import { expect } from 'vitest';

import { LoginUseCase } from '../../src/application/identity/login.use-case.js';
import {
  RegisterPlayerUseCase,
  type RegisterPlayerInput,
} from '../../src/application/identity/register-player.use-case.js';
import type { SessionView } from '../../src/application/identity/session.view.js';
import { Email } from '../../src/domain/identity/email.js';
import {
  FakePasswordHasher,
  FakeTokenService,
  FixedClock,
  SequentialIdGenerator,
} from '../fakes/fake-services.js';
import { InMemoryPlayerRepository } from '../fakes/in-memory-repositories.js';
import { type ErrorType, Failure } from './failure.js';
import { PlayerMother } from './player-mother.js';

/** What a test may give a registered account; the rest is a valid default. */
export interface AccountChanges {
  readonly email?: string;
  readonly username?: string;
  readonly password?: string;
}

/** When the request is made. */
const NOW = new Date('2026-11-21T10:00:00Z');

/** A valid registration request; tests change only what they are about. */
const VALID: RegisterPlayerInput = {
  email: 'cesar@example.com',
  username: 'cesar',
  password: 'hexagons1',
};

/**
 * Testing API for registering and logging in (RegisterPlayerUseCase, LoginUseCase).
 * It is the only place that knows how those use cases are built. `given...` sets the scene,
 * `when...` runs one request and keeps its session or its error, `then...` checks them.
 */
export class IdentityTestApi {
  private readonly players = new InMemoryPlayerRepository();
  private readonly hasher = new FakePasswordHasher();
  private readonly tokens = new FakeTokenService();
  private readonly clock = new FixedClock(NOW);
  private session: SessionView | null = null;
  private readonly failure = new Failure();

  /** An account registered earlier, with `password` as its password. */
  givenARegisteredPlayer(changes: AccountChanges = {}): this {
    this.players.seed(
      PlayerMother.registered({
        email: changes.email ?? VALID.email,
        username: changes.username ?? VALID.username,
        passwordHash: FakePasswordHasher.hashOf(changes.password ?? VALID.password),
      }),
    );
    return this;
  }

  async whenSomeoneRegisters(changes: Partial<RegisterPlayerInput> = {}): Promise<this> {
    const register = new RegisterPlayerUseCase(
      this.players,
      this.hasher,
      new SequentialIdGenerator(),
      this.tokens,
      this.clock,
    );
    this.session = await this.failure.attempt(() => register.execute({ ...VALID, ...changes }));
    return this;
  }

  async whenThePlayerLogsIn(email: string, password: string): Promise<this> {
    const login = new LoginUseCase(this.players, this.hasher, this.tokens, this.clock);
    this.session = await this.failure.attempt(() => login.execute({ email, password }));
    return this;
  }

  /** The session in the answer has every field of `expected`. */
  thenTheSessionIs(expected: Partial<SessionView>): this {
    expect(this.session, this.failure.message).toMatchObject(expected);
    return this;
  }

  /** The account of `email` keeps a hash of `password`, never the password itself. */
  thenThePasswordIsStoredHashed(email: string, password: string): this {
    const stored = this.players.storedByEmail(Email.of(email));
    expect(stored?.passwordHash).toBe(FakePasswordHasher.hashOf(password));
    expect(stored?.passwordHash).not.toBe(password);
    return this;
  }

  /** The account of `email` keeps the moment it was registered: the time of the request. */
  thenTheAccountWasRegisteredAtTheRequestTime(email: string): this {
    expect(this.players.storedByEmail(Email.of(email))?.registeredAt).toEqual(NOW);
    return this;
  }

  thenItFailsWith(errorType: ErrorType): this {
    this.failure.expectToBeA(errorType);
    return this;
  }

  thenNothingWasSaved(): this {
    expect(this.players.saveCount()).toBe(0);
    return this;
  }

  thenNoSessionWasOpened(): this {
    expect(this.tokens.issued).toHaveLength(0);
    return this;
  }

  /** How many passwords were checked: an unknown email must cost the same check as a wrong password. */
  thenPasswordChecksAre(count: number): this {
    expect(this.hasher.verifications).toBe(count);
    return this;
  }
}
