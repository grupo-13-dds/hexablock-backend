import { DomainError } from './domain-error.js';

export class InvalidLevelIdError extends DomainError {
  constructor(value: string) {
    super('INVALID_LEVEL_ID', 'validation', `"${value}" is not a valid level id.`);
  }
}

/**
 * The id of a level inside its game, as text, the same as the game client's `LevelId`.
 * Any text that is not empty or only spaces; it is kept as given.
 * Immutable and compared by value.
 */
export class LevelId {
  private constructor(private readonly value: string) {}

  static of(value: string): LevelId {
    if (value.trim().length === 0) {
      throw new InvalidLevelIdError(value);
    }
    return new LevelId(value);
  }

  equals(other: LevelId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
