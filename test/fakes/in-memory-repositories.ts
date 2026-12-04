// Test doubles: in-memory implementations of the application ports. They store snapshots, like a
// database would, so every read gives a fresh object and a test never shares state by accident.
import type { Email } from '../../src/domain/identity/email.js';
import { Player, type PlayerSnapshot } from '../../src/domain/identity/player.js';
import type { Username } from '../../src/domain/identity/username.js';
import type { ILevelContentPolicy } from '../../src/domain/levels/i-level-content-policy.js';
import { LevelDefinition, type LevelSnapshot } from '../../src/domain/levels/level-definition.js';
import { Progress, type ProgressSnapshot } from '../../src/domain/progress/progress.js';
import type { GameId } from '../../src/domain/shared/game-id.js';
import type { PlayerId } from '../../src/domain/shared/player-id.js';
import type {
  ILeaderboardReader,
  LeaderboardQuery,
  LeaderboardRow,
} from '../../src/application/ports/i-leaderboard-reader.js';
import type { ILevelRepository } from '../../src/application/ports/i-level-repository.js';
import type { IPlayerRepository } from '../../src/application/ports/i-player-repository.js';
import type { IProgressRepository } from '../../src/application/ports/i-progress-repository.js';
import { ConcurrentUpdateError } from '../../src/application/shared/application-error.js';

export class InMemoryPlayerRepository implements IPlayerRepository {
  private readonly byEmail = new Map<string, PlayerSnapshot>();
  private saves = 0;

  findByEmail(email: Email): Promise<Player | null> {
    const snapshot = this.byEmail.get(email.toString());
    return Promise.resolve(snapshot === undefined ? null : Player.restore(snapshot));
  }

  existsByUsername(username: Username): Promise<boolean> {
    const name = username.toString();
    return Promise.resolve([...this.byEmail.values()].some((player) => player.username === name));
  }

  save(player: Player): Promise<void> {
    this.seed(player);
    this.saves += 1;
    return Promise.resolve();
  }

  /** For a Testing API: stores `player` as an earlier save would have, without counting it. */
  seed(player: Player): void {
    const snapshot = player.toSnapshot();
    this.byEmail.set(snapshot.email, snapshot);
  }

  /** For a Testing API: the stored copy of the account, to check what was saved. */
  storedByEmail(email: Email): PlayerSnapshot | null {
    return this.byEmail.get(email.toString()) ?? null;
  }

  /** How many saves succeeded, seeds left out. */
  saveCount(): number {
    return this.saves;
  }
}

export class InMemoryProgressRepository implements IProgressRepository {
  private readonly stored = new Map<string, ProgressSnapshot>();
  private saves = 0;

  find(playerId: PlayerId, gameId: GameId): Promise<Progress | null> {
    const snapshot = this.stored.get(key(playerId.toString(), gameId.toString()));
    return Promise.resolve(snapshot === undefined ? null : Progress.restore(snapshot));
  }

  /** Like the database: the save must carry the stored version, and it stores the next one. */
  save(progress: Progress): Promise<void> {
    const snapshot = progress.toSnapshot();
    const storedVersion = this.stored.get(key(snapshot.playerId, snapshot.gameId))?.version ?? 0;
    if (snapshot.version !== storedVersion) return Promise.reject(new ConcurrentUpdateError());
    this.store(snapshot);
    this.saves += 1;
    return Promise.resolve();
  }

  /** For a Testing API: stores `progress` as an earlier save would have, without counting it. */
  seed(progress: Progress): void {
    this.store(progress.toSnapshot());
  }

  /** How many saves succeeded, seeds left out. */
  saveCount(): number {
    return this.saves;
  }

  private store(snapshot: ProgressSnapshot): void {
    this.stored.set(key(snapshot.playerId, snapshot.gameId), {
      ...snapshot,
      version: snapshot.version + 1,
    });
  }
}

export class InMemoryLevelRepository implements ILevelRepository {
  private readonly stored: LevelSnapshot[] = [];
  private saves = 0;

  findByGame(gameId: GameId, policy: ILevelContentPolicy): Promise<readonly LevelDefinition[]> {
    return Promise.resolve(
      this.stored
        .filter((level) => level.gameId === gameId.toString())
        .sort((a, b) => a.order - b.order)
        .map((level) => LevelDefinition.restore(level, policy)),
    );
  }

  nextRevision(gameId: GameId): Promise<number> {
    const revisions = this.stored
      .filter((level) => level.gameId === gameId.toString())
      .map((level) => level.revision);
    return Promise.resolve(Math.max(0, ...revisions) + 1);
  }

  save(level: LevelDefinition): Promise<void> {
    this.seed(level);
    this.saves += 1;
    return Promise.resolve();
  }

  /** For a Testing API: stores `level` as an earlier save would have, without counting it. */
  seed(level: LevelDefinition): void {
    const snapshot = level.toSnapshot();
    const index = this.stored.findIndex(
      (stored) => stored.gameId === snapshot.gameId && stored.levelId === snapshot.levelId,
    );
    if (index === -1) this.stored.push(snapshot);
    else this.stored[index] = snapshot;
  }

  /** How many saves succeeded, seeds left out. */
  saveCount(): number {
    return this.saves;
  }
}

/** One stored best of the fake leaderboard: the game and stage it belongs to, plus its row. */
export interface StoredBest {
  readonly gameId: string;
  readonly levelId: string | null;
  readonly row: LeaderboardRow;
}

export class InMemoryLeaderboardReader implements ILeaderboardReader {
  constructor(private readonly bests: readonly StoredBest[]) {}

  bestsAt(query: LeaderboardQuery): Promise<readonly LeaderboardRow[]> {
    return Promise.resolve(
      this.bests
        .filter(
          (best) =>
            best.gameId === query.gameId.toString() && best.levelId === query.stage.toSnapshot(),
        )
        .map((best) => best.row),
    );
  }
}

function key(playerId: string, gameId: string): string {
  return `${playerId}|${gameId}`;
}
