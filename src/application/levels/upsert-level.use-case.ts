import type { JsonObject } from '../../domain/levels/json.js';
import { LevelDefinition, type LevelDraft } from '../../domain/levels/level-definition.js';
import { GameId } from '../../domain/shared/game-id.js';
import { LevelId } from '../../domain/shared/level-id.js';
import { LevelOrder } from '../../domain/shared/level-order.js';
import type { GameCatalog } from '../../domain/variants/game-catalog.js';
import type { IClock } from '../ports/i-clock.js';
import type { ILevelRepository } from '../ports/i-level-repository.js';
import { LevelOrderGapError } from '../shared/application-error.js';
import type { IActorRequest } from '../shared/i-actor-request.js';
import type { IUseCase } from '../shared/i-use-case.js';
import { type LevelView, toLevelView } from './level.view.js';

export interface UpsertLevelInput extends IActorRequest {
  readonly gameId: string;
  readonly levelId: string;
  readonly order: number;
  readonly title: string;
  readonly difficulty: number;
  readonly published: boolean;
  readonly content: JsonObject;
}

/**
 * Creates a level, or changes the one with the same id, and stamps it with the game's next revision.
 * A new level must take the next place (orders 1, 2, 3… without gaps); an existing one keeps its place.
 * Only a game with levels has a content policy to check `content`; `GameCatalog.findLevelBased()` refuses
 * the others. Admins only.
 */
export class UpsertLevelUseCase implements IUseCase<UpsertLevelInput, LevelView> {
  constructor(
    private readonly levels: ILevelRepository,
    private readonly catalog: GameCatalog,
    private readonly clock: IClock,
  ) {}

  async execute(input: UpsertLevelInput): Promise<LevelView> {
    const variant = this.catalog.findLevelBased(GameId.of(input.gameId));
    const draft: LevelDraft = {
      id: LevelId.of(input.levelId),
      order: LevelOrder.of(input.order),
      title: input.title,
      difficulty: input.difficulty,
      published: input.published,
      content: variant.levelContent.parse(input.content),
    };

    const levels = await this.levels.findByGame(variant.id, variant.levelContent);
    const existing = levels.find((level) => level.toSnapshot().levelId === draft.id.toString());
    if (existing === undefined && !draft.order.isNextAfter(levels.length)) {
      throw new LevelOrderGapError(draft.order, levels.length);
    }

    const revision = await this.levels.nextRevision(variant.id);
    const now = this.clock.now();
    let level: LevelDefinition;
    if (existing === undefined) {
      level = LevelDefinition.create(variant.id, draft, revision, now);
    } else {
      existing.revise(draft, revision, now);
      level = existing;
    }
    await this.levels.save(level);
    return toLevelView(level.toSnapshot());
  }
}
