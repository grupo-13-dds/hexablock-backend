import { Mark } from '../../domain/progress/mark.js';
import type { MetricValues } from '../../domain/progress/metric-name.js';
import { Progress, type StageMark } from '../../domain/progress/progress.js';
import { Stage } from '../../domain/progress/stage.js';
import { GameId } from '../../domain/shared/game-id.js';
import type { GameCatalog } from '../../domain/variants/game-catalog.js';
import type { IClock } from '../ports/i-clock.js';
import type { IProgressRepository } from '../ports/i-progress-repository.js';
import type { IActorRequest } from '../shared/i-actor-request.js';
import type { IUseCase } from '../shared/i-use-case.js';
import { type ProgressView, toProgressView } from './progress.view.js';

/** One mark the game client reports: `levelId` is `null` for a game without levels. */
export interface MarkInput {
  readonly levelId: string | null;
  readonly metrics: MetricValues;
}

export interface SyncProgressInput extends IActorRequest {
  readonly gameId: string;
  readonly marks: readonly MarkInput[];
}

/**
 * Merges the marks the client sends with the saved progress and returns the merged progress.
 * Syncing is saving: in every stage the best mark wins, whatever order the marks arrive in.
 * One use case for every game: the game's progress model comes from `GameCatalog`, with no `if` per game.
 * Needs a session.
 */
export class SyncProgressUseCase implements IUseCase<SyncProgressInput, ProgressView> {
  constructor(
    private readonly progresses: IProgressRepository,
    private readonly catalog: GameCatalog,
    private readonly clock: IClock,
  ) {}

  async execute(input: SyncProgressInput): Promise<ProgressView> {
    const game = this.catalog.find(GameId.of(input.gameId));
    const playerId = input.actor.playerId();
    const marks: StageMark[] = input.marks.map((mark) => ({
      stage: Stage.restore(mark.levelId),
      mark: Mark.of(mark.metrics),
    }));
    // A level mark needs a game with levels: the same GAME_HAS_NO_LEVELS as the level leaderboard.
    const variant = marks.some((mark) => mark.stage.isLevel())
      ? this.catalog.findLevelBased(game.id)
      : game;

    const progress =
      (await this.progresses.find(playerId, variant.id)) ?? Progress.start(playerId, variant.id);
    const improved = progress.absorb(marks, variant.progressModel, this.clock.now());
    await this.progresses.save(progress);
    return toProgressView(progress.toSnapshot(), improved);
  }
}
