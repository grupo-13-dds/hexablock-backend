import { InvalidInputError } from '../../application/shared/application-error.js';
import type { JsonObject, JsonValue } from '../../domain/levels/json.js';

/**
 * Checks only the shape of a request body (an object, a field is text); what the values mean is
 * checked by the domain and the use cases. Each failure is an `InvalidInputError`, so it answers 400.
 */
export function objectBody(body: JsonValue): JsonObject {
  if (typeof body !== 'object' || body === null || isJsonArray(body)) {
    throw new InvalidInputError('the body must be a JSON object');
  }
  return body;
}

export function textField(body: JsonObject, key: string): string {
  const value = body[key];
  if (typeof value !== 'string') throw new InvalidInputError(`"${key}" must be text`);
  return value;
}

/** `Array.isArray` does not narrow readonly arrays away, so this states the same check as a type guard. */
function isJsonArray(value: JsonObject | readonly JsonValue[]): value is readonly JsonValue[] {
  return Array.isArray(value);
}
