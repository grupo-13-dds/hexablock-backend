import { expect } from 'vitest';

import type { IProgressModel } from '../../src/domain/progress/i-progress-model.js';
import { Mark } from '../../src/domain/progress/mark.js';
import type { MetricValues } from '../../src/domain/progress/metric-name.js';
import { Progress, type StageMark } from '../../src/domain/progress/progress.js';
import { Stage } from '../../src/domain/progress/stage.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { ActorMother } from './actor-mother.js';
import { type ErrorType, Failure } from './failure.js';
import { GameCatalogMother, type TestGameDefinition } from './game-catalog-mother.js';
import { type SavedBest, ProgressMother } from './progress-mother.js';
import { type LevelStarsDefinition, ProgressModelMother } from './progress-model-mother.js';
import type { SentMark } from './progress-test-api.js';

/** The days a test talks about: what happened before (`given`) is Monday, the request is Tuesday. */
export type Day = 'monday' | 'tuesday';

const DAYS: Readonly<Record<Day, Date>> = {
  monday: new Date('2026-11-09T10:00:00Z'),
  tuesday: new Date('2026-11-10T10:00:00Z'),
};

/** What a test may change in a restored progress; the rest is a progress never saved. */
export interface RestoredProgress {
  readonly bests?: readonly SavedBest[];
  readonly version?: number;
}

/**
 * Testing API for how a player's progress keeps the best mark per stage (`Progress` and the
 * progress model of each game). It is the only place that knows how a progress is started,
 * restored and fed marks: the tests talk about games, levels and marks. `given...` and `when...`
 * return `this`; `when...` keeps the answer or the error, `then...` checks them.
 */
export class KeepTheBestTestApi {
  private readonly catalog = GameCatalogMother.registered();
  private gameId = 'fit';
  private progress = this.started();
  private before = this.progress.toSnapshot();
  private improved: readonly Stage[] | null = null;
  private restored: Progress | null = null;
  private readonly failure = new Failure();

  /** One of the registered games, by its id. */
  givenTheGame(gameId: string): this {
    this.gameId = gameId;
    this.progress = this.started();
    return this;
  }

  /** The player made these marks on Monday, sent together. */
  givenThePlayerFinished(...marks: readonly SentMark[]): this {
    this.progress.absorb(this.stageMarks(marks), this.model(), DAYS.monday);
    return this;
  }

  /** The player sends these marks on Tuesday, together. */
  whenThePlayerFinishes(...marks: readonly SentMark[]): this {
    this.before = this.progress.toSnapshot();
    this.improved = this.failure.attemptNow(() =>
      this.progress.absorb(this.stageMarks(marks), this.model(), DAYS.tuesday),
    );
    return this;
  }

  /** The player sends these marks one by one, in this order. */
  whenThePlayerFinishesOneByOne(...marks: readonly SentMark[]): this {
    for (const mark of marks) this.whenThePlayerFinishes(mark);
    return this;
  }

  /** The progress is saved and read back; `changes` alters the saved copy first. */
  whenTheProgressIsSavedAndRestored(changes: { readonly version?: number } = {}): this {
    this.restored = this.failure.attemptNow(() =>
      Progress.restore({ ...this.progress.toSnapshot(), ...changes }),
    );
    return this;
  }

  /** A saved progress of this game is read back, as `saved` describes it. */
  whenASavedProgressIsRestored(saved: RestoredProgress): this {
    this.restored = this.failure.attemptNow(() =>
      ProgressMother.withBests(
        this.gameId,
        saved.bests ?? [],
        saved.version ?? this.progress.toSnapshot().version,
      ),
    );
    return this;
  }

  /** A test game without levels is defined as `definition`. */
  whenAHighScoreGameIsDefinedAs(definition: TestGameDefinition): this {
    this.failure.attemptNow(() => GameCatalogMother.withTestPuzzle(definition));
    return this;
  }

  /** A "levels with stars" model is defined as `definition`. */
  whenALevelStarsModelIsDefinedAs(definition: LevelStarsDefinition): this {
    this.failure.attemptNow(() => ProgressModelMother.levelStars(definition));
    return this;
  }

  /** The best of one stage; `levelId` is `null` for the overall stage. */
  thenTheBestIs(levelId: string | null, metrics: MetricValues): this {
    expect(this.bestAt(levelId)?.mark.toValues(), `best of ${levelId ?? 'overall'}`).toEqual(
      metrics,
    );
    return this;
  }

  thenTheBestWasAchievedOn(levelId: string | null, day: Day): this {
    expect(this.bestAt(levelId)?.achievedAt()).toEqual(DAYS[day]);
    return this;
  }

  /** The stages the last request improved, in order; `null` is the overall stage. */
  thenTheImprovedStagesAre(...levelIds: readonly (string | null)[]): this {
    expect(this.improved?.map((stage) => stage.toSnapshot())).toEqual(levelIds);
    return this;
  }

  thenNothingImproved(): this {
    return this.thenTheImprovedStagesAre();
  }

  thenItFailsWith(errorType: ErrorType): this {
    this.failure.expectToBeA(errorType);
    return this;
  }

  /** The failed request left the progress as it was. */
  thenNothingChanged(): this {
    expect(this.progress.toSnapshot()).toEqual(this.before);
    return this;
  }

  /** The restored progress has the same bests and is the same progress (same player and game). */
  thenTheRestoredProgressIsTheSame(): this {
    const restored = this.restoredProgress();
    expect(restored.toSnapshot()).toEqual(this.progress.toSnapshot());
    expect(restored.equals(this.progress)).toBe(true);
    return this;
  }

  thenTheRestoredProgressIsNotTheOneOf(gameId: string): this {
    const other = Progress.start(ActorMother.player().playerId(), GameId.of(gameId));
    expect(this.restoredProgress().equals(other)).toBe(false);
    return this;
  }

  thenTheVersionIs(version: number): this {
    expect(this.progress.toSnapshot().version).toBe(version);
    return this;
  }

  thenTheRestoredVersionIs(version: number): this {
    expect(this.restoredProgress().toSnapshot().version).toBe(version);
    return this;
  }

  private started(): Progress {
    return Progress.start(ActorMother.player().playerId(), GameId.of(this.gameId));
  }

  private model(): IProgressModel {
    return this.catalog.find(GameId.of(this.gameId)).progressModel;
  }

  private stageMarks(marks: readonly SentMark[]): readonly StageMark[] {
    return marks.map((mark) => ({
      stage: Stage.restore(mark.levelId ?? null),
      mark: Mark.of(mark.metrics),
    }));
  }

  private bestAt(levelId: string | null): ReturnType<Progress['bestAt']> {
    return this.progress.bestAt(Stage.restore(levelId));
  }

  private restoredProgress(): Progress {
    if (this.restored === null) {
      throw new Error(`Nothing was restored: ${this.failure.message ?? 'it never ran'}`);
    }
    return this.restored;
  }
}
