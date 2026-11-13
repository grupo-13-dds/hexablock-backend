import { DomainError } from './domain-error.js';

export class InvalidPlayerIdError extends DomainError {
  constructor(value: string) {
    super('INVALID_PLAYER_ID', 'validation', `"${value}" is not a valid player id.`);
  }
}

/**
 * The id of a player. The domain only requires it to be non-empty text with no surrounding spaces;
 * which format it has (for example a UUID) is decided by the port that creates it.
 * Value object: immutable and compared by value.
 */
export class PlayerId {
  private constructor(private readonly value: string) {}

  static of(value: string): PlayerId {
    if (value.length === 0 || value.trim() !== value) {
      throw new InvalidPlayerIdError(value);
    }
    return new PlayerId(value);
  }

  equals(other: PlayerId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
