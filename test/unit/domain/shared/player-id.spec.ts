import { describe, expect, it } from 'vitest';

import { InvalidPlayerIdError, PlayerId } from '../../../../src/domain/shared/player-id.js';

describe('PlayerId', () => {
  it('should_create_player_id_when_value_is_non_empty_text', () => {
    // Arrange
    const value = 'player-123';

    // Act
    const playerId = PlayerId.of(value);

    // Assert
    expect(playerId.toString()).toBe('player-123');
  });

  it.each(['', ' ', ' player', 'player '])('should_reject_player_id_when_value_is_%j', (value) => {
    // Arrange, Act and Assert
    expect(() => PlayerId.of(value)).toThrow(InvalidPlayerIdError);
  });

  it('should_treat_player_ids_as_equal_when_values_match', () => {
    // Arrange
    const first = PlayerId.of('player-1');

    // Act
    const equal = first.equals(PlayerId.of('player-1'));

    // Assert
    expect(equal).toBe(true);
    expect(first.equals(PlayerId.of('player-2'))).toBe(false);
  });
});
