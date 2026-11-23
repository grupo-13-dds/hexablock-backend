import { Progress } from '../../domain/progress/progress.js';
import { GameId } from '../../domain/shared/game-id.js';
import type { GameCatalog } from '../../domain/variants/game-catalog.js';
import type { IProgressRepository } from '../ports/i-progress-repository.js';
import type { IActorRequest } from '../shared/i-actor-request.js';
import type { IUseCase } from '../shared/i-use-case.js';
import { type ProgressView, toProgressView } from './progress.view.js';

export interface GetProgressInput extends IActorRequest {
  readonly gameId: string;
}

/** Returns the caller's own progress in one game; an empty one when the player never synced it. Needs a session. */
export class GetProgressUseCase implements IUseCase<GetProgressInput, ProgressView> {
  constructor(
    private readonly progresses: IProgressRepository,
    private readonly catalog: GameCatalog,
  ) {}

  async execute(input: GetProgressInput): Promise<ProgressView> {
    const variant = this.catalog.find(GameId.of(input.gameId));
    const playerId = input.actor.playerId();
    const progress =
      (await this.progresses.find(playerId, variant.id)) ?? Progress.start(playerId, variant.id);
    return toProgressView(progress.toSnapshot(), []);
  }
}
