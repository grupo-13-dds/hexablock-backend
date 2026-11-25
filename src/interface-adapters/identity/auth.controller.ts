import { Body, Controller, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';

import type { LoginInput } from '../../application/identity/login.use-case.js';
import type { RegisterPlayerInput } from '../../application/identity/register-player.use-case.js';
import type { SessionView } from '../../application/identity/session.view.js';
import type { IUseCase } from '../../application/shared/i-use-case.js';
import type { JsonValue } from '../../domain/levels/json.js';
import { API_V1 } from '../http/api-version.js';
import { toLoginInput, toRegisterPlayerInput } from './auth.requests.js';
import { LOGIN, REGISTER_PLAYER } from './identity.tokens.js';

/** Register and log in. Neither needs a session; both answer with a new session. */
@Controller(`${API_V1}/auth`)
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
