import { DomainError } from './domain-error.js';

export class InvalidLevelNumberError extends DomainError {
  constructor(value: number) {
    super('INVALID_LEVEL_NUMBER', 'validation', `${String(value)} is not a valid level number.`);
  }
}

/**
 * The number of a level inside its game: a whole number from 1 up.
 * Value object: immutable and compared by value.
 */
export class LevelNumber {
  private constructor(private readonly value: number) {}

  static of(value: number): LevelNumber {
    if (!Number.isInteger(value) || value < 1) {
      throw new InvalidLevelNumberError(value);
    }
    return new LevelNumber(value);
  }

  /** Whether this level comes right after the first `count` levels, so adding it leaves no gap. */
  isNextAfter(count: number): boolean {
    return this.value === count + 1;
  }

  equals(other: LevelNumber): boolean {
    return this.value === other.value;
  }

  toNumber(): number {
    return this.value;
  }
}
