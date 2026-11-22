import { Email } from '../../domain/identity/email.js';
import { PlayerId } from '../../domain/shared/player-id.js';
import type { IClock } from '../ports/i-clock.js';
import type { IPasswordHasher } from '../ports/i-password-hasher.js';
import type { IPlayerRepository } from '../ports/i-player-repository.js';
import type { ITokenService } from '../ports/i-token-service.js';
import { Actor } from '../shared/actor.js';
import { InvalidCredentialsError } from '../shared/application-error.js';
import type { IUseCase } from '../shared/i-use-case.js';
import type { SessionView } from './session.view.js';

const DECOY_PASSWORD = 'decoy password that no account uses';

export interface LoginInput {
  readonly email: string;
  readonly password: string;
}

/** Checks the password and opens a session. Anyone may call it. */
export class LoginUseCase implements IUseCase<LoginInput, SessionView> {
  constructor(
    private readonly players: IPlayerRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenService,
    private readonly clock: IClock,
  ) {}

  private decoyHash: Promise<string> | null = null;

  async execute(input: LoginInput): Promise<SessionView> {
    const player = await this.players.findByEmail(Email.of(input.email));
    if (player === null) {
      // Check the password anyway, against a hash no password matches, so an unknown email
      // takes as long as a wrong password and nobody can tell which emails exist.
      await this.hasher.verify(input.password, await this.decoy());
      throw new InvalidCredentialsError();
    }
    const account = player.toSnapshot();
    if (!(await this.hasher.verify(input.password, account.passwordHash))) {
      throw new InvalidCredentialsError();
    }

    const token = this.tokens.issue(
      Actor.player(PlayerId.of(account.id), account.role),
      this.clock.now(),
    );
    return {
      accessToken: token.value,
      expiresAt: token.expiresAt.toISOString(),
      player: { id: account.id, username: account.username, role: account.role },
    };
  }

  /** A real hash made once from a text no player sends, so checking against it costs the same as a real check. */
  private decoy(): Promise<string> {
    this.decoyHash ??= this.hasher.hash(DECOY_PASSWORD);
    return this.decoyHash;
  }
}
