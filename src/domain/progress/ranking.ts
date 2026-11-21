import { DomainError } from '../shared/domain-error.js';
import type { Mark } from './mark.js';
import { MetricName } from './metric-name.js';

export class InvalidRankingError extends DomainError {
  constructor(reason: string) {
    super('INVALID_RANKING', 'validation', `Invalid ranking: ${reason}.`);
  }
}

/** One rule of a ranking: which metric, and whether more (`desc`) or less (`asc`) is better. */
export interface RankingCriterion {
  readonly metric: MetricName;
  readonly order: 'desc' | 'asc';
}

/** More of `metric` is better. */
export function desc(metric: string): RankingCriterion {
  return { metric: MetricName.of(metric), order: 'desc' };
}

/** Less of `metric` is better. */
export function asc(metric: string): RankingCriterion {
  return { metric: MetricName.of(metric), order: 'asc' };
}

/**
 * How two marks are ordered: criteria in order, the next one only breaks a tie of the previous.
 * Example for a Fit level: more stars, then less time.
 * When only one of the two marks has a criterion's metric (an optional one), that mark ranks first;
 * when neither has it, the criterion is skipped.
 * Immutable.
 */
export class Ranking {
  private constructor(private readonly criteria: readonly RankingCriterion[]) {}

  static by(...criteria: RankingCriterion[]): Ranking {
    if (criteria.length === 0) {
      throw new InvalidRankingError('it needs at least one criterion');
    }
    const names = criteria.map((criterion) => criterion.metric.toString());
    if (new Set(names).size !== criteria.length) {
      throw new InvalidRankingError('a metric appears twice');
    }
    return new Ranking([...criteria]);
  }

  /** Negative when `a` ranks before `b`, positive when after, 0 on a full tie. */
  compare(a: Mark, b: Mark): number {
    for (const { metric, order } of this.criteria) {
      const aHas = a.has(metric);
      const bHas = b.has(metric);
      if (aHas !== bHas) return aHas ? -1 : 1;
      if (!aHas) continue;
      const difference = a.get(metric) - b.get(metric);
      if (difference !== 0) return order === 'desc' ? -difference : difference;
    }
    return 0;
  }

  /** Whether `candidate` is strictly better than `current`; a tie keeps `current`. */
  isBetter(candidate: Mark, current: Mark): boolean {
    return this.compare(candidate, current) < 0;
  }

  metrics(): readonly MetricName[] {
    return this.criteria.map((criterion) => criterion.metric);
  }
}
