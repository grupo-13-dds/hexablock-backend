import { describe, expect, it } from 'vitest';

import { InvalidMarkError, Mark } from '../../../../src/domain/progress/mark.js';
import { InvalidMetricNameError, MetricName } from '../../../../src/domain/progress/metric-name.js';

describe('Mark', () => {
  it('should_treat_marks_as_equal_when_they_have_the_same_values', () => {
    // Arrange
    const mark = Mark.of({ stars: 3, elapsedMs: 40000 });

    // Act
    const equal = mark.equals(Mark.of({ elapsedMs: 40000, stars: 3 }));

    // Assert
    expect(equal).toBe(true);
    expect(mark.equals(Mark.of({ stars: 3 }))).toBe(false);
    expect(mark.toValues()).toEqual({ stars: 3, elapsedMs: 40000 });
  });

  it.each([{ score: -1 }, { score: 1.5 }, {}])(
    'should_reject_mark_when_values_are_%j',
    (values) => {
      // Arrange, Act and Assert
      expect(() => Mark.of(values)).toThrow(InvalidMarkError);
    },
  );

  it('should_reject_mark_when_a_metric_name_is_not_valid', () => {
    // Arrange, Act and Assert
    expect(() => Mark.of({ elapsed_ms: 10 })).toThrow(InvalidMetricNameError);
  });

  it('should_fail_when_asked_for_a_metric_it_does_not_have', () => {
    // Arrange
    const mark = Mark.of({ score: 10 });

    // Act and Assert
    expect(mark.has(MetricName.of('stars'))).toBe(false);
    expect(() => mark.get(MetricName.of('stars'))).toThrow(InvalidMarkError);
  });
});
