import { InvalidInputError } from '../../application/shared/application-error.js';

const WHOLE_NUMBER = /^\d+$/;

/**
 * Reads a whole number from the URL query, such as `?limit=20`: missing means `fallback`, otherwise
 * it must be digits only. A repeated key (`?limit=5&limit=6`) arrives as a list and is refused.
 */
export function wholeNumberQuery(
  raw: string | readonly string[] | undefined,
  key: string,
  fallback: number,
): number {
  if (raw === undefined) return fallback;
  if (typeof raw !== 'string' || !WHOLE_NUMBER.test(raw)) {
    throw new InvalidInputError(`"${key}" must be a whole number`);
  }
  return Number(raw);
}
