import type { ListLevelsInput } from '../../application/levels/list-levels.use-case.js';
import type { UpsertLevelInput } from '../../application/levels/upsert-level.use-case.js';
import type { Actor } from '../../application/shared/actor.js';
import type { JsonValue } from '../../domain/levels/json.js';
import { booleanField, numberField, objectBody, textField } from '../http/json-body.js';
import { wholeNumberQuery } from '../http/query.js';

/** `GET /games/:gameId/levels?sinceRevision=`: missing means 0, which brings every level. */
export function toListLevelsInput(
  gameId: string,
  sinceRevision: string | readonly string[] | undefined,
): ListLevelsInput {
  return { gameId, sinceRevision: wholeNumberQuery(sinceRevision, 'sinceRevision', 0) };
}

/**
 * Body of `PUT /games/:gameId/levels/:levelId`:
 * `{ order: number, title: string, difficulty: number, published: boolean, content: object }`.
 * The level id comes from the URL; the game's content policy checks `content` in the use case.
 */
export function toUpsertLevelInput(
  gameId: string,
  levelId: string,
  actor: Actor,
  body: JsonValue,
): UpsertLevelInput {
  const fields = objectBody(body);
  return {
    actor,
    gameId,
    levelId,
    order: numberField(fields, 'order'),
    title: textField(fields, 'title'),
    difficulty: numberField(fields, 'difficulty'),
    published: booleanField(fields, 'published'),
    content: objectBody(fields['content'], '"content"'),
  };
}
