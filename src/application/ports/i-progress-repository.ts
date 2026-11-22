import type { Progress } from '../../domain/progress/progress.js';
import type { GameId } from '../../domain/shared/game-id.js';
import type { PlayerId } from '../../domain/shared/player-id.js';

/** Where each player's progress per game is kept: one entry per player and per game. */
export interface IProgressRepository {
  find(playerId: PlayerId, gameId: GameId): Promise<Progress | null>;
  save(progress: Progress): Promise<void>;
}
