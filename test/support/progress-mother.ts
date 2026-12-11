import type { MetricValues } from '../../src/domain/progress/metric-name.js';
import { Progress } from '../../src/domain/progress/progress.js';
import { ActorMother } from './actor-mother.js';

/** When the saved bests were achieved: before any sync a test makes. */
const EARLIER = new Date('2026-11-09T10:00:00Z');

/** One saved best: `levelId` is `null` for the overall stage. */
export interface SavedBest {
  readonly levelId: string | null;
  readonly metrics: MetricValues;
}

/**
 * Saved progresses of `ActorMother.player()`, never saved before (version 0) unless a test says so.
 * Each one is a state the game's progress model could have reached: a Fit level best always comes
 * with the overall best it adds up to.
 */
export const ProgressMother = {
  withBests(gameId: string, bests: readonly SavedBest[], version = 0): Progress {
    return Progress.restore({
      playerId: ActorMother.player().playerId().toString(),
      gameId,
      bests: bests.map((best) => ({
        level: best.levelId,
        metrics: best.metrics,
        achievedAt: EARLIER,
      })),
      version,
    });
  },

  /** A game without levels with one overall best. */
  withOverallBest(gameId: string, metrics: MetricValues): Progress {
    return ProgressMother.withBests(gameId, [{ levelId: null, metrics }]);
  },

  /** Hexa Lines with a high score. */
  linesBest(score: number): Progress {
    return ProgressMother.withOverallBest('lines', { score });
  },

  /** Hexa Fit with level `fit-01` won with 3 stars. */
  fitWithOneLevelWon(): Progress {
    return ProgressMother.withBests('fit', [
      { levelId: 'fit-01', metrics: { stars: 3, elapsedMs: 21500 } },
      { levelId: null, metrics: { stars: 3, levels: 1 } },
    ]);
  },
};
