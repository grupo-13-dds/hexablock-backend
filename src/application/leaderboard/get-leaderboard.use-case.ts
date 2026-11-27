import { Mark } from '../../domain/progress/mark.js';
import type { Ranking } from '../../domain/progress/ranking.js';
import { Stage } from '../../domain/progress/stage.js';
import { GameId } from '../../domain/shared/game-id.js';
import type { GameCatalog } from '../../domain/variants/game-catalog.js';
import type { ILeaderboardReader, LeaderboardRow } from '../ports/i-leaderboard-reader.js';
import { InvalidInputError } from '../shared/application-error.js';
import type { IUseCase } from '../shared/i-use-case.js';
import type { LeaderboardView } from './leaderboard.view.js';

export interface GetLeaderboardInput {
  readonly gameId: string;
  /** `null` for the overall leaderboard; a level id for the leaderboard of that level. */
  readonly levelId: string | null;
  readonly limit: number;
}

/**
 * The top players of one game, overall or in one level, with the same use case for both and for every game.
 * Order: the game's ranking first; on a tie, whoever achieved the mark first; then the player id,
 * so the order is always the same. Anyone may call it.
 */
export class GetLeaderboardUseCase implements IUseCase<GetLeaderboardInput, LeaderboardView> {
  constructor(
    private readonly reader: ILeaderboardReader,
    private readonly catalog: GameCatalog,
  ) {}

  async execute(input: GetLeaderboardInput): Promise<LeaderboardView> {
    if (!Number.isInteger(input.limit) || input.limit < 1) {
      throw new InvalidInputError('the limit must be a whole number from 1');
    }
    // An unknown game answers first, whatever the level id; then a level's leaderboard needs a
    // game with levels, and the typed lookup refuses the others with GAME_HAS_NO_LEVELS.
    const game = this.catalog.find(GameId.of(input.gameId));
    const stage = Stage.restore(input.levelId);
    const variant = stage.isLevel() ? this.catalog.findLevelBased(game.id) : game;
    const ranking = variant.progressModel.rankingFor(stage);

    const rows = await this.reader.bestsAt({ gameId: variant.id, stage });
    const ordered = [...rows].sort((a, b) => compareRows(a, b, ranking));
    return {
      gameId: variant.id.toString(),
      levelId: input.levelId,
      entries: ordered.slice(0, input.limit).map((row, index) => ({
        position: index + 1,
        username: row.username,
        metrics: row.metrics,
        achievedAt: row.achievedAt.toISOString(),
      })),
    };
  }
}

function compareRows(a: LeaderboardRow, b: LeaderboardRow, ranking: Ranking): number {
  const byMark = ranking.compare(Mark.of(a.metrics), Mark.of(b.metrics));
  if (byMark !== 0) return byMark;
  const byTime = a.achievedAt.getTime() - b.achievedAt.getTime();
  if (byTime !== 0) return byTime;
  if (a.playerId === b.playerId) return 0;
  return a.playerId < b.playerId ? -1 : 1;
}
