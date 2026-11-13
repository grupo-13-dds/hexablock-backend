import { DomainError } from '../shared/domain-error.js';
import { PlayerId } from '../shared/player-id.js';
import { Email } from './email.js';
import type { Role } from './role.js';
import { Username } from './username.js';

export class InvalidPlayerError extends DomainError {
  constructor(reason: string) {
    super('INVALID_PLAYER', 'validation', `Invalid player: ${reason}.`);
  }
}

/** A flat copy of a player's state, for persistence (Memento). It holds no behavior. */
export interface PlayerSnapshot {
  readonly id: string;
  readonly email: string;
  readonly username: string;
  readonly passwordHash: string;
  readonly role: Role;
  readonly registeredAt: Date;
}

/**
 * A player account. Aggregate root, identified by its `PlayerId`.
 * The password hash is opaque text: hashing and checking passwords happen outside the domain.
 */
export class Player {
  private constructor(
    private readonly id: PlayerId,
    private readonly email: Email,
    private readonly username: Username,
    private readonly passwordHash: string,
    private role: Role,
    private readonly registeredAt: Date,
  ) {
    if (passwordHash.length === 0) {
      throw new InvalidPlayerError('the password hash is empty');
    }
  }

  /** A new account always starts as a plain player. */
  static register(
    id: PlayerId,
    email: Email,
    username: Username,
    passwordHash: string,
    now: Date,
  ): Player {
    return new Player(id, email, username, passwordHash, 'PLAYER', new Date(now.getTime()));
  }

  static restore(snapshot: PlayerSnapshot): Player {
    return new Player(
      PlayerId.of(snapshot.id),
      Email.of(snapshot.email),
      Username.of(snapshot.username),
      snapshot.passwordHash,
      snapshot.role,
      new Date(snapshot.registeredAt.getTime()),
    );
  }

  grantAdmin(): void {
    this.role = 'ADMIN';
  }

  isAdmin(): boolean {
    return this.role === 'ADMIN';
  }

  /** Entities are equal when they have the same identity, whatever their other data. */
  equals(other: Player): boolean {
    return this.id.equals(other.id);
  }

  toSnapshot(): PlayerSnapshot {
    return {
      id: this.id.toString(),
      email: this.email.toString(),
      username: this.username.toString(),
      passwordHash: this.passwordHash,
      role: this.role,
      registeredAt: new Date(this.registeredAt.getTime()),
    };
  }
}
