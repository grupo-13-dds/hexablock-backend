import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';
import { describe, expect, it } from 'vitest';

import {
  ForbiddenError,
  LevelConflictError,
  NotAuthenticatedError,
  UsernameTakenError,
} from '../../../../src/application/shared/application-error.js';
import { GameHasNoLevelsError } from '../../../../src/domain/levels/no-levels-policy.js';
import { InvalidPlayerIdError } from '../../../../src/domain/shared/player-id.js';
import { GameId } from '../../../../src/domain/shared/game-id.js';
import { UnknownGameError } from '../../../../src/domain/variants/game-catalog.js';
import type { DomainError } from '../../../../src/domain/shared/domain-error.js';
import type { ApplicationError } from '../../../../src/application/shared/application-error.js';
import {
  ErrorResponseFilter,
  type IErrorResponse,
} from '../../../../src/interface-adapters/http/error-response.filter.js';

function respond(error: DomainError | ApplicationError): {
  status: number | null;
  body: IErrorResponse | null;
} {
  const sent: { status: number | null; body: IErrorResponse | null } = { status: null, body: null };
  const response = {
    status(code: number): { json(body: IErrorResponse): void } {
      sent.status = code;
      return {
        json(body: IErrorResponse): void {
          sent.body = body;
        },
      };
    },
  };
  new ErrorResponseFilter().catch(error, new ExecutionContextHost([{}, response]));
  return sent;
}

describe('ErrorResponseFilter', () => {
  it.each([
    { kind: 'validation', error: new InvalidPlayerIdError(''), status: 400 },
    { kind: 'unauthenticated', error: new NotAuthenticatedError(), status: 401 },
    { kind: 'forbidden', error: new ForbiddenError('ADMIN'), status: 403 },
    { kind: 'not-found', error: new UnknownGameError(GameId.of('chess')), status: 404 },
    { kind: 'conflict', error: new UsernameTakenError(), status: 409 },
    { kind: 'conflict', error: new LevelConflictError(), status: 409 },
    { kind: 'unsupported', error: new GameHasNoLevelsError(), status: 422 },
  ])('should_answer_$status_when_the_error_kind_is_$kind', ({ error, status }) => {
    // Arrange
    const thrown = error;

    // Act
    const sent = respond(thrown);

    // Assert
    expect(sent.status).toBe(status);
  });

  it('should_send_only_code_and_message_when_an_error_is_caught', () => {
    // Arrange
    const error = new UsernameTakenError();

    // Act
    const sent = respond(error);

    // Assert
    expect(sent.body).toEqual({
      code: 'USERNAME_TAKEN',
      message: 'This username is already taken.',
    });
  });
});
