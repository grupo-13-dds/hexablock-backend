import { DomainError } from './domain-error.js';

const GAME_ID_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const MAX_LENGTH = 32;

export class InvalidGameIdError extends DomainError {
  constructor(value: string) {
    super('INVALID_GAME_ID', 'validation', `"${value}" is not a valid game id.`);
  }
}

/**
 * The id of a game, such as `fit`, the same as the game client's: lowercase words joined by hyphens, at most 32 characters.
 * Immutable and compared by value.
 */
export class GameId {
  private constructor(private readonly value: string) {}

  static of(value: string): GameId {
    if (value.length > MAX_LENGTH || !GAME_ID_PATTERN.test(value)) {
      throw new InvalidGameIdError(value);
    }
    return new GameId(value);
  }

  equals(other: GameId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
