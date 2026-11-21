import type { JsonObject } from './json.js';

/** The part of a level that is specific to its game (assignment §5.2: one schema, one section per game). */
export interface ILevelContent {
  /** The content as JSON, in the same format the client loads. */
  toJson(): JsonObject;
}
