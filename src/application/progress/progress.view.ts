import type { MetricValues } from '../../domain/progress/metric-name.js';
import type { ProgressSnapshot } from '../../domain/progress/progress.js';
import type { Stage } from '../../domain/progress/stage.js';

/** One best mark: `levelId` is `null` for the overall stage. */
export interface PersonalBestView {
  readonly levelId: string | null;
  readonly metrics: MetricValues;
  /** ISO 8601 time, set by the server when the best was kept. */
  readonly achievedAt: string;
}

/** A player's progress in one game, the same shape for every game. Plain data. */
export interface ProgressView {
  readonly gameId: string;
  readonly bests: readonly PersonalBestView[];
  /** The stages that improved in this request (`null` = overall); empty when only reading. */
  readonly improved: readonly (string | null)[];
}

export function toProgressView(
  snapshot: ProgressSnapshot,
  improved: readonly Stage[],
): ProgressView {
  return {
    gameId: snapshot.gameId,
    bests: snapshot.bests.map((best) => ({
      levelId: best.level,
      metrics: best.metrics,
      achievedAt: best.achievedAt.toISOString(),
    })),
    improved: improved.map((stage) => stage.toSnapshot()),
  };
}
