import { describe, expect, it } from 'vitest';

import { InvalidMetricNameError, MetricName } from '../../../../src/domain/progress/metric-name.js';

describe('MetricName', () => {
  it('should_create_metric_name_when_value_is_camel_case', () => {
    // Arrange
    const value = 'elapsedMs';

    // Act
    const name = MetricName.of(value);

    // Assert
    expect(name.toString()).toBe('elapsedMs');
  });

  it.each(['', 'Stars', 'elapsed_ms', 'elapsed-ms', '1stars', 'a'.repeat(33)])(
    'should_reject_metric_name_when_value_is_%j',
    (value) => {
      // Arrange, Act and Assert
      expect(() => MetricName.of(value)).toThrow(InvalidMetricNameError);
    },
  );

  it('should_treat_metric_names_as_equal_when_values_match', () => {
    // Arrange
    const first = MetricName.of('stars');

    // Act
    const equal = first.equals(MetricName.of('stars'));

    // Assert
    expect(equal).toBe(true);
    expect(first.equals(MetricName.of('score'))).toBe(false);
  });
});
