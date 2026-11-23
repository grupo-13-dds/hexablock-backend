import { DomainError } from '../shared/domain-error.js';
import { GameId } from '../shared/game-id.js';
import { LevelId } from '../shared/level-id.js';
import { LevelOrder } from '../shared/level-order.js';
import type { ILevelContent } from './i-level-content.js';
import type { ILevelContentPolicy } from './i-level-content-policy.js';
import type { JsonObject } from './json.js';

const MAX_TITLE_LENGTH = 60;
const MIN_DIFFICULTY = 1;
const MAX_DIFFICULTY = 5;

export class InvalidLevelError extends DomainError {
  constructor(reason: string) {
    super('INVALID_LEVEL', 'validation', `Invalid level: ${reason}.`);
  }
}

/** What an admin sends to create or change a level. */
export interface LevelDraft {
  readonly id: LevelId;
  readonly order: LevelOrder;
  readonly title: string;
  readonly difficulty: number;
  readonly published: boolean;
  readonly content: ILevelContent;
}

/** A flat copy of a level, for persistence. It holds no behavior. */
export interface LevelSnapshot {
  readonly gameId: string;
  readonly levelId: string;
  readonly order: number;
  readonly title: string;
  readonly difficulty: number;
  readonly published: boolean;
  readonly content: JsonObject;
  readonly revision: number;
  readonly updatedAt: Date;
}

/**
 * One level of a game, identified by its game and its id; its order places it among the others.
 * Rules it always keeps: a title of 1 to 60 characters, a difficulty from 1 to 5, a revision from 1 up,
 * and an id and order that never change.
 * Keeping orders without gaps and handing out the next revision are the job of whoever stores
 * the levels of a game, since one level cannot see the others.
 */
export class LevelDefinition {
  private constructor(
    private readonly gameId: GameId,
    private readonly id: LevelId,
    private readonly order: LevelOrder,
    private title: string,
    private difficulty: number,
    private published: boolean,
    private content: ILevelContent,
    private revision: number,
    private updatedAt: Date,
  ) {}

  static create(gameId: GameId, draft: LevelDraft, revision: number, now: Date): LevelDefinition {
    LevelDefinition.assertValid(draft, revision);
    return new LevelDefinition(
      gameId,
      draft.id,
      draft.order,
      draft.title.trim(),
      draft.difficulty,
      draft.published,
      draft.content,
      revision,
      new Date(now.getTime()),
    );
  }

  /** Rebuilds a level; `policy` turns the stored content back into the game's content type. */
  static restore(snapshot: LevelSnapshot, policy: ILevelContentPolicy): LevelDefinition {
    const draft: LevelDraft = {
      id: LevelId.of(snapshot.levelId),
      order: LevelOrder.of(snapshot.order),
      title: snapshot.title,
      difficulty: snapshot.difficulty,
      published: snapshot.published,
      content: policy.parse(snapshot.content),
    };
    return LevelDefinition.create(
      GameId.of(snapshot.gameId),
      draft,
      snapshot.revision,
      snapshot.updatedAt,
    );
  }

  /** Replaces the level's data with `draft` and stamps it with a new revision. */
  revise(draft: LevelDraft, revision: number, now: Date): void {
    if (!draft.id.equals(this.id)) {
      throw new InvalidLevelError('a level cannot change its id');
    }
    if (!draft.order.equals(this.order)) {
      throw new InvalidLevelError('a level cannot change its order');
    }
    LevelDefinition.assertValid(draft, revision);
    this.title = draft.title.trim();
    this.difficulty = draft.difficulty;
    this.published = draft.published;
    this.content = draft.content;
    this.revision = revision;
    this.updatedAt = new Date(now.getTime());
  }

  /** Whether the level changed after `revision`, so a client that has `revision` needs it. */
  wasChangedAfter(revision: number): boolean {
    return this.revision > revision;
  }

  toSnapshot(): LevelSnapshot {
    return {
      gameId: this.gameId.toString(),
      levelId: this.id.toString(),
      order: this.order.toNumber(),
      title: this.title,
      difficulty: this.difficulty,
      published: this.published,
      content: this.content.toJson(),
      revision: this.revision,
      updatedAt: new Date(this.updatedAt.getTime()),
    };
  }

  private static assertValid(draft: LevelDraft, revision: number): void {
    const title = draft.title.trim();
    if (title.length === 0 || title.length > MAX_TITLE_LENGTH) {
      throw new InvalidLevelError(
        `the title must have 1 to ${String(MAX_TITLE_LENGTH)} characters`,
      );
    }
    if (
      !Number.isInteger(draft.difficulty) ||
      draft.difficulty < MIN_DIFFICULTY ||
      draft.difficulty > MAX_DIFFICULTY
    ) {
      throw new InvalidLevelError(
        `the difficulty must be a whole number from ${String(MIN_DIFFICULTY)} to ${String(MAX_DIFFICULTY)}`,
      );
    }
    if (!Number.isInteger(revision) || revision < 1) {
      throw new InvalidLevelError('the revision must be a whole number from 1');
    }
  }
}
