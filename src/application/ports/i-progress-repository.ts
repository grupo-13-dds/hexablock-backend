import type { Progress } from '../../domain/progress/progress.js';
import type { GameId } from '../../domain/shared/game-id.js';
import type { PlayerId } from '../../domain/shared/player-id.js';

/**
 * Where each player's progress per game is kept: one entry per player and per game.
 * Two syncs of the same player at once could both read the same progress, and the second save would
 * drop what the first one kept. So `save` must compare the progress's version with the stored one and
 * throw `ConcurrentUpdateError` when another save came first; the caller reads again and retries.
 */
export interface IProgressRepository {
  find(playerId: PlayerId, gameId: GameId): Promise<Progress | null>;
  save(progress: Progress): Promise<void>;
}
