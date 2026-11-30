import type { IProgressModel } from '../progress/i-progress-model.js';
import { DomainError } from '../shared/domain-error.js';
import type { GameId } from '../shared/game-id.js';

export class InvalidGameVariantError extends DomainError {
  constructor(reason: string) {
    super('INVALID_GAME_VARIANT', 'validation', `Invalid game variant: ${reason}.`);
  }
}

/**
 * Everything the backend needs to know about one game: its id, its name and how it keeps progress.
 * A game with levels is a `LevelBasedGameVariant`, which adds how it reads its levels.
 * It groups the game's strategies, so they always come as a coherent family.
 * Immutable.
 */
export class GameVariant {
  constructor(
    readonly id: GameId,
    readonly displayName: string,
    readonly progressModel: IProgressModel,
  ) {
    if (displayName.trim().length === 0) {
      throw new InvalidGameVariantError('the display name is empty');
    }
  }
}
