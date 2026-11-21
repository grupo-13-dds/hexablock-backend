import { DomainError } from '../shared/domain-error.js';
import type { ILevelContent } from './i-level-content.js';
import type { ILevelContentPolicy } from './i-level-content-policy.js';

export class GameHasNoLevelsError extends DomainError {
  constructor() {
    super('GAME_HAS_NO_LEVELS', 'unsupported', 'This game has no levels.');
  }
}

/**
 * The content policy of a game without levels, such as Hexa Lines: it rejects every level.
 * Strategy pattern: a concrete strategy of `ILevelContentPolicy`.
 */
export class NoLevelsPolicy implements ILevelContentPolicy {
  supportsLevels(): boolean {
    return false;
  }

  parse(): ILevelContent {
    throw new GameHasNoLevelsError();
  }
}
