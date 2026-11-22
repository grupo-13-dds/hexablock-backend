import type { GetLeaderboardInput } from '../../application/leaderboard/get-leaderboard.use-case.js';
import { InvalidInputError } from '../../application/shared/application-error.js';

/** Entries returned when the client does not send `?limit=`. */
export const DEFAULT_LEADERBOARD_LIMIT = 20;
/** Most entries one request may ask for, so a response cannot grow without bound. */
export const MAX_LEADERBOARD_LIMIT = 100;

const WHOLE_NUMBER = /^\d+$/;

/**
 * Reads `?limit=` from the URL: missing means the default, otherwise whole digits up to the maximum.
 * Zero passes through, and the use case refuses it with its own message.
 */
export function toGetLeaderboardInput(
  gameId: string,
  levelId: string | null,
  limit: string | readonly string[] | undefined,
): GetLeaderboardInput {
  return { gameId, levelId, limit: toLimit(limit) };
}

function toLimit(raw: string | readonly string[] | undefined): number {
  if (raw === undefined) return DEFAULT_LEADERBOARD_LIMIT;
  if (typeof raw !== 'string' || !WHOLE_NUMBER.test(raw)) {
    throw new InvalidInputError('"limit" must be a whole number');
  }
  const limit = Number(raw);
  if (limit > MAX_LEADERBOARD_LIMIT) {
    throw new InvalidInputError(`"limit" can be at most ${String(MAX_LEADERBOARD_LIMIT)}`);
  }
  return limit;
}
