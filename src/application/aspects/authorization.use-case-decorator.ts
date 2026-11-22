import type { Role } from '../../domain/identity/role.js';
import { ForbiddenError, NotAuthenticatedError } from '../shared/application-error.js';
import type { IActorRequest } from '../shared/i-actor-request.js';
import type { IUseCase } from '../shared/i-use-case.js';

/**
 * Security aspect (assignment §3.5): checks the session and the role before the use case runs,
 * so no use case checks them itself. The `TInput extends IActorRequest` constraint lets the compiler
 * refuse this aspect on a use case whose input has no actor, such as login.
 *
 * Decorator pattern: it implements `IUseCase` and wraps another `IUseCase`.
 */
export class AuthorizationUseCaseDecorator<
  TInput extends IActorRequest,
  TOutput,
> implements IUseCase<TInput, TOutput> {
  constructor(
    private readonly inner: IUseCase<TInput, TOutput>,
    private readonly required: Role,
  ) {}

  async execute(input: TInput): Promise<TOutput> {
    if (!input.actor.isAuthenticated()) throw new NotAuthenticatedError();
    if (!input.actor.can(this.required)) throw new ForbiddenError(this.required);
    return this.inner.execute(input);
  }
}
