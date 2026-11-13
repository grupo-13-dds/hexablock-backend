import { DomainError } from '../shared/domain-error.js';
import { METRICS, type Metric, type MetricValues } from './metric.js';

export class InvalidMarkError extends DomainError {
  constructor(reason: string) {
    super('INVALID_MARK', 'validation', `Invalid mark: ${reason}.`);
  }
}

/**
 * The measures of one result, such as `{ stars: 3, elapsedMs: 40000 }`: values that only make sense together.
 * Every value is a whole number from 0 up. Value object: immutable, compared by value, replaced whole.
 */
export class Mark {
  private constructor(private readonly values: ReadonlyMap<Metric, number>) {}

  static of(values: MetricValues): Mark {
    const entries = new Map<Metric, number>();
    for (const metric of METRICS) {
      const value = values[metric];
      if (value === undefined) continue;
      if (!Number.isInteger(value) || value < 0) {
        throw new InvalidMarkError(`${metric} must be a whole number from 0, got ${String(value)}`);
      }
      entries.set(metric, value);
    }
    if (entries.size === 0) {
      throw new InvalidMarkError('it needs at least one metric');
    }
    return new Mark(entries);
  }

  has(metric: Metric): boolean {
    return this.values.has(metric);
  }

  /** The value of `metric`. Asking for a metric the mark does not have is a programming error. */
  get(metric: Metric): number {
    const value = this.values.get(metric);
    if (value === undefined) {
      throw new InvalidMarkError(`it has no ${metric}`);
    }
    return value;
  }

  metrics(): readonly Metric[] {
    return [...this.values.keys()];
  }

  equals(other: Mark): boolean {
    return (
      this.values.size === other.values.size &&
      [...this.values].every(([metric, value]) => other.values.get(metric) === value)
    );
  }

  toValues(): MetricValues {
    const values: MetricValues = {};
    for (const [metric, value] of this.values) values[metric] = value;
    return values;
  }
}
