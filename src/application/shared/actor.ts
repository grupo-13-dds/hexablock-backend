import type { Role } from '../../domain/identity/role.js';
import type { PlayerId } from '../../domain/shared/player-id.js';
import { NotAuthenticatedError } from './application-error.js';

/**
 * Who makes a request: a player with a role, or someone anonymous.
 * The interface adapters build it from the request's token; the use cases and the authorization
 * aspect only ask it questions.
 * Immutable.
 */
export class Actor {
  private constructor(
    private readonly id: PlayerId | null,
    private readonly role: Role | null,
  ) {}

  static anonymous(): Actor {
    return new Actor(null, null);
  }

  static player(id: PlayerId, role: Role): Actor {
    return new Actor(id, role);
  }

  isAuthenticated(): boolean {
    return this.id !== null;
  }

  /** Whether the actor may act with `required`: an admin may do what a player may, not the other way round. */
  can(required: Role): boolean {
    if (this.role === null) return false;
    return this.role === 'ADMIN' || required === 'PLAYER';
  }

  /** The player behind the request; throws `NotAuthenticatedError` for an anonymous actor. */
  playerId(): PlayerId {
    if (this.id === null) throw new NotAuthenticatedError();
    return this.id;
  }

  /** The role behind the request; throws `NotAuthenticatedError` for an anonymous actor. */
  playerRole(): Role {
    if (this.role === null) throw new NotAuthenticatedError();
    return this.role;
  }
}
