import { ConcurrentUpdateError } from '../shared/application-error.js';
import type { IUseCase } from '../shared/i-use-case.js';

/** Runs in total, the first one included, before the error reaches the client. */
const DEFAULT_ATTEMPTS = 3;

/**
 * Concurrency aspect: runs the use case again when its save lost the race to another one
 * (`ConcurrentUpdateError`), so it reads the newer data and merges into it. That is safe only for a
 * use case that gives the same result when repeated, such as a progress sync, where a mark never
 * makes a best worse. Any other error passes through on the first attempt.
 *
 * Decorator pattern: it implements `IUseCase` and wraps another `IUseCase`.
 */
export class RetryOnConflictUseCaseDecorator<TInput, TOutput> implements IUseCase<TInput, TOutput> {
  constructor(
    private readonly inner: IUseCase<TInput, TOutput>,
    private readonly attempts: number = DEFAULT_ATTEMPTS,
  ) {}

  async execute(input: TInput): Promise<TOutput> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.inner.execute(input);
      } catch (error) {
        if (!(error instanceof ConcurrentUpdateError) || attempt >= this.attempts) throw error;
      }
    }
  }
}
