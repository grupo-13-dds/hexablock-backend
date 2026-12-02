import { expect } from 'vitest';

import { AuthorizationUseCaseDecorator } from '../../src/application/aspects/authorization.use-case-decorator.js';
import { LoggingUseCaseDecorator } from '../../src/application/aspects/logging.use-case-decorator.js';
import { RetryOnConflictUseCaseDecorator } from '../../src/application/aspects/retry-on-conflict.use-case-decorator.js';
import type { Actor } from '../../src/application/shared/actor.js';
import type { IActorRequest } from '../../src/application/shared/i-actor-request.js';
import type { IUseCase } from '../../src/application/shared/i-use-case.js';
import { FixedClock, type LogEntry, SpyLogger } from '../fakes/fake-services.js';
import { FakeUseCase } from '../fakes/fake-use-case.js';
import { ActorMother } from './actor-mother.js';

/** One aspect around the use case. */
export type Aspect = 'logging' | 'retry' | 'requires-player' | 'requires-admin';

type ErrorType = new (...args: never[]) => Error;

/** The name the logging aspect gives the wrapped use case. */
export const USE_CASE_NAME = 'TestUseCase';

/**
 * Testing API for the aspects (authorization, logging, retry on conflict).
 * It is the only place that knows how the decorators are built and stacked. `given...` sets who
 * calls and how the wrapped use case behaves, `when...` runs it through a chain of aspects,
 * `then...` checks the answer, the calls and the log.
 */
export class AspectsTestApi {
  private readonly clock = new FixedClock(new Date('2026-11-21T10:00:00Z'));
  private readonly logger = new SpyLogger();
  private actor: Actor = ActorMother.player();
  private failures: readonly Error[] = [];
  private inner = new FakeUseCase(this.clock);
  private answer: string | null = null;
  private failure: Error | null = null;

  givenTheActor(actor: Actor): this {
    this.actor = actor;
    return this;
  }

  /** The wrapped use case fails with these errors, one per call, then answers 'done'. */
  givenTheUseCaseFailsWith(...failures: readonly Error[]): this {
    this.failures = failures;
    return this;
  }

  /** Runs the use case through `aspects`, the outermost first. */
  async whenItRunsThrough(...aspects: readonly Aspect[]): Promise<this> {
    this.inner = new FakeUseCase(this.clock, this.failures);
    const chain = [...aspects]
      .reverse()
      .reduce<IUseCase<IActorRequest, string>>(
        (wrapped, aspect) => this.wrap(wrapped, aspect),
        this.inner,
      );
    try {
      this.answer = await chain.execute({ actor: this.actor });
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      this.failure = error;
    }
    return this;
  }

  thenTheAnswerIs(expected: string): this {
    expect(this.answer, this.failure?.message).toBe(expected);
    return this;
  }

  thenTheUseCaseRan(times: number): this {
    expect(this.inner.calls).toBe(times);
    return this;
  }

  thenItFailsWith(errorType: ErrorType): this {
    expect(this.failure).toBeInstanceOf(errorType);
    return this;
  }

  /** The caller gets the very error the use case threw, not a copy. */
  thenItPassesOnTheError(error: Error): this {
    expect(this.failure).toBe(error);
    return this;
  }

  /** The log has exactly these entries, each with at least the given fields. */
  thenTheLogIs(...entries: readonly Partial<LogEntry>[]): this {
    expect(this.logger.entries).toMatchObject(entries);
    return this;
  }

  private wrap(
    inner: IUseCase<IActorRequest, string>,
    aspect: Aspect,
  ): IUseCase<IActorRequest, string> {
    switch (aspect) {
      case 'logging':
        return new LoggingUseCaseDecorator(inner, USE_CASE_NAME, this.logger, this.clock);
      case 'retry':
        return new RetryOnConflictUseCaseDecorator(inner);
      case 'requires-player':
        return new AuthorizationUseCaseDecorator(inner, 'PLAYER');
      case 'requires-admin':
        return new AuthorizationUseCaseDecorator(inner, 'ADMIN');
    }
  }
}
