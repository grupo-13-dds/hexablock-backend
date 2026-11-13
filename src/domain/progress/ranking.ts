import { DomainError } from '../shared/domain-error.js';
import type { Mark } from './mark.js';
import type { Metric } from './metric.js';

export class InvalidRankingError extends DomainError {
  constructor(reason: string) {
    super('INVALID_RANKING', 'validation', `Invalid ranking: ${reason}.`);
  }
}

/** One rule of a ranking: which metric, and whether more (`desc`) or less (`asc`) is better. */
export interface RankingCriterion {
  readonly metric: Metric;
  readonly order: 'desc' | 'asc';
}

/** More of `metric` is better. */
export function desc(metric: Metric): RankingCriterion {
  return { metric, order: 'desc' };
}

/** Less of `metric` is better. */
export function asc(metric: Metric): RankingCriterion {
  return { metric, order: 'asc' };
}

/**
 * How two marks are ordered: criteria in order, the next one only breaks a tie of the previous.
 * Example for a Fit level: more stars, then less time.
 * Value object: immutable.
 */
export class Ranking {
  private constructor(private readonly criteria: readonly RankingCriterion[]) {}

  static by(...criteria: RankingCriterion[]): Ranking {
    if (criteria.length === 0) {
      throw new InvalidRankingError('it needs at least one criterion');
    }
    if (new Set(criteria.map((criterion) => criterion.metric)).size !== criteria.length) {
      throw new InvalidRankingError('a metric appears twice');
    }
    return new Ranking([...criteria]);
  }

  /** Negative when `a` ranks before `b`, positive when after, 0 on a full tie. */
  compare(a: Mark, b: Mark): number {
    for (const { metric, order } of this.criteria) {
      const difference = a.get(metric) - b.get(metric);
      if (difference !== 0) return order === 'desc' ? -difference : difference;
    }
    return 0;
  }

  /** Whether `candidate` is strictly better than `current`; a tie keeps `current`. */
  isBetter(candidate: Mark, current: Mark): boolean {
    return this.compare(candidate, current) < 0;
  }

  metrics(): readonly Metric[] {
    return this.criteria.map((criterion) => criterion.metric);
  }
}
