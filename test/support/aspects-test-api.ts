import { expect } from 'vitest';

import { AuthorizationUseCaseDecorator } from '../../src/application/aspects/authorization.use-case-decorator.js';
import { LoggingUseCaseDecorator } from '../../src/application/aspects/logging.use-case-decorator.js';
import { RetryOnConflictUseCaseDecorator } from '../../src/application/aspects/retry-on-conflict.use-case-decorator.js';
import type { Actor } from '../../src/application/shared/actor.js';
import type { IActorRequest } from '../../src/application/shared/i-actor-request.js';
import {
  ConcurrentUpdateError,
  NotAuthenticatedError,
} from '../../src/application/shared/application-error.js';
import type { IUseCase } from '../../src/application/shared/i-use-case.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { UnknownGameError } from '../../src/domain/variants/game-catalog.js';
import { FixedClock, type LogEntry, SpyLogger } from '../fakes/fake-services.js';
import { FakeUseCase } from '../fakes/fake-use-case.js';
import { ActorMother } from './actor-mother.js';
import { type ErrorType, Failure } from './failure.js';

/** One aspect around the use case. */
export type Aspect = 'logging' | 'retry' | 'requires-player' | 'requires-admin';

/**
 * How the wrapped use case fails: another save came first (application), nobody is logged in
 * (application), the game does not exist (domain), or something nobody expected (a plain error).
 */
export type UseCaseFailure = 'conflict' | 'not-authenticated' | 'unknown-game' | 'unexpected';

function errorFor(failure: UseCaseFailure): Error {
  switch (failure) {
    case 'conflict':
      return new ConcurrentUpdateError();
    case 'not-authenticated':
      return new NotAuthenticatedError();
    case 'unknown-game':
      return new UnknownGameError(GameId.of('chess'));
    case 'unexpected':
      return new Error('disk full');
  }
}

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
  private failures: readonly UseCaseFailure[] = [];
  private errors: readonly Error[] = [];
  private inner = new FakeUseCase(this.clock);
  private answer: string | null = null;
  private readonly failure = new Failure();

  givenTheActor(actor: Actor): this {
    this.actor = actor;
    return this;
  }

  /** The wrapped use case fails in these ways, one per call, then answers 'done'. */
  givenTheUseCaseFailsWith(...failures: readonly UseCaseFailure[]): this {
    this.failures = failures;
    return this;
  }

  /** Runs the use case through `aspects`, the outermost first. */
  async whenItRunsThrough(...aspects: readonly Aspect[]): Promise<this> {
    this.errors = this.failures.map(errorFor);
    this.inner = new FakeUseCase(this.clock, this.errors);
    const chain = [...aspects]
      .reverse()
      .reduce<IUseCase<IActorRequest, string>>(
        (wrapped, aspect) => this.wrap(wrapped, aspect),
        this.inner,
      );
    this.answer = await this.failure.attempt(() => chain.execute({ actor: this.actor }));
    return this;
  }

  thenTheAnswerIs(expected: string): this {
    expect(this.answer, this.failure.message).toBe(expected);
    return this;
  }

  thenTheUseCaseRan(times: number): this {
    expect(this.inner.calls).toBe(times);
    return this;
  }

  thenItFailsWith(errorType: ErrorType): this {
    this.failure.expectToBeA(errorType);
    return this;
  }

  /** The caller gets the very error the use case last threw, not a copy. */
  thenItPassesOnTheError(): this {
    const thrown = this.errors[this.inner.calls - 1];
    if (thrown === undefined) throw new Error('The use case threw no error');
    this.failure.expectToBe(thrown);
    return this;
  }

  /** The log has exactly these entries, each with at least the given fields. */
  thenTheLogIs(...entries: readonly Partial<LogEntry>[]): this {
    expect(this.logger.entries).toMatchObject(entries);
    return this;
  }

  /** The actor is nobody: it is not authenticated and has neither a player id nor a role. */
  thenTheActorHasNoPlayer(): this {
    expect(this.actor.isAuthenticated()).toBe(false);
    const asked = new Failure();
    asked.attemptNow(() => this.actor.playerId());
    asked.expectToBeA(NotAuthenticatedError);
    asked.attemptNow(() => this.actor.playerRole());
    asked.expectToBeA(NotAuthenticatedError);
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
