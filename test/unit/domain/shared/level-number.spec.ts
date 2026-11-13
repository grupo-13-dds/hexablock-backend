import { describe, expect, it } from 'vitest';

import {
  InvalidLevelNumberError,
  LevelNumber,
} from '../../../../src/domain/shared/level-number.js';

describe('LevelNumber', () => {
  it('should_create_level_number_when_value_is_a_whole_number_from_one', () => {
    // Arrange
    const value = 1;

    // Act
    const level = LevelNumber.of(value);

    // Assert
    expect(level.toNumber()).toBe(1);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'should_reject_level_number_when_value_is_%s',
    (value) => {
      // Arrange, Act and Assert
      expect(() => LevelNumber.of(value)).toThrow(InvalidLevelNumberError);
    },
  );

  it('should_be_next_after_count_when_it_is_one_more_than_count', () => {
    // Arrange
    const level = LevelNumber.of(3);

    // Act
    const next = level.isNextAfter(2);

    // Assert
    expect(next).toBe(true);
    expect(level.isNextAfter(1)).toBe(false);
    expect(level.isNextAfter(3)).toBe(false);
  });

  it('should_treat_level_numbers_as_equal_when_values_match', () => {
    // Arrange
    const first = LevelNumber.of(4);

    // Act
    const equal = first.equals(LevelNumber.of(4));

    // Assert
    expect(equal).toBe(true);
    expect(first.equals(LevelNumber.of(5))).toBe(false);
  });
});
