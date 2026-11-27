import { describe, expect, it } from 'vitest';

import {
  toJsonObject,
  toMetricValues,
} from '../../../../src/interface-adapters/persistence/stored-json.js';

describe('stored JSON', () => {
  it('should_keep_nested_values_when_json_is_an_object', () => {
    // Arrange
    const stored = {
      grid: [
        [1, 0],
        [0, 1],
      ],
      name: 'a',
      solved: false,
      hint: null,
      meta: { v: 2 },
    };

    // Act
    const result = toJsonObject(stored);

    // Assert
    expect(result).toEqual(stored);
  });

  it.each([[null], [3], ['text'], [[1, 2]]])(
    'should_throw_when_stored_json_is_not_an_object (%j)',
    (stored) => {
      // Act + Assert
      expect(() => toJsonObject(stored)).toThrow('Stored JSON is not an object.');
    },
  );

  it('should_return_metric_values_when_every_value_is_a_number', () => {
    // Act
    const result = toMetricValues({ stars: 3, elapsedMs: 21500 });

    // Assert
    expect(result).toEqual({ stars: 3, elapsedMs: 21500 });
  });

  it('should_throw_when_a_stored_metric_is_not_a_number', () => {
    // Act + Assert
    expect(() => toMetricValues({ stars: '3' })).toThrow('Stored metric "stars" is not a number.');
  });
});
