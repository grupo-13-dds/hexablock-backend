import type { MetricValues } from '../../domain/progress/metric-name.js';

export interface LeaderboardEntryView {
  /** 1, 2, 3…: never two entries in the same position. */
  readonly position: number;
  readonly username: string;
  readonly metrics: MetricValues;
  /** ISO 8601 time, set by the server when the best was kept. */
  readonly achievedAt: string;
}

/** The top of one game, overall (`levelId` = `null`) or in one level. Plain data. */
export interface LeaderboardView {
  readonly gameId: string;
  readonly levelId: string | null;
  readonly entries: readonly LeaderboardEntryView[];
}
