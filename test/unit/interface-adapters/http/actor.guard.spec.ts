import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';
import { describe, expect, it } from 'vitest';

import type {
  AccessToken,
  ITokenService,
} from '../../../../src/application/ports/i-token-service.js';
import { Actor } from '../../../../src/application/shared/actor.js';
import { NotAuthenticatedError } from '../../../../src/application/shared/application-error.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';
import {
  ActorGuard,
  type IActorRequestContext,
} from '../../../../src/interface-adapters/http/actor.guard.js';
import { FixedClock } from '../../../fakes/fake-services.js';

const NOW = new Date('2026-11-21T12:00:00Z');
const PLAYER = Actor.player(PlayerId.of('player-1'), 'PLAYER');

/** Accepts only "good-token", and remembers the time it was asked with. */
function tokenService(verifiedAt: Date[]): ITokenService {
  return {
    issue(): AccessToken {
      throw new Error('not used');
    },
    verify(token: string, now: Date): Actor {
      verifiedAt.push(now);
      if (token !== 'good-token') throw new Error('bad signature');
      return PLAYER;
    },
  };
}

function run(authorization: string | undefined, verifiedAt: Date[] = []): IActorRequestContext {
  const request: IActorRequestContext = { headers: { authorization } };
  const guard = new ActorGuard(tokenService(verifiedAt), new FixedClock(NOW));
  guard.canActivate(new ExecutionContextHost([request, {}]));
  return request;
}

describe('ActorGuard', () => {
  it('should_leave_an_anonymous_actor_when_there_is_no_authorization_header', () => {
    // Arrange
    const header = undefined;

    // Act
    const request = run(header);

    // Assert
    expect(request.actor?.isAuthenticated()).toBe(false);
  });

  it('should_leave_the_token_actor_when_the_bearer_token_verifies', () => {
    // Arrange
    const verifiedAt: Date[] = [];

    // Act
    const request = run('Bearer good-token', verifiedAt);

    // Assert
    expect(request.actor).toBe(PLAYER);
    expect(verifiedAt).toEqual([NOW]);
  });

  it('should_throw_not_authenticated_when_the_token_does_not_verify', () => {
    // Arrange
    const header = 'Bearer forged-token';

    // Act
    const act = (): IActorRequestContext => run(header);

    // Assert
    expect(act).toThrow(NotAuthenticatedError);
  });

  it.each(['Basic abc', 'Bearer', 'Bearer ', 'bearer good-token', 'Bearer a b', ''])(
    'should_throw_not_authenticated_when_the_header_is_%j',
    (header) => {
      // Arrange
      const verifiedAt: Date[] = [];

      // Act
      const act = (): IActorRequestContext => run(header, verifiedAt);

      // Assert
      expect(act).toThrow(NotAuthenticatedError);
      expect(verifiedAt).toEqual([]);
    },
  );

  it('should_let_the_request_through_when_the_actor_is_anonymous', () => {
    // Arrange
    const guard = new ActorGuard(tokenService([]), new FixedClock(NOW));
    const request: IActorRequestContext = { headers: {} };

    // Act
    const allowed = guard.canActivate(new ExecutionContextHost([request, {}]));

    // Assert
    expect(allowed).toBe(true);
  });
});
