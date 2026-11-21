import { describe, expect, it } from 'vitest';

import { GameId, InvalidGameIdError } from '../../../../src/domain/shared/game-id.js';

describe('GameId', () => {
  it('should_create_game_id_when_value_is_lowercase_words_joined_by_hyphens', () => {
    // Arrange
    const value = 'fit';

    // Act
    const gameId = GameId.of(value);

    // Assert
    expect(gameId.toString()).toBe('fit');
  });

  it.each(['', 'Fit', 'fit_game', '-fit', 'fit-', 'fit--game', '1fit', 'a'.repeat(33)])(
    'should_reject_game_id_when_value_is_%j',
    (value) => {
      // Arrange, Act and Assert
      expect(() => GameId.of(value)).toThrow(InvalidGameIdError);
    },
  );

  it('should_treat_game_ids_as_equal_when_values_match', () => {
    // Arrange
    const first = GameId.of('lines');
    const second = GameId.of('lines');

    // Act
    const equal = first.equals(second);

    // Assert
    expect(equal).toBe(true);
    expect(first.equals(GameId.of('fit'))).toBe(false);
  });

  it('should_expose_stable_code_and_kind_when_game_id_is_rejected', () => {
    // Arrange
    let caught: InvalidGameIdError | null = null;

    // Act
    try {
      GameId.of('NOT VALID');
    } catch (error) {
      if (error instanceof InvalidGameIdError) caught = error;
    }

    // Assert
    expect(caught?.code).toBe('INVALID_GAME_ID');
    expect(caught?.kind).toBe('validation');
    expect(caught?.name).toBe('InvalidGameIdError');
  });
});
