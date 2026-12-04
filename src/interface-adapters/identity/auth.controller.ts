import { Body, Controller, HttpCode, HttpStatus, Inject, Post, UseGuards } from '@nestjs/common';
import type { ThrottlerOptions } from '@nestjs/throttler';

import type { LoginInput } from '../../application/identity/login.use-case.js';
import type { RegisterPlayerInput } from '../../application/identity/register-player.use-case.js';
import type { SessionView } from '../../application/identity/session.view.js';
import type { IUseCase } from '../../application/shared/i-use-case.js';
import type { JsonValue } from '../../domain/levels/json.js';
import { API_V1 } from '../http/api-version.js';
import { ClientIpThrottlerGuard } from '../http/client-ip-throttler.guard.js';
import { toLoginInput, toRegisterPlayerInput } from './auth.requests.js';
import { LOGIN, REGISTER_PLAYER } from './identity.tokens.js';

/**
 * How often one IP may call register, and apart from it log in: 10 calls a minute each. Both are
 * public, so this stops a script that guesses passwords or creates accounts in bulk; a person never
 * gets near it.
 */
export const AUTH_RATE_LIMIT: ThrottlerOptions = { ttl: 60_000, limit: 10 };

/**
 * Register and log in. Neither needs a session; both answer with a new session. Calls above
 * `AUTH_RATE_LIMIT` answer 429 before the use case runs.
 */
@Controller(`${API_V1}/auth`)
@UseGuards(ClientIpThrottlerGuard)
export class AuthController {
  constructor(
    @Inject(REGISTER_PLAYER)
    private readonly registerPlayer: IUseCase<RegisterPlayerInput, SessionView>,
    @Inject(LOGIN)
    private readonly logIn: IUseCase<LoginInput, SessionView>,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  register(@Body() body: JsonValue): Promise<SessionView> {
    return this.registerPlayer.execute(toRegisterPlayerInput(body));
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() body: JsonValue): Promise<SessionView> {
    return this.logIn.execute(toLoginInput(body));
  }
}
