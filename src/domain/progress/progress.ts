import { DomainError } from '../shared/domain-error.js';
import { GameId } from '../shared/game-id.js';
import { PlayerId } from '../shared/player-id.js';
import type { IProgressModel } from './i-progress-model.js';
import { Mark } from './mark.js';
import type { MetricValues } from './metric-name.js';
import { PersonalBest } from './personal-best.js';
import { Stage } from './stage.js';

export class InvalidProgressError extends DomainError {
  constructor(reason: string) {
    super('INVALID_PROGRESS', 'validation', `Invalid progress: ${reason}.`);
  }
}

/** A mark the client reports for one stage. */
export interface StageMark {
  readonly stage: Stage;
  readonly mark: Mark;
}

/** A flat copy of one personal best, for persistence. `level` is the level id, or `null` for the overall stage. */
export interface PersonalBestSnapshot {
  readonly level: string | null;
  readonly metrics: MetricValues;
  readonly achievedAt: Date;
}

/** A flat copy of a progress, for persistence. It holds no behavior. */
export interface ProgressSnapshot {
  readonly playerId: string;
  readonly gameId: string;
  readonly bests: readonly PersonalBestSnapshot[];
  /** How many times it was saved; 0 for a progress never saved. See `Progress.version`. */
  readonly version: number;
}

/**
 * What one player has achieved in one game: the best mark per stage.
 * Entity, identified by player + game (assignment §5.2: one entry per user and per game).
 *
 * Rules it always keeps:
 * - one best per stage;
 * - a best never gets worse: only a strictly better mark replaces it, whatever order the marks arrive in;
 * - every best was admitted by the game's progress model;
 * - when the model computes an overall mark, the overall best equals that computation.
 *
 * It also carries the version it was read with. It is no business rule: the repository compares it
 * on save to notice that another save of the same progress came first.
 */
export class Progress {
  private constructor(
    private readonly playerId: PlayerId,
    private readonly gameId: GameId,
    private readonly bests: Map<string, PersonalBest>,
    private readonly version: number,
  ) {}

  static start(playerId: PlayerId, gameId: GameId): Progress {
    return new Progress(playerId, gameId, new Map(), 0);
  }

  static restore(snapshot: ProgressSnapshot): Progress {
    if (!Number.isInteger(snapshot.version) || snapshot.version < 0) {
      throw new InvalidProgressError('the version must be a whole number from 0');
    }
    const bests = new Map<string, PersonalBest>();
    for (const best of snapshot.bests) {
      const stage = Stage.restore(best.level);
      if (bests.has(stage.key())) {
        throw new InvalidProgressError(`two bests for ${stage.key()}`);
      }
      bests.set(stage.key(), new PersonalBest(stage, Mark.of(best.metrics), best.achievedAt));
    }
    return new Progress(
      PlayerId.of(snapshot.playerId),
      GameId.of(snapshot.gameId),
      bests,
      snapshot.version,
    );
  }

  /**
   * Keeps every incoming mark that beats the current best of its stage, then recomputes the overall
   * mark when the model has one. All marks are checked first: if one is not admitted, nothing changes.
   * Returns the stages whose best improved, so the caller can tell the client what was new.
   */
  absorb(incoming: readonly StageMark[], model: IProgressModel, now: Date): readonly Stage[] {
    for (const { stage, mark } of incoming) model.assertAdmits(stage, mark);

    const improved = new Map<string, Stage>();
    for (const { stage, mark } of incoming) {
      const current = this.bests.get(stage.key());
      if (current === undefined || current.isBeatenBy(mark, model.rankingFor(stage))) {
        this.bests.set(stage.key(), new PersonalBest(stage, mark, now));
        improved.set(stage.key(), stage);
      }
    }

    const overall = Stage.overall();
    const levelBests = [...this.bests.values()].filter((best) => best.stage.isLevel());
    const summary = model.summarize(levelBests);
    const currentOverall = this.bests.get(overall.key());
    if (
      summary !== null &&
      (currentOverall === undefined || !currentOverall.mark.equals(summary))
    ) {
      this.bests.set(overall.key(), new PersonalBest(overall, summary, now));
      improved.set(overall.key(), overall);
    }

    return [...improved.values()];
  }

  /** The best mark in `stage`, or `null` when the player has none there yet. */
  bestAt(stage: Stage): PersonalBest | null {
    return this.bests.get(stage.key()) ?? null;
  }

  /** Two progresses are the same when they belong to the same player and game. */
  equals(other: Progress): boolean {
    return this.playerId.equals(other.playerId) && this.gameId.equals(other.gameId);
  }

  toSnapshot(): ProgressSnapshot {
    return {
      playerId: this.playerId.toString(),
      gameId: this.gameId.toString(),
      bests: [...this.bests.values()].map((best) => ({
        level: best.stage.toSnapshot(),
        metrics: best.mark.toValues(),
        achievedAt: best.achievedAt(),
      })),
      version: this.version,
    };
  }
}
