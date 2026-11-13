/**
 * The measures a result can carry. Each game uses some of them:
 * Lines and Merge a `score`; Fit `stars` and `elapsedMs` per level, and `stars` and `levels` overall.
 */
export type Metric = 'score' | 'stars' | 'elapsedMs' | 'levels';

/** Every metric, in a fixed order. */
export const METRICS: readonly Metric[] = ['score', 'stars', 'elapsedMs', 'levels'];

/** The values of a mark, by metric. */
export type MetricValues = Partial<Record<Metric, number>>;
