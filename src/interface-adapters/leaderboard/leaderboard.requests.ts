import type { GetLeaderboardInput } from '../../application/leaderboard/get-leaderboard.use-case.js';
import { InvalidInputError } from '../../application/shared/application-error.js';
import { wholeNumberQuery } from '../http/query.js';

/** Entries returned when the client does not send `?limit=`. */
export const DEFAULT_LEADERBOARD_LIMIT = 20;
/** Most entries one request may ask for, so a response cannot grow without bound. */
export const MAX_LEADERBOARD_LIMIT = 100;

/**
 * Reads `?limit=` from the URL: missing means the default, otherwise whole digits up to the maximum.
 * Zero passes through, and the use case refuses it with its own message.
 */
export function toGetLeaderboardInput(
  gameId: string,
  levelId: string | null,
  rawLimit: string | readonly string[] | undefined,
): GetLeaderboardInput {
  const limit = wholeNumberQuery(rawLimit, 'limit', DEFAULT_LEADERBOARD_LIMIT);
  if (limit > MAX_LEADERBOARD_LIMIT) {
    throw new InvalidInputError(`"limit" can be at most ${String(MAX_LEADERBOARD_LIMIT)}`);
  }
  return { gameId, levelId, limit };
}
