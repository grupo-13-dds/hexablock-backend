import type { ErrorKind } from '../../domain/shared/domain-error.js';
import type { Role } from '../../domain/identity/role.js';
import type { LevelOrder } from '../../domain/shared/level-order.js';

/** Domain kinds plus the two that only the application knows: no session, and no permission. */
export type ApplicationErrorKind = ErrorKind | 'unauthenticated' | 'forbidden';

/**
 * Base of every error a use case throws for a rule of the application, such as "only admins".
 * Like domain errors, it has a stable `code` and a `kind`, and knows nothing about HTTP.
 */
export abstract class ApplicationError extends Error {
  readonly code: string;
  readonly kind: ApplicationErrorKind;

  protected constructor(code: string, kind: ApplicationErrorKind, message: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.kind = kind;
  }
}

export class NotAuthenticatedError extends ApplicationError {
  constructor() {
    super('NOT_AUTHENTICATED', 'unauthenticated', 'This action needs a session.');
  }
}

export class ForbiddenError extends ApplicationError {
  constructor(required: Role) {
    super('FORBIDDEN', 'forbidden', `This action needs the role ${required}.`);
  }
}

export class EmailAlreadyRegisteredError extends ApplicationError {
  constructor() {
    super('EMAIL_ALREADY_REGISTERED', 'conflict', 'This email is already registered.');
  }
}

export class UsernameTakenError extends ApplicationError {
  constructor() {
    super('USERNAME_TAKEN', 'conflict', 'This username is already taken.');
  }
}

export class WeakPasswordError extends ApplicationError {
  constructor(minLength: number) {
    super(
      'WEAK_PASSWORD',
      'validation',
      `The password needs at least ${String(minLength)} characters.`,
    );
  }
}

/** Same message for an unknown email and a wrong password, so nobody can probe which emails exist. */
export class InvalidCredentialsError extends ApplicationError {
  constructor() {
    super('INVALID_CREDENTIALS', 'unauthenticated', 'The email or the password is wrong.');
  }
}

export class LevelOrderGapError extends ApplicationError {
  constructor(order: LevelOrder, count: number) {
    super(
      'LEVEL_ORDER_GAP',
      'validation',
      `A level in place ${String(order.toNumber())} would leave a gap: the game has ${String(count)} levels.`,
    );
  }
}

/**
 * Another save of the same data came first since it was read, such as two syncs of one player at once.
 * Repeating the request is safe; the retry aspect does it before the client sees this error.
 */
export class ConcurrentUpdateError extends ApplicationError {
  constructor() {
    super('CONCURRENT_UPDATE', 'conflict', 'The data changed while saving it. Try again.');
  }
}

/** Another admin saved a level of the same game at the same time and took its place or revision first. */
export class LevelConflictError extends ApplicationError {
  constructor() {
    super(
      'LEVEL_CONFLICT',
      'conflict',
      'Another change to the levels of this game was saved first. Try again.',
    );
  }
}

export class InvalidInputError extends ApplicationError {
  constructor(reason: string) {
    super('INVALID_INPUT', 'validation', `Invalid input: ${reason}.`);
  }
}
