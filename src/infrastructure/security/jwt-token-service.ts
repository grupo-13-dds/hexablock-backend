import { JwtService } from '@nestjs/jwt';

import type { AccessToken, ITokenService } from '../../application/ports/i-token-service.js';
import { Actor } from '../../application/shared/actor.js';
import { PlayerId } from '../../domain/shared/player-id.js';

/** How long a session lasts: 7 days. There is no refresh token, so after that the client logs in again. */
export const SESSION_LIFETIME_SECONDS = 7 * 24 * 60 * 60;

/** HS256 needs a key of at least 256 bits; shorter secrets are easy to guess. */
const MIN_SECRET_LENGTH = 32;
const ALGORITHM = 'HS256';

/**
 * Session tokens as JWT signed with HS256. The token carries the player id (`sub`) and the role.
 * Both the issue and the expiry use the `now` the caller gives, never the system clock.
 * `verify` throws a plain `Error` for any token it does not accept; the HTTP guard turns it into a 401.
 *
 * Adapter pattern: adapts `@nestjs/jwt`'s `JwtService` (the adaptee) to the `ITokenService` port (the target).
 */
export class JwtTokenService implements ITokenService {
  private readonly jwt: JwtService;

  constructor(secret: string) {
    if (secret.length < MIN_SECRET_LENGTH) {
      throw new Error(`The JWT secret needs at least ${String(MIN_SECRET_LENGTH)} characters.`);
    }
    this.jwt = new JwtService({ secret });
  }

  issue(actor: Actor, now: Date): AccessToken {
    const issuedAt = Math.floor(now.getTime() / 1000);
    const expiresAt = issuedAt + SESSION_LIFETIME_SECONDS;
    const value = this.jwt.sign(
      {
        sub: actor.playerId().toString(),
        role: actor.playerRole(),
        iat: issuedAt,
        exp: expiresAt,
      },
      { algorithm: ALGORITHM },
    );
    return { value, expiresAt: new Date(expiresAt * 1000) };
  }

  verify(token: string, now: Date): Actor {
    const claims = this.jwt.verify<object>(token, {
      algorithms: [ALGORITHM],
      clockTimestamp: Math.floor(now.getTime() / 1000),
    });
    if (!('sub' in claims) || typeof claims.sub !== 'string') {
      throw new Error('The token has no player id.');
    }
    const role = 'role' in claims ? claims.role : null;
    if (role !== 'PLAYER' && role !== 'ADMIN') {
      throw new Error('The token has no valid role.');
    }
    return Actor.player(PlayerId.of(claims.sub), role);
  }
}
