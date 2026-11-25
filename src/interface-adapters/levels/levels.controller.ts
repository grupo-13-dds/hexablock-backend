import { Body, Controller, Get, Inject, Param, Put, Query } from '@nestjs/common';

import type { LevelView, LevelsView } from '../../application/levels/level.view.js';
import type { ListLevelsInput } from '../../application/levels/list-levels.use-case.js';
import type { UpsertLevelInput } from '../../application/levels/upsert-level.use-case.js';
import type { Actor } from '../../application/shared/actor.js';
import type { IUseCase } from '../../application/shared/i-use-case.js';
import type { JsonValue } from '../../domain/levels/json.js';
import { API_V1 } from '../http/api-version.js';
import { RequestActor } from '../http/request-actor.decorator.js';
import { toListLevelsInput, toUpsertLevelInput } from './levels.requests.js';
import { LIST_LEVELS, UPSERT_LEVEL } from './levels.tokens.js';

/**
 * The editable levels of a game. Listing is public; creating or changing a level is for admins,
 * which the authorization aspect around the use case decides, not this controller.
 */
@Controller(`${API_V1}/games/:gameId/levels`)
export class LevelsController {
  constructor(
    @Inject(LIST_LEVELS)
    private readonly listLevels: IUseCase<ListLevelsInput, LevelsView>,
    @Inject(UPSERT_LEVEL)
    private readonly upsertLevel: IUseCase<UpsertLevelInput, LevelView>,
  ) {}

  @Get()
  list(
    @Param('gameId') gameId: string,
    @Query('sinceRevision') sinceRevision: string | readonly string[] | undefined,
  ): Promise<LevelsView> {
    return this.listLevels.execute(toListLevelsInput(gameId, sinceRevision));
  }

  /** PUT: sending the same level twice leaves it the same. 200 whether it was created or changed. */
  @Put(':levelId')
  upsert(
    @Param('gameId') gameId: string,
    @Param('levelId') levelId: string,
    @RequestActor() actor: Actor,
    @Body() body: JsonValue,
  ): Promise<LevelView> {
    return this.upsertLevel.execute(toUpsertLevelInput(gameId, levelId, actor, body));
  }
}
