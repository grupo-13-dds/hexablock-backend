import { HttpStatus } from '@nestjs/common';

import type { ApplicationErrorKind } from '../../application/shared/application-error.js';

/**
 * The HTTP status for each kind of error the domain and the application throw.
 * A `Record` over every kind, so adding a kind without a status fails to compile.
 */
export const ERROR_STATUS: Readonly<Record<ApplicationErrorKind, HttpStatus>> = {
  validation: HttpStatus.BAD_REQUEST,
  unauthenticated: HttpStatus.UNAUTHORIZED,
  forbidden: HttpStatus.FORBIDDEN,
  'not-found': HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
  unsupported: HttpStatus.UNPROCESSABLE_ENTITY,
};
