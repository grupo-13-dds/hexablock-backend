// Test double for the use case an aspect wraps.
import type { IActorRequest } from '../../src/application/shared/i-actor-request.js';
import type { IUseCase } from '../../src/application/shared/i-use-case.js';
import type { FixedClock } from './fake-services.js';

/**
 * Counts its calls and takes 25 ms on the fake clock each time. It fails with the given errors,
 * one per call, then answers 'done'.
 */
export class FakeUseCase implements IUseCase<IActorRequest, string> {
  calls = 0;

  constructor(
    private readonly clock: FixedClock,
    private readonly failures: readonly Error[] = [],
  ) {}

  execute(): Promise<string> {
    const failure = this.failures[this.calls];
    this.calls += 1;
    this.clock.advance(25);
    return failure === undefined ? Promise.resolve('done') : Promise.reject(failure);
  }
}
