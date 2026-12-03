import { expect } from 'vitest';

import type { LevelsView, LevelView } from '../../src/application/levels/level.view.js';
import { ListLevelsUseCase } from '../../src/application/levels/list-levels.use-case.js';
import {
  UpsertLevelUseCase,
  type UpsertLevelInput,
} from '../../src/application/levels/upsert-level.use-case.js';
import type { LevelDefinition } from '../../src/domain/levels/level-definition.js';
import { FixedClock } from '../fakes/fake-services.js';
import { InMemoryLevelRepository } from '../fakes/in-memory-repositories.js';
import { ActorMother } from './actor-mother.js';
import { GameCatalogMother } from './game-catalog-mother.js';
import { LevelMother } from './level-mother.js';

/** What a test may change in the level an admin sends; the rest is a valid Fit level. */
export type SentLevelChanges = Partial<Omit<UpsertLevelInput, 'actor' | 'order'>>;

type ErrorType = new (...args: never[]) => Error;

/** When the admin's change is saved. */
const NOW = new Date('2026-11-21T12:00:00Z');

/**
 * Testing API for editing and listing levels (UpsertLevelUseCase, ListLevelsUseCase).
 * It is the only place that knows how those use cases are built. `given...` sets the scene,
 * `when...` runs one request and keeps its answer or its error, `then...` checks them.
 */
export class LevelsTestApi {
  private readonly levels = new InMemoryLevelRepository();
  private readonly catalog = GameCatalogMother.registered();
  private readonly clock = new FixedClock(NOW);
  private saved: LevelView | null = null;
  private listed: LevelsView | null = null;
  private failure: Error | null = null;

  /** Levels already saved, as if earlier requests had saved them. */
  givenTheLevels(...levels: readonly LevelDefinition[]): this {
    for (const level of levels) this.levels.seed(level);
    return this;
  }

  /** The admin sends Fit level `fit-<order>` in place `order`, with `changes` on top. */
  async whenTheAdminSavesLevel(order: number, changes: SentLevelChanges = {}): Promise<this> {
    const upsert = new UpsertLevelUseCase(this.levels, this.catalog, this.clock);
    this.saved = await this.attempt(() =>
      upsert.execute({
        actor: ActorMother.admin(),
        gameId: 'fit',
        levelId: `fit-${String(order)}`,
        order,
        title: `Level ${String(order)}`,
        difficulty: 1,
        published: true,
        content: LevelMother.fitContent(),
        ...changes,
      }),
    );
    return this;
  }

  async whenSomeoneListsTheLevels(gameId: string, sinceRevision: number): Promise<this> {
    const list = new ListLevelsUseCase(this.levels, this.catalog);
    this.listed = await this.attempt(() => list.execute({ gameId, sinceRevision }));
    return this;
  }

  /** The saved level in the answer has every field of `expected`. */
  thenTheSavedLevelIs(expected: Partial<LevelView>): this {
    expect(this.saved, this.failure?.message).toMatchObject(expected);
    return this;
  }

  thenTheSavedLevelWasChangedNow(): this {
    return this.thenTheSavedLevelIs({ updatedAt: NOW.toISOString() });
  }

  /** The listed levels, in order, as `[levelId, published]`. */
  thenTheListedLevelsAre(...expected: readonly (readonly [string, boolean])[]): this {
    const levels = this.answered().levels.map((level) => [level.levelId, level.published]);
    expect(levels).toEqual(expected);
    return this;
  }

  thenTheLatestRevisionIs(revision: number): this {
    expect(this.answered().latestRevision).toBe(revision);
    return this;
  }

  thenItFailsWith(errorType: ErrorType): this {
    expect(this.failure).toBeInstanceOf(errorType);
    return this;
  }

  thenNothingWasSaved(): this {
    expect(this.levels.saveCount()).toBe(0);
    return this;
  }

  private async attempt<T>(request: () => Promise<T>): Promise<T | null> {
    try {
      return await request();
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      this.failure = error;
      return null;
    }
  }

  private answered(): LevelsView {
    if (this.listed === null) {
      throw new Error(`The list gave no answer: ${this.failure?.message ?? 'it never ran'}`);
    }
    return this.listed;
  }
}
