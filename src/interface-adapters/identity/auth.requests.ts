import type { LoginInput } from '../../application/identity/login.use-case.js';
import type { RegisterPlayerInput } from '../../application/identity/register-player.use-case.js';
import type { JsonValue } from '../../domain/levels/json.js';
import { objectBody, textField } from '../http/json-body.js';

/** Body of `POST /auth/register`: `{ email, username, password }`, all text. */
export function toRegisterPlayerInput(body: JsonValue): RegisterPlayerInput {
  const fields = objectBody(body);
  return {
    email: textField(fields, 'email'),
    username: textField(fields, 'username'),
    password: textField(fields, 'password'),
  };
}

/** Body of `POST /auth/login`: `{ email, password }`, both text. */
export function toLoginInput(body: JsonValue): LoginInput {
  const fields = objectBody(body);
  return {
    email: textField(fields, 'email'),
    password: textField(fields, 'password'),
  };
}
