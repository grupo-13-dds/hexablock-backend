import { expect } from 'vitest';

import type { IProgressModel } from '../../src/domain/progress/i-progress-model.js';
import { Mark } from '../../src/domain/progress/mark.js';
import type { MetricValues } from '../../src/domain/progress/metric-name.js';
import {
  Progress,
  type ProgressSnapshot,
  type StageMark,
} from '../../src/domain/progress/progress.js';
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
 * restored and fed marks: the tests talk about games, levels and marks. `given...` only notes the
 * scene, so the order of the `given...` calls does not matter; `when...` builds it, runs one request
 * and keeps the answer or the error; `then...` checks them. Every method returns `this`.
 */
export class KeepTheBestTestApi {
  private readonly catalog = GameCatalogMother.registered();
  private gameId = 'fit';
  private earlier: (readonly SentMark[])[] = [];
  /** The progresses the request left: one, or one per order in which the marks arrived. */
  private outcomes: readonly Progress[] = [];
  private before: ProgressSnapshot | null = null;
  private improved: readonly Stage[] | null = null;
  private restored: Progress | null = null;
  private readonly failure = new Failure();

  /** One of the registered games, by its id. Defaults to 'fit'. */
  givenTheGame(gameId: string): this {
    this.gameId = gameId;
    return this;
  }

  /** The player made these marks on Monday, sent together. */
  givenThePlayerFinished(...marks: readonly SentMark[]): this {
    this.earlier.push(marks);
    return this;
  }

  /** The player sends these marks on Tuesday, together. */
  whenThePlayerFinishes(...marks: readonly SentMark[]): this {
    const progress = this.scene();
    this.before = progress.toSnapshot();
    this.improved = this.failure.attemptNow(() =>
      progress.absorb(this.stageMarks(marks), this.model(), DAYS.tuesday),
    );
    return this;
  }

  /**
   * The same marks arrive one by one, in every possible order. Each order goes to its own copy of
   * the scene the `given...` calls describe.
   */
  whenTheSameMarksArriveInEveryOrder(...marks: readonly SentMark[]): this {
    this.before = this.built().toSnapshot();
    const outcomes = this.failure.attemptNow(() =>
      orders(marks).map((order) => {
        const progress = this.built();
        for (const mark of order) {
          progress.absorb(this.stageMarks([mark]), this.model(), DAYS.tuesday);
        }
        return progress;
      }),
    );
    this.outcomes = outcomes ?? [this.built()];
    return this;
  }

  /** The progress is saved and read back; `changes` alters the saved copy first. */
  whenTheProgressIsSavedAndRestored(changes: { readonly version?: number } = {}): this {
    const progress = this.scene();
    this.restored = this.failure.attemptNow(() =>
      Progress.restore({ ...progress.toSnapshot(), ...changes }),
    );
    return this;
  }

  /** A saved progress of this game is read back, as `saved` describes it. */
  whenASavedProgressIsRestored(saved: RestoredProgress): this {
    this.restored = this.failure.attemptNow(() =>
      ProgressMother.withBests(this.gameId, saved.bests ?? [], saved.version ?? 0),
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

  /** The best of one stage, in every progress the request left; `null` is the overall stage. */
  thenTheBestIs(levelId: string | null, metrics: MetricValues): this {
    for (const progress of this.outcomes) {
      expect(
        progress.bestAt(Stage.restore(levelId))?.mark.toValues(),
        `best of ${levelId ?? 'overall'}`,
      ).toEqual(metrics);
    }
    return this;
  }

  thenTheBestWasAchievedOn(levelId: string | null, day: Day): this {
    expect(this.progress().bestAt(Stage.restore(levelId))?.achievedAt()).toEqual(DAYS[day]);
    return this;
  }

  /** The stages the request improved, in order; `null` is the overall stage. */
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
    expect(this.progress().toSnapshot()).toEqual(this.before);
    return this;
  }

  /** The restored progress has the same bests and is the same progress (same player and game). */
  thenTheRestoredProgressIsTheSame(): this {
    const restored = this.restoredProgress();
    expect(restored.toSnapshot()).toEqual(this.progress().toSnapshot());
    expect(restored.equals(this.progress())).toBe(true);
    return this;
  }

  thenTheRestoredProgressIsNotTheOneOf(gameId: string): this {
    const other = Progress.start(ActorMother.player().playerId(), GameId.of(gameId));
    expect(this.restoredProgress().equals(other)).toBe(false);
    return this;
  }

  thenTheVersionIs(version: number): this {
    expect(this.progress().toSnapshot().version).toBe(version);
    return this;
  }

  thenTheRestoredVersionIs(version: number): this {
    expect(this.restoredProgress().toSnapshot().version).toBe(version);
    return this;
  }

  /** The scene the request runs on, kept as the only outcome. */
  private scene(): Progress {
    const progress = this.built();
    this.outcomes = [progress];
    return progress;
  }

  /** A new progress as the `given...` calls describe it: the game started, then Monday's marks. */
  private built(): Progress {
    const progress = this.started();
    for (const marks of this.earlier) {
      progress.absorb(this.stageMarks(marks), this.model(), DAYS.monday);
    }
    return progress;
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

  private progress(): Progress {
    const [progress] = this.outcomes;
    if (progress === undefined) throw new Error('No request ran: call a when... first');
    return progress;
  }

  private restoredProgress(): Progress {
    if (this.restored === null) {
      throw new Error(`Nothing was restored: ${this.failure.message ?? 'it never ran'}`);
    }
    return this.restored;
  }
}

/** Every order of `items`. */
function orders<TItem>(items: readonly TItem[]): (readonly TItem[])[] {
  if (items.length <= 1) return [items];
  return items.flatMap((item, index) =>
    orders([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]),
  );
}
