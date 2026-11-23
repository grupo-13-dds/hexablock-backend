import { GameHasNoLevelsError } from '../../domain/levels/no-levels-policy.js';
import { GameId } from '../../domain/shared/game-id.js';
import type { GameCatalog } from '../../domain/variants/game-catalog.js';
import type { ILevelRepository } from '../ports/i-level-repository.js';
import { InvalidInputError } from '../shared/application-error.js';
import type { IUseCase } from '../shared/i-use-case.js';
import { type LevelsView, toLevelView } from './level.view.js';

export interface ListLevelsInput {
  readonly gameId: string;
  /** The newest revision the client already has; 0 brings every level. */
  readonly sinceRevision: number;
}

/**
 * The levels of a game that changed after `sinceRevision`, in order, unpublished ones included
 * so the client can hide them. Anyone may call it.
 */
export class ListLevelsUseCase implements IUseCase<ListLevelsInput, LevelsView> {
  constructor(
    private readonly levels: ILevelRepository,
    private readonly catalog: GameCatalog,
  ) {}

  async execute(input: ListLevelsInput): Promise<LevelsView> {
    if (!Number.isInteger(input.sinceRevision) || input.sinceRevision < 0) {
      throw new InvalidInputError('the revision must be a whole number from 0');
    }
    const variant = this.catalog.find(GameId.of(input.gameId));
    if (!variant.levelContent.supportsLevels()) throw new GameHasNoLevelsError();

    const stored = await this.levels.findByGame(variant.id, variant.levelContent);
    const snapshots = stored.map((level) => level.toSnapshot());
    return {
      gameId: variant.id.toString(),
      latestRevision: snapshots.reduce((max, level) => Math.max(max, level.revision), 0),
      levels: snapshots
        .filter((level) => level.revision > input.sinceRevision)
        .sort((a, b) => a.order - b.order)
        .map(toLevelView),
    };
  }
}
