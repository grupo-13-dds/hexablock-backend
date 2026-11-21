import { describe, expect, it } from 'vitest';

import { InvalidUsernameError, Username } from '../../../../src/domain/identity/username.js';

describe('Username', () => {
  it('should_create_username_when_it_has_3_to_20_letters_digits_or_underscores', () => {
    // Arrange
    const raw = 'cesar_13';

    // Act
    const username = Username.of(raw);

    // Assert
    expect(username.toString()).toBe('cesar_13');
    expect(username.equals(Username.of('cesar_13'))).toBe(true);
  });

  it.each(['ab', 'a'.repeat(21), 'césar', 'two words'])(
    'should_reject_username_when_value_is_%j',
    (raw) => {
      // Arrange, Act and Assert
      expect(() => Username.of(raw)).toThrow(InvalidUsernameError);
    },
  );
});
