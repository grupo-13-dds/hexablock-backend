import { DomainError } from '../shared/domain-error.js';

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;

export class InvalidUsernameError extends DomainError {
  constructor(value: string) {
    super(
      'INVALID_USERNAME',
      'validation',
      `"${value}" is not a valid username: use 3 to 20 letters, digits or underscores.`,
    );
  }
}

/**
 * The name a player shows on the leaderboard: 3 to 20 letters, digits or underscores.
 * Value object: immutable and compared by value.
 */
export class Username {
  private constructor(private readonly value: string) {}

  static of(raw: string): Username {
    if (!USERNAME_PATTERN.test(raw)) {
      throw new InvalidUsernameError(raw);
    }
    return new Username(raw);
  }

  equals(other: Username): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
