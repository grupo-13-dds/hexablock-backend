import { Email } from '../../domain/identity/email.js';
import { Player } from '../../domain/identity/player.js';
import { Username } from '../../domain/identity/username.js';
import { PlayerId } from '../../domain/shared/player-id.js';
import type { IClock } from '../ports/i-clock.js';
import type { IIdGenerator } from '../ports/i-id-generator.js';
import type { IPasswordHasher } from '../ports/i-password-hasher.js';
import type { IPlayerRepository } from '../ports/i-player-repository.js';
import type { ITokenService } from '../ports/i-token-service.js';
import { Actor } from '../shared/actor.js';
import {
  EmailAlreadyRegisteredError,
  UsernameTakenError,
  WeakPasswordError,
} from '../shared/application-error.js';
import type { IUseCase } from '../shared/i-use-case.js';
import type { SessionView } from './session.view.js';

const MIN_PASSWORD_LENGTH = 8;

export interface RegisterPlayerInput {
  readonly email: string;
  readonly username: string;
  readonly password: string;
}

/** Creates an account and opens its first session. Anyone may call it. */
export class RegisterPlayerUseCase implements IUseCase<RegisterPlayerInput, SessionView> {
  constructor(
    private readonly players: IPlayerRepository,
    private readonly hasher: IPasswordHasher,
    private readonly ids: IIdGenerator,
    private readonly tokens: ITokenService,
    private readonly clock: IClock,
  ) {}

  async execute(input: RegisterPlayerInput): Promise<SessionView> {
    const email = Email.of(input.email);
    const username = Username.of(input.username);
    if (input.password.length < MIN_PASSWORD_LENGTH) {
      throw new WeakPasswordError(MIN_PASSWORD_LENGTH);
    }
    if ((await this.players.findByEmail(email)) !== null) throw new EmailAlreadyRegisteredError();
    if (await this.players.existsByUsername(username)) throw new UsernameTakenError();

    const now = this.clock.now();
    const id = PlayerId.of(this.ids.next());
    const player = Player.register(
      id,
      email,
      username,
      await this.hasher.hash(input.password),
      now,
    );
    await this.players.save(player);

    const token = this.tokens.issue(Actor.player(id, 'PLAYER'), now);
    return {
      accessToken: token.value,
      expiresAt: token.expiresAt.toISOString(),
      player: { id: id.toString(), username: username.toString(), role: 'PLAYER' },
    };
  }
}
