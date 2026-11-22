import { DomainError } from '../../domain/shared/domain-error.js';
import type { IClock } from '../ports/i-clock.js';
import type { ILogger } from '../ports/i-logger.js';
import { ApplicationError } from '../shared/application-error.js';
import type { IUseCase } from '../shared/i-use-case.js';

/**
 * Logging aspect (assignment §3.5): records each use case's name, result and duration, without any
 * logger call inside the use case. Success is `info`, an expected refusal (a domain or application
 * error) is `warn` with its code, and anything else is `error`. It never logs the input, so passwords and tokens stay out of the logs.
 *
 * Decorator pattern: it implements `IUseCase` and wraps another `IUseCase`, so one class covers
 * every use case of every game.
 */
export class LoggingUseCaseDecorator<TInput, TOutput> implements IUseCase<TInput, TOutput> {
  constructor(
    private readonly inner: IUseCase<TInput, TOutput>,
    private readonly useCase: string,
    private readonly logger: ILogger,
    private readonly clock: IClock,
  ) {}

  async execute(input: TInput): Promise<TOutput> {
    const start = this.clock.now().getTime();
    let output: TOutput;
    try {
      output = await this.inner.execute(input);
    } catch (error) {
      const durationMs = this.elapsedSince(start);
      if (error instanceof DomainError || error instanceof ApplicationError) {
        // An expected refusal (bad data, no session, no permission): a warning, not an error.
        this.logger.warn('use-case.rejected', {
          useCase: this.useCase,
          durationMs,
          code: error.code,
        });
      } else {
        this.logger.error('use-case.failed', {
          useCase: this.useCase,
          durationMs,
          code: 'UNEXPECTED',
        });
      }
      throw error;
    }
    // Outside the try: a failing logger must not turn a use case that succeeded into a failure log.
    this.logger.info('use-case.succeeded', {
      useCase: this.useCase,
      durationMs: this.elapsedSince(start),
    });
    return output;
  }

  private elapsedSince(start: number): number {
    return this.clock.now().getTime() - start;
  }
}
