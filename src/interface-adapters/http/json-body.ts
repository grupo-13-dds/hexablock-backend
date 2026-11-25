import { InvalidInputError } from '../../application/shared/application-error.js';
import type { JsonObject, JsonValue } from '../../domain/levels/json.js';

/**
 * Checks only the shape of a request body (an object, a field is text); what the values mean is
 * checked by the domain and the use cases. Each failure is an `InvalidInputError`, so it answers 400.
 * `label` names the value in the message, so a nested field can say where it is (`"marks[2].levelId"`).
 */
export function objectBody(body: JsonValue | undefined, label = 'the body'): JsonObject {
  if (typeof body !== 'object' || body === null || isJsonArray(body)) {
    throw new InvalidInputError(`${label} must be a JSON object`);
  }
  return body;
}

export function textField(body: JsonObject, key: string, label = `"${key}"`): string {
  const value = body[key];
  if (typeof value !== 'string') throw new InvalidInputError(`${label} must be text`);
  return value;
}

/** A missing field counts as `null`. */
export function nullableTextField(
  body: JsonObject,
  key: string,
  label = `"${key}"`,
): string | null {
  const value = body[key] ?? null;
  if (value !== null && typeof value !== 'string') {
    throw new InvalidInputError(`${label} must be text or null`);
  }
  return value;
}

export function numberField(body: JsonObject, key: string, label = `"${key}"`): number {
  const value = body[key];
  if (typeof value !== 'number') throw new InvalidInputError(`${label} must be a number`);
  return value;
}

export function booleanField(body: JsonObject, key: string, label = `"${key}"`): boolean {
  const value = body[key];
  if (typeof value !== 'boolean') throw new InvalidInputError(`${label} must be true or false`);
  return value;
}

export function arrayField(
  body: JsonObject,
  key: string,
  label = `"${key}"`,
): readonly JsonValue[] {
  const value = body[key];
  if (typeof value !== 'object' || value === null || !isJsonArray(value)) {
    throw new InvalidInputError(`${label} must be a list`);
  }
  return value;
}

/** `Array.isArray` does not narrow readonly arrays away, so this states the same check as a type guard. */
function isJsonArray(value: JsonObject | readonly JsonValue[]): value is readonly JsonValue[] {
  return Array.isArray(value);
}
