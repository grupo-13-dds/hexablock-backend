import { DomainError } from '../shared/domain-error.js';

const METRIC_NAME_PATTERN = /^[a-z][a-zA-Z0-9]*$/;
const MAX_LENGTH = 32;

export class InvalidMetricNameError extends DomainError {
  constructor(value: string) {
    super('INVALID_METRIC_NAME', 'validation', `"${value}" is not a valid metric name.`);
  }
}

/**
 * The name of one measure a result can carry, such as `score`, `stars` or `elapsedMs`:
 * camelCase, at most 32 characters. The set of metrics is open: each game declares its own
 * in its `MetricSchema`, so a new metric only touches the file of the game that uses it.
 * Immutable and compared by value.
 */
export class MetricName {
  private constructor(private readonly value: string) {}

  static of(value: string): MetricName {
    if (value.length > MAX_LENGTH || !METRIC_NAME_PATTERN.test(value)) {
      throw new InvalidMetricNameError(value);
    }
    return new MetricName(value);
  }

  equals(other: MetricName): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

/** The values of a mark, by metric name. */
export type MetricValues = Readonly<Record<string, number>>;
