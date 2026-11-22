import type { JsonObject } from '../../domain/levels/json.js';
import type { LevelSnapshot } from '../../domain/levels/level-definition.js';

/** One level, the same envelope for every game; `content` is the game's own section. Plain data. */
export interface LevelView {
  readonly gameId: string;
  readonly levelId: string;
  readonly order: number;
  readonly title: string;
  readonly difficulty: number;
  /** `false` tells the client to hide a level it already has. */
  readonly published: boolean;
  readonly revision: number;
  /** ISO 8601 time. */
  readonly updatedAt: string;
  readonly content: JsonObject;
}

/** The levels of a game that changed after a revision, and the newest revision to ask from next time. */
export interface LevelsView {
  readonly gameId: string;
  readonly latestRevision: number;
  readonly levels: readonly LevelView[];
}

export function toLevelView(snapshot: LevelSnapshot): LevelView {
  return {
    gameId: snapshot.gameId,
    levelId: snapshot.levelId,
    order: snapshot.order,
    title: snapshot.title,
    difficulty: snapshot.difficulty,
    published: snapshot.published,
    revision: snapshot.revision,
    updatedAt: snapshot.updatedAt.toISOString(),
    content: snapshot.content,
  };
}
