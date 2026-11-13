import { DomainError } from '../shared/domain-error.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LENGTH = 254;

export class InvalidEmailError extends DomainError {
  constructor(value: string) {
    super('INVALID_EMAIL', 'validation', `"${value}" is not a valid email address.`);
  }
}

/**
 * An email address, trimmed and in lowercase, so `Ana@Mail.com` and `ana@mail.com` are the same account.
 * Value object: immutable and compared by value.
 */
export class Email {
  private constructor(private readonly value: string) {}

  static of(raw: string): Email {
    const value = raw.trim().toLowerCase();
    if (value.length > MAX_LENGTH || !EMAIL_PATTERN.test(value)) {
      throw new InvalidEmailError(raw);
    }
    return new Email(value);
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
