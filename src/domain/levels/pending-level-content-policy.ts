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
 * The content policy of a game with no level format to check; today only Hexa Sort, out of scope
 * since 2026-12-08. It accepts any JSON object and keeps it as is.
 *
 * Strategy pattern: a concrete strategy of `ILevelContentPolicy`.
 */
export class PendingLevelContentPolicy implements ILevelContentPolicy {
  parse(raw: JsonObject): ILevelContent {
    return new UncheckedLevelContent(structuredClone(raw));
  }
}
