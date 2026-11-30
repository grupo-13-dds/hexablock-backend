import type { JsonObject, JsonValue } from '../../domain/levels/json.js';
import type { MetricValues } from '../../domain/progress/metric-name.js';
import type { Prisma } from '../../infrastructure/persistence/generated/client.js';

/**
 * Turns JSON read from the database into the exact JSON types of the domain.
 * The database only holds what this backend wrote, so a wrong shape means the data is broken: it throws.
 */
export function toJsonObject(value: Prisma.JsonValue): JsonObject {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Stored JSON is not an object.');
  }
  const result: Record<string, JsonValue> = {};
  for (const [key, item] of Object.entries(value)) {
    if (item !== undefined) result[key] = toJsonValue(item);
  }
  return result;
}

/** Turns the stored metrics of a personal best back into metric values; every value must be a number. */
export function toMetricValues(value: Prisma.JsonValue): MetricValues {
  const result: Record<string, number> = {};
  for (const [name, item] of Object.entries(toJsonObject(value))) {
    if (typeof item !== 'number') throw new Error(`Stored metric "${name}" is not a number.`);
    result[name] = item;
  }
  return result;
}

function toJsonValue(value: Prisma.JsonValue): JsonValue {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(toJsonValue);
  return toJsonObject(value);
}
