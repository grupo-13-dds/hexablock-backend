import { DomainError } from '../shared/domain-error.js';
import type { GameId } from '../shared/game-id.js';
import { type GameVariant, InvalidGameVariantError } from './game-variant.js';

export class UnknownGameError extends DomainError {
  constructor(gameId: GameId) {
    super('UNKNOWN_GAME', 'not-found', `There is no game "${gameId.toString()}".`);
  }
}

/**
 * The registered games. Finding a game by its id is the only place where a `gameId` picks behavior:
 * nobody else branches on it (AGENTS.md rule 3).
 * Domain service: no state beyond the list it was given.
 */
export class GameCatalog {
  private readonly variants: ReadonlyMap<string, GameVariant>;

  constructor(variants: readonly GameVariant[]) {
    const byId = new Map<string, GameVariant>();
    for (const variant of variants) {
      const key = variant.id.toString();
      if (byId.has(key)) throw new InvalidGameVariantError(`"${key}" is registered twice`);
      byId.set(key, variant);
    }
    this.variants = byId;
  }

  /** The game with `gameId`; throws `UnknownGameError` when none is registered. */
  find(gameId: GameId): GameVariant {
    const variant = this.variants.get(gameId.toString());
    if (variant === undefined) throw new UnknownGameError(gameId);
    return variant;
  }

  all(): readonly GameVariant[] {
    return [...this.variants.values()];
  }
}
