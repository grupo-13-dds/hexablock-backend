import type {
  MarkInput,
  SyncProgressInput,
} from '../../application/progress/sync-progress.use-case.js';
import type { Actor } from '../../application/shared/actor.js';
import { InvalidInputError } from '../../application/shared/application-error.js';
import type { JsonObject, JsonValue } from '../../domain/levels/json.js';
import type { MetricValues } from '../../domain/progress/metric-name.js';
import { arrayField, nullableTextField, numberField, objectBody } from '../http/json-body.js';

/** Most marks one sync may carry, so a single request cannot grow without bound. */
export const MAX_MARKS_PER_SYNC = 100;

/**
 * Body of `POST /games/:gameId/progress/sync`:
 * `{ marks: [{ levelId?: string | null, metrics: { <name>: number } }] }`.
 * A missing `levelId` means the whole game (`null`), as in games without levels.
 */
export function toSyncProgressInput(
  gameId: string,
  actor: Actor,
  body: JsonValue,
): SyncProgressInput {
  const marks = arrayField(objectBody(body), 'marks');
  if (marks.length > MAX_MARKS_PER_SYNC) {
    throw new InvalidInputError(`"marks" can hold at most ${String(MAX_MARKS_PER_SYNC)} marks`);
  }
  return { actor, gameId, marks: marks.map((mark, index) => toMarkInput(mark, index)) };
}

function toMarkInput(value: JsonValue, index: number): MarkInput {
  const path = `marks[${String(index)}]`;
  const mark = objectBody(value, `"${path}"`);
  return {
    levelId: nullableTextField(mark, 'levelId', `"${path}.levelId"`),
    metrics: toMetricValues(mark, path),
  };
}

function toMetricValues(mark: JsonObject, path: string): MetricValues {
  const metrics = objectBody(mark['metrics'], `"${path}.metrics"`);
  return Object.fromEntries(
    Object.keys(metrics).map((name) => [
      name,
      numberField(metrics, name, `"${path}.metrics.${name}"`),
    ]),
  );
}
