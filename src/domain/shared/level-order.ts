import { DomainError } from './domain-error.js';

export class InvalidLevelOrderError extends DomainError {
  constructor(value: number) {
    super('INVALID_LEVEL_ORDER', 'validation', `${String(value)} is not a valid level order.`);
  }
}

/**
 * The place of a level inside its game: a whole number from 1 up.
 * It sorts the levels and tells which one comes next, so a client can lock the ones ahead.
 * Immutable and compared by value.
 */
export class LevelOrder {
  private constructor(private readonly value: number) {}

  static of(value: number): LevelOrder {
    if (!Number.isInteger(value) || value < 1) {
      throw new InvalidLevelOrderError(value);
    }
    return new LevelOrder(value);
  }

  /** Whether this level comes right after the first `count` levels, so adding it leaves no gap. */
  isNextAfter(count: number): boolean {
    return this.value === count + 1;
  }

  equals(other: LevelOrder): boolean {
    return this.value === other.value;
  }

  toNumber(): number {
    return this.value;
  }
}
