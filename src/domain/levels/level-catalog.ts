import { DomainError } from '../shared/domain-error.js';
import { GameId } from '../shared/game-id.js';
import { LevelNumber } from '../shared/level-number.js';
import type { ILevelContentPolicy } from './i-level-content-policy.js';
import {
  InvalidLevelError,
  LevelDefinition,
  type LevelDraft,
  type LevelSnapshot,
} from './level-definition.js';

export class LevelNumberGapError extends DomainError {
  constructor(number: LevelNumber, count: number) {
    super(
      'LEVEL_NUMBER_GAP',
      'validation',
      `Level ${String(number.toNumber())} would leave a gap: the game has ${String(count)} levels.`,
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
 * The levels of one game. Aggregate root, identified by its `GameId`.
 * Every change gets the next revision of the whole catalog, so a client that knows revision N
 * asks only for what changed after N (decision D-14).
 *
 * Invariants:
 * - level numbers are unique and have no gaps: 1, 2, 3...;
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
    const ordered = [...snapshot.levels].sort((a, b) => a.number - b.number);
    const levels = ordered.map((level, index) => {
      const number = LevelNumber.of(level.number);
      if (!number.isNextAfter(index)) throw new LevelNumberGapError(number, index);
      const draft: LevelDraft = { ...level, number, content: policy.parse(level.content) };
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
   * Changes the level with the draft's number, or adds it when it is the next number.
   * Either way the level gets the next revision. Returns a copy of the level as it is now:
   * the catalog's own levels never leave it, so only the catalog can change them.
   */
  upsert(draft: LevelDraft, now: Date): LevelSnapshot {
    const revision = this.latest + 1;
    const existing = this.levels.find((level) => level.hasNumber(draft.number));
    if (existing !== undefined) {
      existing.revise(draft, revision, now);
      this.latest = revision;
      return existing.toSnapshot();
    }
    if (!draft.number.isNextAfter(this.levels.length)) {
      throw new LevelNumberGapError(draft.number, this.levels.length);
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
