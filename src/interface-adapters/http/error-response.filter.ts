import { Catch, HttpException, HttpStatus } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';

import type { ILogger } from '../../application/ports/i-logger.js';
import { ApplicationError } from '../../application/shared/application-error.js';
import { DomainError } from '../../domain/shared/domain-error.js';
import { ERROR_STATUS } from './error-status.js';

/** Body of every error response: `code` is stable for the client, `message` is for people. */
export interface IErrorResponse {
  readonly code: string;
  readonly message: string;
}

/** An error response before it is sent: its HTTP status and its body. */
interface IErrorReply {
  readonly status: number;
  readonly body: IErrorResponse;
}

/** The part of the HTTP response this filter writes to. */
interface IJsonResponse {
  status(code: number): { json(body: IErrorResponse): void };
}

/**
 * The errors Nest and its HTTP server raise before a controller runs, such as malformed JSON or an
 * unknown route. Each gets a fixed code and message of this API, so the client never sees Nest's own
 * body and nothing from the request is echoed back.
 */
const FRAMEWORK_ERRORS: ReadonlyMap<number, IErrorResponse> = new Map([
  [
    HttpStatus.BAD_REQUEST,
    { code: 'MALFORMED_REQUEST', message: 'The request could not be read: check its JSON body.' },
  ],
  [
    HttpStatus.NOT_FOUND,
    { code: 'ROUTE_NOT_FOUND', message: 'No endpoint answers this method and path.' },
  ],
  [
    HttpStatus.PAYLOAD_TOO_LARGE,
    { code: 'PAYLOAD_TOO_LARGE', message: 'The request body is too large.' },
  ],
  [
    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
    {
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'The request body is in a format this API does not read.',
    },
  ],
]);

/** Any other 4xx that Nest raises keeps its status and gets this body. */
const REJECTED_REQUEST: IErrorResponse = {
  code: 'REQUEST_REJECTED',
  message: 'The request was rejected.',
};

/** A bug or a failing service: the client learns only that it is not its fault. */
const INTERNAL_ERROR: IErrorReply = {
  status: HttpStatus.INTERNAL_SERVER_ERROR,
  body: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server. Try again later.' },
};

/**
 * Turns every error that leaves a request into one response shape, `{ code, message }`:
 * - domain and application errors keep their own code, and their `kind` picks the status;
 * - errors Nest raises (malformed JSON, unknown route…) keep their status and get a code of this API;
 * - anything else answers 500 with a generic message, and is logged by name only, so no stack
 *   trace, query or connection string reaches the client or the logs.
 *
 * Only this adapter knows about Nest's exceptions; the domain and the application never do.
 */
@Catch()
export class ErrorResponseFilter implements ExceptionFilter<Error> {
  constructor(private readonly logger: ILogger) {}

  catch(error: Error, host: ArgumentsHost): void {
    const reply = this.replyFor(error);
    host.switchToHttp().getResponse<IJsonResponse>().status(reply.status).json(reply.body);
  }

  private replyFor(error: Error): IErrorReply {
    if (error instanceof DomainError || error instanceof ApplicationError) {
      return {
        status: ERROR_STATUS[error.kind],
        body: { code: error.code, message: error.message },
      };
    }
    if (error instanceof HttpException && error.getStatus() < 500) {
      const status = error.getStatus();
      return { status, body: FRAMEWORK_ERRORS.get(status) ?? REJECTED_REQUEST };
    }
    this.logger.error('http.unexpected-error', {
      code: INTERNAL_ERROR.body.code,
      error: error.name,
    });
    return INTERNAL_ERROR;
  }
}
