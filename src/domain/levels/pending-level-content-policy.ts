import type { ILevelContent } from './i-level-content.js';
import type { ILevelContentPolicy } from './i-level-content-policy.js';
import type { JsonObject } from './json.js';

/** Content kept exactly as it arrived, because its format is not defined yet. */
class UncheckedLevelContent implements ILevelContent {
  constructor(private readonly raw: JsonObject) {}

  /** A copy, so changing the returned JSON never changes the level. */
  toJson(): JsonObject {
    return structuredClone(this.raw);
  }
}

/**
 * TEMPORARY. The content policy of a game whose level format is not agreed with the client yet
 * (decision D-15, question Q-4 of the game repository). It accepts any JSON object and keeps it as is.
 * Replace it with the game's own policy once the format is defined.
 *
 * Strategy pattern: a concrete strategy of `ILevelContentPolicy`.
 */
export class PendingLevelContentPolicy implements ILevelContentPolicy {
  supportsLevels(): boolean {
    return true;
  }

  parse(raw: JsonObject): ILevelContent {
    return new UncheckedLevelContent(structuredClone(raw));
  }
}
