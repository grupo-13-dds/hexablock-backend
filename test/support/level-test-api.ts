import { expect } from 'vitest';

import { LevelDefinition, type LevelSnapshot } from '../../src/domain/levels/level-definition.js';
import { FitLevelContentPolicy } from '../../src/domain/variants/fit/fit-level-content-policy.js';
import { type ErrorType, Failure } from './failure.js';
import { type FitLevelChanges, LevelMother } from './level-mother.js';

/** What a test may give a Fit level: the Mother's changes, plus its place. */
export interface FitLevelValues extends FitLevelChanges {
  /** Defaults to 1. */
  readonly order?: number;
}

/** The parts of a level a test checks; `changedOn` is the day of its last change. */
export interface ExpectedLevel {
  readonly gameId?: string;
  readonly levelId?: string;
  readonly order?: number;
  readonly title?: string;
  readonly difficulty?: number;
  readonly revision?: number;
  readonly changedOn?: 'monday' | 'tuesday';
}

/** A level the Mother saves is last changed on Monday; a revision in a test happens on Tuesday. */
const DAYS = {
  monday: new Date('2026-11-09T10:00:00Z'),
  tuesday: new Date('2026-11-10T10:00:00Z'),
} as const;

/**
 * Testing API for what makes a level valid (`LevelDefinition`): creating, revising and restoring a
 * Fit level. It is the only place that knows how a level and its draft are built. `given...` only
 * notes the scene; `when...` builds it, runs one request and keeps the level, the answer or the
 * error; `then...` checks them. Every method returns `this`.
 */
export class LevelTestApi {
  private saved: FitLevelValues = {};
  private level: LevelDefinition | null = null;
  private restored: LevelDefinition | null = null;
  private changed: boolean | null = null;
  private readonly failure = new Failure();

  /** A Fit level already saved on Monday, with these values. */
  givenALevel(values: FitLevelValues = {}): this {
    this.saved = values;
    return this;
  }

  whenALevelIsCreated(values: FitLevelValues = {}): this {
    this.level = this.failure.attemptNow(() => LevelMother.fit(values.order ?? 1, values));
    return this;
  }

  /** An admin saves the level again on Tuesday; what `values` leaves out stays as it was. */
  whenTheLevelIsRevisedWith(values: FitLevelValues & { readonly revision: number }): this {
    const level = this.scene();
    const current = level.toSnapshot();
    this.failure.attemptNow(() => {
      const draft = LevelMother.fitDraft(values.order ?? current.order, {
        levelId: current.levelId,
        title: current.title,
        difficulty: current.difficulty,
        ...values,
      });
      level.revise(draft, values.revision, DAYS.tuesday);
    });
    return this;
  }

  /** Someone changes the copy of the level they were given. */
  whenACopyOfTheLevelIsModified(): this {
    Object.assign(this.scene().toSnapshot().content, { figure: 'tampered' });
    return this;
  }

  whenTheLevelIsSavedAndRestored(): this {
    const snapshot = this.scene().toSnapshot();
    this.restored = this.failure.attemptNow(() =>
      LevelDefinition.restore(snapshot, new FitLevelContentPolicy()),
    );
    return this;
  }

  /** Someone who saw the level at `revision` asks whether it changed since. */
  whenAskedWhetherItChangedAfter(revision: number): this {
    this.changed = this.scene().wasChangedAfter(revision);
    return this;
  }

  thenTheLevelIs(expected: ExpectedLevel): this {
    const { changedOn, ...rest } = expected;
    expect(this.snapshot()).toMatchObject({
      ...rest,
      ...(changedOn === undefined ? {} : { updatedAt: DAYS[changedOn] }),
    });
    return this;
  }

  thenItsContentIs(content: LevelSnapshot['content']): this {
    expect(this.snapshot().content).toEqual(content);
    return this;
  }

  thenItChanged(): this {
    expect(this.changed).toBe(true);
    return this;
  }

  thenItDidNotChange(): this {
    expect(this.changed).toBe(false);
    return this;
  }

  thenTheRestoredLevelIsTheSame(): this {
    if (this.restored === null) {
      throw new Error(`Nothing was restored: ${this.failure.message ?? 'it never ran'}`);
    }
    expect(this.restored.toSnapshot()).toEqual(this.snapshot());
    return this;
  }

  thenItFailsWith(errorType: ErrorType): this {
    this.failure.expectToBeA(errorType);
    return this;
  }

  /** The level the `given...` describes, built once. */
  private scene(): LevelDefinition {
    this.level ??= LevelMother.fit(this.saved.order ?? 1, this.saved);
    return this.level;
  }

  private snapshot(): LevelSnapshot {
    if (this.level === null) {
      throw new Error(`There is no level: ${this.failure.message ?? 'none was created'}`);
    }
    return this.level.toSnapshot();
  }
}
