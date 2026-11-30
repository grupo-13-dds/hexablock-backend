import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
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
import {
  ErrorResponseFilter,
  type IErrorResponse,
} from '../../../../src/interface-adapters/http/error-response.filter.js';
import { SpyLogger } from '../../../fakes/fake-services.js';

interface ISentResponse {
  status: number | null;
  body: IErrorResponse | null;
  ended: boolean;
}

type Thrown = Error | string | null | undefined;

/** A logger that fails on every entry, as a broken stdout would. */
class FailingLogger extends SpyLogger {
  override error(): void {
    throw new Error('stdout closed');
  }
}

function respond(
  error: Thrown,
  logger: SpyLogger = new SpyLogger(),
  headersSent = false,
): ISentResponse {
  const sent: ISentResponse = { status: null, body: null, ended: false };
  const response = {
    headersSent,
    end(): void {
      sent.ended = true;
    },
    status(code: number): { json(body: IErrorResponse): void } {
      sent.status = code;
      return {
        json(body: IErrorResponse): void {
          sent.body = body;
        },
      };
    },
  };
  new ErrorResponseFilter(logger).catch(error, new ExecutionContextHost([{}, response]));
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

  it.each([
    {
      exception: new BadRequestException('Unexpected token } in JSON'),
      status: 400,
      code: 'MALFORMED_REQUEST',
    },
    {
      exception: new NotFoundException('Cannot GET /nowhere'),
      status: 404,
      code: 'ROUTE_NOT_FOUND',
    },
    { exception: new PayloadTooLargeException(), status: 413, code: 'PAYLOAD_TOO_LARGE' },
    { exception: new UnsupportedMediaTypeException(), status: 415, code: 'UNSUPPORTED_MEDIA_TYPE' },
    { exception: new ForbiddenException(), status: 403, code: 'REQUEST_REJECTED' },
  ])(
    'should_answer_$status_with_code_$code_when_nest_raises_that_http_exception',
    ({ exception, status, code }) => {
      // Arrange
      const thrown = exception;

      // Act
      const sent = respond(thrown);

      // Assert
      expect(sent.status).toBe(status);
      expect(sent.body?.code).toBe(code);
    },
  );

  it('should_not_echo_the_nest_message_when_an_http_exception_is_caught', () => {
    // Arrange
    const exception = new NotFoundException('Cannot GET /api/v1/secret-path');

    // Act
    const sent = respond(exception);

    // Assert
    expect(sent.body?.message).not.toContain('/api/v1/secret-path');
  });

  it.each([
    { name: 'plain_error', error: new Error('connect ECONNREFUSED postgresql://user:pw@db:5432') },
    { name: 'nest_500', error: new InternalServerErrorException('pool exhausted at db.internal') },
    {
      name: 'nest_503',
      error: new HttpException('upstream down', HttpStatus.SERVICE_UNAVAILABLE),
    },
  ])('should_answer_500_with_a_generic_body_when_the_error_is_a_$name', ({ error }) => {
    // Arrange
    const thrown = error;

    // Act
    const sent = respond(thrown);

    // Assert
    expect(sent.status).toBe(500);
    expect(sent.body).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on the server. Try again later.',
    });
  });

  it('should_log_the_error_name_and_its_stack_when_the_error_is_unexpected', () => {
    // Arrange
    const logger = new SpyLogger();
    const error = new TypeError('the pool is closed');

    // Act
    respond(error, logger);

    // Assert
    expect(logger.entries).toEqual([
      {
        level: 'error',
        event: 'http.unexpected-error',
        fields: { code: 'INTERNAL_ERROR', error: 'TypeError', stack: error.stack },
      },
    ]);
  });

  it.each([
    { name: 'null', thrown: null, logged: 'thrown object' },
    { name: 'undefined', thrown: undefined, logged: 'thrown undefined' },
    { name: 'string', thrown: 'boom', logged: 'thrown string' },
  ])('should_answer_500_and_log_its_type_when_a_$name_is_thrown', ({ thrown, logged }) => {
    // Arrange
    const logger = new SpyLogger();

    // Act
    const sent = respond(thrown, logger);

    // Assert
    expect(sent.status).toBe(500);
    expect(logger.entries[0]?.fields).toEqual({ code: 'INTERNAL_ERROR', error: logged });
  });

  it('should_only_end_the_response_when_its_headers_were_already_sent', () => {
    // Arrange
    const error = new Error('the stream broke');

    // Act
    const sent = respond(error, new SpyLogger(), true);

    // Assert
    expect(sent.ended).toBe(true);
    expect(sent.status).toBeNull();
  });

  it('should_still_answer_500_when_the_logger_fails', () => {
    // Arrange
    const logger = new FailingLogger();

    // Act
    const sent = respond(new Error('the database is down'), logger);

    // Assert
    expect(sent.body?.code).toBe('INTERNAL_ERROR');
  });

  it('should_log_nothing_when_the_error_is_expected', () => {
    // Arrange
    const logger = new SpyLogger();

    // Act
    respond(new UsernameTakenError(), logger);
    respond(new NotFoundException(), logger);

    // Assert
    expect(logger.entries).toEqual([]);
  });
});
