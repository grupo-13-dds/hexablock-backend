import { describe, expect, it } from 'vitest';

import { InvalidLevelOrderError, LevelOrder } from '../../../../src/domain/shared/level-order.js';

describe('LevelOrder', () => {
  it('should_create_level_order_when_value_is_a_whole_number_from_one', () => {
    // Arrange
    const value = 1;

    // Act
    const level = LevelOrder.of(value);

    // Assert
    expect(level.toNumber()).toBe(1);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'should_reject_level_order_when_value_is_%s',
    (value) => {
      // Arrange, Act and Assert
      expect(() => LevelOrder.of(value)).toThrow(InvalidLevelOrderError);
    },
  );

  it('should_be_next_after_count_when_it_is_one_more_than_count', () => {
    // Arrange
    const level = LevelOrder.of(3);

    // Act
    const next = level.isNextAfter(2);

    // Assert
    expect(next).toBe(true);
    expect(level.isNextAfter(1)).toBe(false);
    expect(level.isNextAfter(3)).toBe(false);
  });

  it('should_treat_level_orders_as_equal_when_values_match', () => {
    // Arrange
    const first = LevelOrder.of(4);

    // Act
    const equal = first.equals(LevelOrder.of(4));

    // Assert
    expect(equal).toBe(true);
    expect(first.equals(LevelOrder.of(5))).toBe(false);
  });
});
