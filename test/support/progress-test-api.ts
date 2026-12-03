import { expect } from 'vitest';

import type { ProgressView } from '../../src/application/progress/progress.view.js';
import { GetProgressUseCase } from '../../src/application/progress/get-progress.use-case.js';
import { SyncProgressUseCase } from '../../src/application/progress/sync-progress.use-case.js';
import type { Actor } from '../../src/application/shared/actor.js';
import type { MetricValues } from '../../src/domain/progress/metric-name.js';
import type { Progress } from '../../src/domain/progress/progress.js';
import type { GameCatalog } from '../../src/domain/variants/game-catalog.js';
import { FixedClock } from '../fakes/fake-services.js';
import { InMemoryProgressRepository } from '../fakes/in-memory-repositories.js';
import { ActorMother } from './actor-mother.js';
import { GameCatalogMother } from './game-catalog-mother.js';

/** One mark as the game client sends it: no `levelId` for a game without levels. */
export interface SentMark {
  readonly levelId?: string;
  readonly metrics: MetricValues;
}

type ErrorType = new (...args: never[]) => Error;

/**
 * Testing API for syncing and reading progress (SyncProgressUseCase, GetProgressUseCase).
 * It is the only place that knows how those use cases are built: a new constructor dependency
 * changes this file, not the tests. `given...` sets the scene, `when...` runs one request and keeps
 * its answer or its error, `then...` checks them. Every method but `when...` returns `this`.
 */
export class ProgressTestApi {
  private readonly progresses = new InMemoryProgressRepository();
  private readonly clock = new FixedClock(new Date('2026-11-21T12:00:00Z'));
  private catalog = GameCatalogMother.registered();
  private actor: Actor = ActorMother.player();
  private answer: ProgressView | null = null;
  private failure: Error | null = null;

  givenTheGamesAre(catalog: GameCatalog): this {
    this.catalog = catalog;
    return this;
  }

  givenAnAnonymousVisitor(): this {
    this.actor = ActorMother.anonymous();
    return this;
  }

  /** A progress already saved, as if an earlier sync had saved it. */
  givenProgress(progress: Progress): this {
    this.progresses.seed(progress);
    return this;
  }

  async whenThePlayerSyncs(gameId: string, ...marks: readonly SentMark[]): Promise<this> {
    const sync = new SyncProgressUseCase(this.progresses, this.catalog, this.clock);
    return this.run(() =>
      sync.execute({
        actor: this.actor,
        gameId,
        marks: marks.map((mark) => ({ levelId: mark.levelId ?? null, metrics: mark.metrics })),
      }),
    );
  }

  async whenThePlayerAsksForTheirProgress(gameId: string): Promise<this> {
    const get = new GetProgressUseCase(this.progresses, this.catalog);
    return this.run(() => get.execute({ actor: this.actor, gameId }));
  }

  /** The best of one stage in the answer; `levelId` is `null` for the overall stage. */
  thenTheBestIs(levelId: string | null, metrics: MetricValues): this {
    const best = this.answered().bests.find((item) => item.levelId === levelId);
    expect(best?.metrics, `best of ${levelId ?? 'overall'}`).toEqual(metrics);
    return this;
  }

  thenThereAreNoBests(): this {
    expect(this.answered().bests).toEqual([]);
    return this;
  }

  /** The stages the answer reports as improved, in order; `null` is the overall stage. */
  thenTheImprovedStagesAre(...levelIds: readonly (string | null)[]): this {
    expect(this.answered().improved).toEqual(levelIds);
    return this;
  }

  thenNothingImproved(): this {
    return this.thenTheImprovedStagesAre();
  }

  thenItFailsWith(errorType: ErrorType): this {
    expect(this.failure).toBeInstanceOf(errorType);
    return this;
  }

  thenNothingWasSaved(): this {
    expect(this.progresses.saveCount()).toBe(0);
    return this;
  }

  private async run(request: () => Promise<ProgressView>): Promise<this> {
    try {
      this.answer = await request();
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      this.failure = error;
    }
    return this;
  }

  private answered(): ProgressView {
    if (this.answer === null) {
      throw new Error(`The request gave no answer: ${this.failure?.message ?? 'it never ran'}`);
    }
    return this.answer;
  }
}
