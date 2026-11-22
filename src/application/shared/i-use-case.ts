/**
 * The single contract of every use case: one action asked from outside, such as syncing progress.
 * Use cases orchestrate the domain; they hold no business rule of their own.
 * Aspects implement it too, so they can wrap any use case (Decorator pattern).
 */
export interface IUseCase<TInput, TOutput> {
  execute(input: TInput): Promise<TOutput>;
}
