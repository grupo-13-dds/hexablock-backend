import { describe, expect, it } from 'vitest';

import { RetryOnConflictUseCaseDecorator } from '../../../../src/application/aspects/retry-on-conflict.use-case-decorator.js';
import {
  ConcurrentUpdateError,
  NotAuthenticatedError,
} from '../../../../src/application/shared/application-error.js';
import type { IUseCase } from '../../../../src/application/shared/i-use-case.js';

/** Fails with the given errors, one per call, then answers 'done'. */
class FlakyUseCase implements IUseCase<string, string> {
  calls = 0;

  constructor(private readonly failures: readonly Error[]) {}

  execute(): Promise<string> {
    const failure = this.failures[this.calls];
    this.calls += 1;
    return failure === undefined ? Promise.resolve('done') : Promise.reject(failure);
  }
}

describe('RetryOnConflictUseCaseDecorator', () => {
  it('should_run_once_when_the_use_case_succeeds', async () => {
    // Arrange
    const inner = new FlakyUseCase([]);

    // Act
    const result = await new RetryOnConflictUseCaseDecorator(inner).execute('input');

    // Assert
    expect(result).toBe('done');
    expect(inner.calls).toBe(1);
  });

  it('should_run_again_when_another_save_came_first', async () => {
    // Arrange
    const inner = new FlakyUseCase([new ConcurrentUpdateError(), new ConcurrentUpdateError()]);

    // Act
    const result = await new RetryOnConflictUseCaseDecorator(inner).execute('input');

    // Assert
    expect(result).toBe('done');
    expect(inner.calls).toBe(3);
  });

  it('should_throw_the_conflict_when_every_attempt_loses', async () => {
    // Arrange
    const inner = new FlakyUseCase([
      new ConcurrentUpdateError(),
      new ConcurrentUpdateError(),
      new ConcurrentUpdateError(),
    ]);

    // Act + Assert
    await expect(
      new RetryOnConflictUseCaseDecorator(inner).execute('input'),
    ).rejects.toBeInstanceOf(ConcurrentUpdateError);
    expect(inner.calls).toBe(3);
  });

  it('should_not_retry_when_the_error_is_not_a_conflict', async () => {
    // Arrange
    const inner = new FlakyUseCase([new NotAuthenticatedError()]);

    // Act + Assert
    await expect(
      new RetryOnConflictUseCaseDecorator(inner).execute('input'),
    ).rejects.toBeInstanceOf(NotAuthenticatedError);
    expect(inner.calls).toBe(1);
  });
});
