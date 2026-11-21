import type { ILevelContent } from './i-level-content.js';
import type { JsonObject } from './json.js';

/**
 * How a game reads the game-specific section of a level.
 *
 * Strategy pattern: `LevelDefinition.restore()` and the use cases receive this interface, so each game validates
 * its own content without anyone asking which game it is.
 */
export interface ILevelContentPolicy {
  /** Whether the game has levels at all; Lines and Merge do not. */
  supportsLevels(): boolean;

  /** Turns raw JSON into content; throws a domain error when the game rejects it. */
  parse(raw: JsonObject): ILevelContent;
}
