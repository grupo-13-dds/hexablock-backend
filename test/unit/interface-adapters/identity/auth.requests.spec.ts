import { describe, expect, it } from 'vitest';

import { InvalidInputError } from '../../../../src/application/shared/application-error.js';
import {
  toLoginInput,
  toRegisterPlayerInput,
} from '../../../../src/interface-adapters/identity/auth.requests.js';

describe('toRegisterPlayerInput', () => {
  it('should_copy_the_three_fields_when_all_are_text', () => {
    // Arrange
    const body = { email: 'ana@example.com', username: 'ana', password: 'secret-123', extra: 1 };

    // Act
    const input = toRegisterPlayerInput(body);

    // Assert
    expect(input).toEqual({ email: 'ana@example.com', username: 'ana', password: 'secret-123' });
  });

  it('should_throw_invalid_input_when_the_username_is_missing', () => {
    // Arrange
    const body = { email: 'ana@example.com', password: 'secret-123' };

    // Act
    const act = (): void => {
      toRegisterPlayerInput(body);
    };

    // Assert
    expect(act).toThrow(InvalidInputError);
  });
});

describe('toLoginInput', () => {
  it('should_copy_email_and_password_when_both_are_text', () => {
    // Arrange
    const body = { email: 'ana@example.com', password: 'secret-123' };

    // Act
    const input = toLoginInput(body);

    // Assert
    expect(input).toEqual({ email: 'ana@example.com', password: 'secret-123' });
  });

  it('should_throw_invalid_input_when_the_password_is_not_text', () => {
    // Arrange
    const body = { email: 'ana@example.com', password: 12345678 };

    // Act
    const act = (): void => {
      toLoginInput(body);
    };

    // Assert
    expect(act).toThrow(InvalidInputError);
  });
});
