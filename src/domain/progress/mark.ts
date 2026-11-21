import { DomainError } from '../shared/domain-error.js';
import { MetricName, type MetricValues } from './metric-name.js';

export class InvalidMarkError extends DomainError {
  constructor(reason: string) {
    super('INVALID_MARK', 'validation', `Invalid mark: ${reason}.`);
  }
}

/**
 * The measures of one result, such as `{ stars: 3, elapsedMs: 40000 }`: values that only make sense together.
 * Every value is a whole number from 0 up. Immutable, compared by value, replaced whole.
 */
export class Mark {
  private constructor(
    private readonly values: ReadonlyMap<string, number>,
    private readonly names: readonly MetricName[],
  ) {}

  static of(values: MetricValues): Mark {
    const entries = new Map<string, number>();
    const names: MetricName[] = [];
    for (const [name, value] of Object.entries(values)) {
      const metric = MetricName.of(name);
      if (!Number.isInteger(value) || value < 0) {
        throw new InvalidMarkError(`${name} must be a whole number from 0, got ${String(value)}`);
      }
      entries.set(metric.toString(), value);
      names.push(metric);
    }
    if (entries.size === 0) {
      throw new InvalidMarkError('it needs at least one metric');
    }
    return new Mark(entries, names);
  }

  has(metric: MetricName): boolean {
    return this.values.has(metric.toString());
  }

  /** The value of `metric`. Asking for a metric the mark does not have is a programming error. */
  get(metric: MetricName): number {
    const value = this.values.get(metric.toString());
    if (value === undefined) {
      throw new InvalidMarkError(`it has no ${metric.toString()}`);
    }
    return value;
  }

  metrics(): readonly MetricName[] {
    return [...this.names];
  }

  equals(other: Mark): boolean {
    return (
      this.values.size === other.values.size &&
      [...this.values].every(([metric, value]) => other.values.get(metric) === value)
    );
  }

  toValues(): MetricValues {
    return Object.fromEntries(this.values);
  }
}
