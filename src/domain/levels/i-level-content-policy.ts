import type { ILevelContent } from './i-level-content.js';
import type { JsonObject } from './json.js';

/**
 * How a game with levels reads the game-specific section of a level. Only games with levels have one
 * (`LevelBasedGameVariant`); a game without levels has no policy at all, so no policy ever has to refuse a level.
 *
 * Strategy pattern: `LevelDefinition.restore()` and the use cases receive this interface, so each game validates
 * its own content without anyone asking which game it is.
 */
export interface ILevelContentPolicy {
  /** Turns raw JSON into content; throws a domain error when the content breaks the game's format. */
  parse(raw: JsonObject): ILevelContent;
}
