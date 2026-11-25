import { Controller, Get, Inject, Param, Query } from '@nestjs/common';

import type { GetLeaderboardInput } from '../../application/leaderboard/get-leaderboard.use-case.js';
import type { LeaderboardView } from '../../application/leaderboard/leaderboard.view.js';
import type { IUseCase } from '../../application/shared/i-use-case.js';
import { API_V1 } from '../http/api-version.js';
import { toGetLeaderboardInput } from './leaderboard.requests.js';
import { GET_LEADERBOARD } from './leaderboard.tokens.js';

/** The top players of a game, overall or in one level. Public: no session needed. */
@Controller(`${API_V1}/games/:gameId`)
export class LeaderboardController {
  constructor(
    @Inject(GET_LEADERBOARD)
    private readonly getLeaderboard: IUseCase<GetLeaderboardInput, LeaderboardView>,
  ) {}

  @Get('leaderboard')
  overall(
    @Param('gameId') gameId: string,
    @Query('limit') limit: string | readonly string[] | undefined,
  ): Promise<LeaderboardView> {
    return this.getLeaderboard.execute(toGetLeaderboardInput(gameId, null, limit));
  }

  @Get('levels/:levelId/leaderboard')
  byLevel(
    @Param('gameId') gameId: string,
    @Param('levelId') levelId: string,
    @Query('limit') limit: string | readonly string[] | undefined,
  ): Promise<LeaderboardView> {
    return this.getLeaderboard.execute(toGetLeaderboardInput(gameId, levelId, limit));
  }
}
