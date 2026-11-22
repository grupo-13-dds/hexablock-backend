import { Catch } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';

import { ApplicationError } from '../../application/shared/application-error.js';
import { DomainError } from '../../domain/shared/domain-error.js';
import { ERROR_STATUS } from './error-status.js';

/** Body of every error response: `code` is stable for the client, `message` is for people. */
export interface IErrorResponse {
  readonly code: string;
  readonly message: string;
}

/**
 * Turns the errors of the domain and the application into HTTP responses, using their `kind`.
 * Any other error is left to Nest (for example 500 for a bug, 400 for malformed JSON).
 */
@Catch(DomainError, ApplicationError)
export class ErrorResponseFilter implements ExceptionFilter<DomainError | ApplicationError> {
  catch(error: DomainError | ApplicationError, host: ArgumentsHost): void {
    const response = host
      .switchToHttp()
      .getResponse<{ status(code: number): { json(body: IErrorResponse): void } }>();
    response.status(ERROR_STATUS[error.kind]).json({ code: error.code, message: error.message });
  }
}
