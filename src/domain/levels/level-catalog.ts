import { DomainError } from '../shared/domain-error.js';
import { GameId } from '../shared/game-id.js';
import { LevelId } from '../shared/level-id.js';
import { LevelOrder } from '../shared/level-order.js';
import type { ILevelContentPolicy } from './i-level-content-policy.js';
import {
  InvalidLevelError,
  LevelDefinition,
  type LevelDraft,
  type LevelSnapshot,
} from './level-definition.js';

export class LevelOrderGapError extends DomainError {
  constructor(order: LevelOrder, count: number) {
    super(
      'LEVEL_ORDER_GAP',
      'validation',
      `A level in place ${String(order.toNumber())} would leave a gap: the game has ${String(count)} levels.`,
    );
  }
}

/** A flat copy of a catalog, for persistence (Memento). */
export interface LevelCatalogSnapshot {
  readonly gameId: string;
  readonly latestRevision: number;
  readonly levels: readonly LevelSnapshot[];
}

/**
 * The levels of one game. Entity, identified by its `GameId`.
 * Every change gets the next revision of the whole catalog, so a client that knows revision N
 * asks only for what changed after N.
 *
 * Rules it always keeps:
 * - level ids are unique;
 * - level orders have no gaps: 1, 2, 3...;
 * - `latestRevision` is the highest revision of any level (0 when there are none).
 */
export class LevelCatalog {
  private constructor(
    private readonly gameId: GameId,
    private readonly levels: LevelDefinition[],
    private latest: number,
  ) {}

  static empty(gameId: GameId): LevelCatalog {
    return new LevelCatalog(gameId, [], 0);
  }

  /** Rebuilds a catalog; `policy` turns each stored content back into the game's content type. */
  static restore(snapshot: LevelCatalogSnapshot, policy: ILevelContentPolicy): LevelCatalog {
    const ordered = [...snapshot.levels].sort((a, b) => a.order - b.order);
    if (new Set(ordered.map((level) => level.levelId)).size !== ordered.length) {
      throw new InvalidLevelError('two levels share an id');
    }
    const levels = ordered.map((level, index) => {
      const order = LevelOrder.of(level.order);
      if (!order.isNextAfter(index)) throw new LevelOrderGapError(order, index);
      const draft: LevelDraft = {
        ...level,
        id: LevelId.of(level.levelId),
        order,
        content: policy.parse(level.content),
      };
      return LevelDefinition.create(draft, level.revision, level.updatedAt);
    });
    const highest = ordered.reduce((max, level) => Math.max(max, level.revision), 0);
    if (snapshot.latestRevision !== highest) {
      throw new InvalidLevelError(
        `the latest revision is ${String(snapshot.latestRevision)} but the highest level revision is ${String(highest)}`,
      );
    }
    return new LevelCatalog(GameId.of(snapshot.gameId), levels, highest);
  }

  /**
   * Changes the level with the draft's id, or adds it when its order is the next one.
   * Either way the level gets the next revision. Returns a copy of the level as it is now:
   * the catalog's own levels never leave it, so only the catalog can change them.
   */
  upsert(draft: LevelDraft, now: Date): LevelSnapshot {
    const revision = this.latest + 1;
    const existing = this.levels.find((level) => level.hasId(draft.id));
    if (existing !== undefined) {
      existing.revise(draft, revision, now);
      this.latest = revision;
      return existing.toSnapshot();
    }
    if (!draft.order.isNextAfter(this.levels.length)) {
      throw new LevelOrderGapError(draft.order, this.levels.length);
    }
    const created = LevelDefinition.create(draft, revision, now);
    this.levels.push(created);
    this.latest = revision;
    return created.toSnapshot();
  }

  /** Copies of the levels that changed after `revision`, in level order. */
  changesSince(revision: number): readonly LevelSnapshot[] {
    return this.levels
      .filter((level) => level.wasChangedAfter(revision))
      .map((level) => level.toSnapshot());
  }

  latestRevision(): number {
    return this.latest;
  }

  toSnapshot(): LevelCatalogSnapshot {
    return {
      gameId: this.gameId.toString(),
      latestRevision: this.latest,
      levels: this.levels.map((level) => level.toSnapshot()),
    };
  }
}
