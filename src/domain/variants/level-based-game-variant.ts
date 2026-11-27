import type { ILevelContentPolicy } from '../levels/i-level-content-policy.js';
import type { IProgressModel } from '../progress/i-progress-model.js';
import type { GameId } from '../shared/game-id.js';
import { GameVariant } from './game-variant.js';

/**
 * A game with levels, such as Hexa Fit or Hexa Sort: a `GameVariant` that also knows how to read
 * the game-specific section of its levels. It can stand wherever a `GameVariant` is expected (LSP),
 * and only the use cases about levels ask for it, through `GameCatalog.findLevelBased()`.
 * Immutable.
 */
export class LevelBasedGameVariant extends GameVariant {
  constructor(
    id: GameId,
    displayName: string,
    progressModel: IProgressModel,
    readonly levelContent: ILevelContentPolicy,
  ) {
    super(id, displayName, progressModel);
  }
}
