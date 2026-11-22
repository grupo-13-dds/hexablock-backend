import type { ILevelContentPolicy } from '../../domain/levels/i-level-content-policy.js';
import type { LevelDefinition } from '../../domain/levels/level-definition.js';
import type { GameId } from '../../domain/shared/game-id.js';

/**
 * Where the levels of each game are kept, one level at a time.
 * Two admins saving at once could pick the same order or revision, so an implementation must keep
 * `(gameId, levelId)`, `(gameId, order)` and `(gameId, revision)` unique (for example with database
 * constraints or a transaction), and reject the second save with `LevelConflictError`.
 */
export interface ILevelRepository {
  /** Every level of `gameId`, in order; `policy` turns each stored content back into the game's type. */
  findByGame(gameId: GameId, policy: ILevelContentPolicy): Promise<readonly LevelDefinition[]>;
  /** The revision the next change of `gameId` gets: one more than the highest so far, 1 for the first. */
  nextRevision(gameId: GameId): Promise<number>;
  save(level: LevelDefinition): Promise<void>;
}
