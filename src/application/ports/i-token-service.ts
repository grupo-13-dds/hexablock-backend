import type { Actor } from '../shared/actor.js';

/** A session token and the moment it stops being valid. */
export interface AccessToken {
  readonly value: string;
  readonly expiresAt: Date;
}

/** Issues and reads session tokens (JWT outside); the use cases never see the format. */
export interface ITokenService {
  issue(actor: Actor, now: Date): AccessToken;
  /** The actor of a valid token; throws when the token is invalid or expired. */
  verify(token: string, now: Date): Actor;
}
