import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';

import type { GetProgressInput } from '../../application/progress/get-progress.use-case.js';
import type { ProgressView } from '../../application/progress/progress.view.js';
import type { SyncProgressInput } from '../../application/progress/sync-progress.use-case.js';
import type { Actor } from '../../application/shared/actor.js';
import type { IUseCase } from '../../application/shared/i-use-case.js';
import type { JsonValue } from '../../domain/levels/json.js';
import { API_V1 } from '../http/api-version.js';
import { RequestActor } from '../http/request-actor.decorator.js';
import { toSyncProgressInput } from './progress.requests.js';
import { GET_PROGRESS, SYNC_PROGRESS } from './progress.tokens.js';

/**
 * The caller's own progress in one game. Both routes need a session; the authorization aspect
 * around the use cases decides that, not this controller.
 */
@Controller(`${API_V1}/games/:gameId/progress`)
export class ProgressController {
  constructor(
    @Inject(GET_PROGRESS)
    private readonly getProgress: IUseCase<GetProgressInput, ProgressView>,
    @Inject(SYNC_PROGRESS)
    private readonly syncProgress: IUseCase<SyncProgressInput, ProgressView>,
  ) {}

  @Get()
  get(@Param('gameId') gameId: string, @RequestActor() actor: Actor): Promise<ProgressView> {
    return this.getProgress.execute({ actor, gameId });
  }

  /** 200, not 201: syncing merges into the saved progress, it does not create a resource. */
  @Post('sync')
  @HttpCode(HttpStatus.OK)
  sync(
    @Param('gameId') gameId: string,
    @RequestActor() actor: Actor,
    @Body() body: JsonValue,
  ): Promise<ProgressView> {
    return this.syncProgress.execute(toSyncProgressInput(gameId, actor, body));
  }
}
