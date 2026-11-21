import { describe, expect, it } from 'vitest';

import { InvalidMarkError, Mark } from '../../../../src/domain/progress/mark.js';
import {
  InvalidMetricSchemaError,
  MetricSchema,
} from '../../../../src/domain/progress/metric-schema.js';

const FIT_LEVEL = MetricSchema.of([
  { metric: 'stars', min: 1, max: 3 },
  { metric: 'elapsedMs', min: 0 },
]);

describe('MetricSchema', () => {
  it('should_accept_mark_when_it_has_exactly_the_schema_metrics_in_range', () => {
    // Arrange
    const mark = Mark.of({ stars: 3, elapsedMs: 40000 });

    // Act and Assert
    expect(() => {
      FIT_LEVEL.assertConforms(mark);
    }).not.toThrow();
  });

  it.each([
    { stars: 4, elapsedMs: 1 },
    { stars: 0, elapsedMs: 1 },
    { stars: 2 },
    { stars: 2, elapsedMs: 1, score: 5 },
  ])('should_reject_mark_when_it_does_not_conform_%j', (values) => {
    // Arrange
    const mark = Mark.of(values);

    // Act and Assert
    expect(() => {
      FIT_LEVEL.assertConforms(mark);
    }).toThrow(InvalidMarkError);
  });

  it('should_accept_mark_when_an_optional_metric_is_missing', () => {
    // Arrange
    const schema = MetricSchema.of([
      { metric: 'stars', min: 1, max: 3 },
      { metric: 'elapsedMs', min: 0, optional: true },
    ]);

    // Act and Assert
    expect(() => {
      schema.assertConforms(Mark.of({ stars: 2 }));
    }).not.toThrow();
  });

  it.each([{ elapsedMs: 5 }, { stars: 2, elapsedMs: -1 }, { stars: 2, moves: 4 }])(
    'should_reject_mark_when_optional_schema_gets_%j',
    (values) => {
      // Arrange
      const schema = MetricSchema.of([
        { metric: 'stars', min: 1, max: 3 },
        { metric: 'elapsedMs', min: 0, optional: true },
      ]);

      // Act and Assert
      expect(() => {
        schema.assertConforms(Mark.of(values));
      }).toThrow(InvalidMarkError);
    },
  );

  it('should_reject_schema_when_every_metric_is_optional', () => {
    // Arrange, Act and Assert
    expect(() => MetricSchema.of([{ metric: 'elapsedMs', min: 0, optional: true }])).toThrow(
      InvalidMetricSchemaError,
    );
  });

  it('should_reject_schema_when_rules_contradict_each_other', () => {
    // Arrange, Act and Assert
    expect(() => MetricSchema.of([])).toThrow(InvalidMetricSchemaError);
    expect(() =>
      MetricSchema.of([
        { metric: 'score', min: 0 },
        { metric: 'score', min: 1 },
      ]),
    ).toThrow(InvalidMetricSchemaError);
    expect(() => MetricSchema.of([{ metric: 'stars', min: 3, max: 1 }])).toThrow(
      InvalidMetricSchemaError,
    );
  });
});
