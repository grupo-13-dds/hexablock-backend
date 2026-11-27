import { DomainError } from '../shared/domain-error.js';
import type { GameId } from '../shared/game-id.js';
import { type GameVariant, InvalidGameVariantError } from './game-variant.js';
import { LevelBasedGameVariant } from './level-based-game-variant.js';

export class UnknownGameError extends DomainError {
  constructor(gameId: GameId) {
    super('UNKNOWN_GAME', 'not-found', `There is no game "${gameId.toString()}".`);
  }
}

/** The game exists but has no levels, such as Hexa Lines asked for its levels. */
export class GameHasNoLevelsError extends DomainError {
  constructor() {
    super('GAME_HAS_NO_LEVELS', 'unsupported', 'This game has no levels.');
  }
}

/** The games to register, apart by whether they have levels, so nobody has to ask a game later. */
export interface GameVariantLists {
  readonly withoutLevels: readonly GameVariant[];
  readonly withLevels: readonly LevelBasedGameVariant[];
}

/**
 * The registered games. Finding a game by its id is the only place where a `gameId` picks behavior:
 * nobody else branches on it (AGENTS.md rule 3).
 * No state beyond the lists it was given.
 */
export class GameCatalog {
  private readonly variants: ReadonlyMap<string, GameVariant>;
  private readonly levelBased: ReadonlyMap<string, LevelBasedGameVariant>;

  constructor(lists: GameVariantLists) {
    const byId = new Map<string, GameVariant>();
    // TypeScript accepts a game with levels in `withoutLevels`, since it is a GameVariant too; there
    // its levels would answer GAME_HAS_NO_LEVELS, so the catalog refuses it when it is built.
    for (const variant of lists.withoutLevels) {
      if (variant instanceof LevelBasedGameVariant) {
        throw new InvalidGameVariantError(
          `"${variant.id.toString()}" has levels: put it in withLevels`,
        );
      }
    }
    for (const variant of [...lists.withoutLevels, ...lists.withLevels]) {
      const key = variant.id.toString();
      if (byId.has(key)) throw new InvalidGameVariantError(`"${key}" is registered twice`);
      byId.set(key, variant);
    }
    this.variants = byId;
    this.levelBased = new Map(lists.withLevels.map((variant) => [variant.id.toString(), variant]));
  }

  /** The game with `gameId`; throws `UnknownGameError` when none is registered. */
  find(gameId: GameId): GameVariant {
    const variant = this.variants.get(gameId.toString());
    if (variant === undefined) throw new UnknownGameError(gameId);
    return variant;
  }

  /**
   * The game with `gameId`, with its level content policy. Throws `UnknownGameError` when no game has
   * that id, and `GameHasNoLevelsError` when the game exists but has no levels.
   */
  findLevelBased(gameId: GameId): LevelBasedGameVariant {
    const variant = this.find(gameId);
    const levelBased = this.levelBased.get(variant.id.toString());
    if (levelBased === undefined) throw new GameHasNoLevelsError();
    return levelBased;
  }

  all(): readonly GameVariant[] {
    return [...this.variants.values()];
  }
}
