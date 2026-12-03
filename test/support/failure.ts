import { expect } from 'vitest';

/** The class of an error a test expects, such as `InvalidEmailError`. */
export type ErrorType = new (...args: never[]) => Error;

/**
 * The error a Testing API's request threw, if any. Every Testing API catches and checks failures
 * the same way, so a change to how a failure is caught happens here only.
 */
export class Failure {
  private error: Error | null = null;

  /** Runs `request` and gives back its answer, or `null` after keeping the error it threw. */
  async attempt<TAnswer>(request: () => Promise<TAnswer>): Promise<TAnswer | null> {
    // Only the last request's error counts: one that succeeds after a failed one leaves none.
    this.error = null;
    try {
      return await request();
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      this.error = error;
      return null;
    }
  }

  /** The kept error's message, to explain a missing answer in a test's output. */
  get message(): string | undefined {
    return this.error?.message;
  }

  expectToBeA(errorType: ErrorType): void {
    expect(this.error).toBeInstanceOf(errorType);
  }

  /** The very error that was thrown, not a copy. */
  expectToBe(error: Error): void {
    expect(this.error).toBe(error);
  }
}
