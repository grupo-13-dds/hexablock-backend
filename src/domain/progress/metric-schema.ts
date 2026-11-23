import { DomainError } from '../shared/domain-error.js';
import { InvalidMarkError, type Mark } from './mark.js';
import { MetricName } from './metric-name.js';

export class InvalidMetricSchemaError extends DomainError {
  constructor(reason: string) {
    super('INVALID_METRIC_SCHEMA', 'validation', `Invalid metric schema: ${reason}.`);
  }
}

/**
 * The range one metric must fall in. `max` is omitted when there is no upper limit.
 * An `optional` metric may be missing from a mark; when it is there, it must be in range.
 */
export interface MetricRule {
  readonly metric: string;
  readonly min: number;
  readonly max?: number;
  readonly optional?: boolean;
}

interface CheckedRule {
  readonly metric: MetricName;
  readonly min: number;
  readonly max: number | undefined;
  readonly optional: boolean;
}

/**
 * Which metrics a stage accepts and in which range, such as Fit's `stars` from 1 to 3.
 * A mark conforms when it has every required metric, no metric outside the schema,
 * and each value in its range.
 * Immutable.
 */
export class MetricSchema {
  private constructor(private readonly rules: readonly CheckedRule[]) {}

  static of(rules: readonly MetricRule[]): MetricSchema {
    if (rules.length === 0) {
      throw new InvalidMetricSchemaError('it needs at least one metric');
    }
    if (new Set(rules.map((rule) => rule.metric)).size !== rules.length) {
      throw new InvalidMetricSchemaError('a metric appears twice');
    }
    if (rules.every((rule) => rule.optional === true)) {
      throw new InvalidMetricSchemaError('it needs at least one required metric');
    }
    const checked = rules.map((rule) => {
      if (rule.max !== undefined && rule.max < rule.min) {
        throw new InvalidMetricSchemaError(`${rule.metric} has a maximum below its minimum`);
      }
      return {
        metric: MetricName.of(rule.metric),
        min: rule.min,
        max: rule.max,
        optional: rule.optional === true,
      };
    });
    return new MetricSchema(checked);
  }

  includes(metric: MetricName): boolean {
    return this.rules.some((rule) => rule.metric.equals(metric));
  }

  /** Throws `InvalidMarkError` when the mark misses a required metric, has another one, or has a value out of range. */
  assertConforms(mark: Mark): void {
    const missing = this.rules.filter((rule) => !rule.optional && !mark.has(rule.metric));
    const extra = mark.metrics().filter((metric) => !this.includes(metric));
    if (missing.length > 0 || extra.length > 0) {
      const problems = [
        ...missing.map((rule) => `${rule.metric.toString()} is missing`),
        ...extra.map((metric) => `${metric.toString()} is not accepted`),
      ].join(', ');
      throw new InvalidMarkError(`${problems}; expected the metrics ${this.describe()}`);
    }
    for (const rule of this.rules) {
      if (!mark.has(rule.metric)) continue;
      const value = mark.get(rule.metric);
      if (value < rule.min || (rule.max !== undefined && value > rule.max)) {
        throw new InvalidMarkError(`${rule.metric.toString()} is out of range: ${String(value)}`);
      }
    }
  }

  private describe(): string {
    return this.rules
      .map((rule) => `${rule.metric.toString()}${rule.optional ? ' (optional)' : ''}`)
      .join(', ');
  }
}
