import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';

import type { Actor } from '../../application/shared/actor.js';
import type { IActorRequestContext } from './actor.guard.js';

/**
 * Hands a controller method the `Actor` that `ActorGuard` left on the request.
 * Throws when the guard did not run, so a wiring mistake fails loudly instead of acting as anonymous.
 */
export const RequestActor = createParamDecorator(
  (_data: undefined, context: ExecutionContext): Actor => {
    const actor = context.switchToHttp().getRequest<IActorRequestContext>().actor;
    if (actor === undefined) throw new Error('ActorGuard did not run for this request');
    return actor;
  },
);
