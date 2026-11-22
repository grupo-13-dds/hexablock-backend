import type { CanActivate, ExecutionContext } from '@nestjs/common';

import type { IClock } from '../../application/ports/i-clock.js';
import type { ITokenService } from '../../application/ports/i-token-service.js';
import { Actor } from '../../application/shared/actor.js';
import { NotAuthenticatedError } from '../../application/shared/application-error.js';

/** The HTTP request as this guard sees it: the header it reads and the actor it leaves. */
export interface IActorRequestContext {
  readonly headers: { readonly authorization?: string | undefined };
  actor?: Actor;
}

const BEARER = /^Bearer (\S+)$/;

/**
 * Builds the `Actor` of every request from its `Authorization` header and leaves it on the request.
 * No header: anonymous. A header that is not `Bearer <token>`, or a token that does not verify: 401.
 * It never refuses a request by itself; who may do what is decided in the application layer.
 */
export class ActorGuard implements CanActivate {
  constructor(
    private readonly tokens: ITokenService,
    private readonly clock: IClock,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<IActorRequestContext>();
    request.actor = this.actorFrom(request.headers.authorization);
    return true;
  }

  private actorFrom(header: string | undefined): Actor {
    if (header === undefined) return Actor.anonymous();
    const token = BEARER.exec(header)?.[1];
    if (token === undefined) throw new NotAuthenticatedError();
    try {
      return this.tokens.verify(token, this.clock.now());
    } catch {
      // The port only promises to throw for an invalid or expired token; the client gets one answer.
      throw new NotAuthenticatedError();
    }
  }
}
