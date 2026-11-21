import { describe, expect, it } from 'vitest';

import { InvalidLevelIdError, LevelId } from '../../../../src/domain/shared/level-id.js';

describe('LevelId', () => {
  it('should_keep_text_as_given_when_value_is_not_blank', () => {
    // Arrange
    const value = 'fit-01';

    // Act
    const id = LevelId.of(value);

    // Assert
    expect(id.toString()).toBe('fit-01');
  });

  it.each(['', ' ', '\t\n'])('should_reject_level_id_when_value_is_%j', (value) => {
    // Arrange, Act and Assert
    expect(() => LevelId.of(value)).toThrow(InvalidLevelIdError);
  });

  it('should_treat_level_ids_as_equal_when_texts_match', () => {
    // Arrange
    const first = LevelId.of('fit-01');

    // Act
    const equal = first.equals(LevelId.of('fit-01'));

    // Assert
    expect(equal).toBe(true);
    expect(first.equals(LevelId.of('fit-02'))).toBe(false);
  });
});
