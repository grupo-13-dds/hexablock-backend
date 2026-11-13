import { DomainError } from '../shared/domain-error.js';
import { InvalidMarkError, type Mark } from './mark.js';
import type { Metric } from './metric.js';

export class InvalidMetricSchemaError extends DomainError {
  constructor(reason: string) {
    super('INVALID_METRIC_SCHEMA', 'validation', `Invalid metric schema: ${reason}.`);
  }
}

/** The range one metric must fall in. `max` is omitted when there is no upper limit. */
export interface MetricRule {
  readonly metric: Metric;
  readonly min: number;
  readonly max?: number;
}

/**
 * Which metrics a stage accepts and in which range, such as Fit's `stars` from 1 to 3.
 * A mark conforms when it has exactly these metrics, each in its range.
 * Value object: immutable.
 */
export class MetricSchema {
  private constructor(private readonly rules: readonly MetricRule[]) {}

  static of(rules: readonly MetricRule[]): MetricSchema {
    if (rules.length === 0) {
      throw new InvalidMetricSchemaError('it needs at least one metric');
    }
    if (new Set(rules.map((rule) => rule.metric)).size !== rules.length) {
      throw new InvalidMetricSchemaError('a metric appears twice');
    }
    for (const rule of rules) {
      if (rule.max !== undefined && rule.max < rule.min) {
        throw new InvalidMetricSchemaError(`${rule.metric} has a maximum below its minimum`);
      }
    }
    return new MetricSchema([...rules]);
  }

  includes(metric: Metric): boolean {
    return this.rules.some((rule) => rule.metric === metric);
  }

  /** Throws `InvalidMarkError` when the mark has other metrics, misses one, or has a value out of range. */
  assertConforms(mark: Mark): void {
    if (
      mark.metrics().length !== this.rules.length ||
      !mark.metrics().every((m) => this.includes(m))
    ) {
      throw new InvalidMarkError(
        `expected the metrics ${this.rules.map((rule) => rule.metric).join(', ')}`,
      );
    }
    for (const rule of this.rules) {
      const value = mark.get(rule.metric);
      if (value < rule.min || (rule.max !== undefined && value > rule.max)) {
        throw new InvalidMarkError(`${rule.metric} is out of range: ${String(value)}`);
      }
    }
  }
}
