import { describe, expect, it } from 'vitest';

import { Email, InvalidEmailError } from '../../../../src/domain/identity/email.js';

describe('Email', () => {
  it('should_treat_emails_as_equal_when_only_case_and_spaces_differ', () => {
    // Arrange
    const typed = Email.of('  Ana@Mail.COM ');

    // Act
    const equal = typed.equals(Email.of('ana@mail.com'));

    // Assert
    expect(equal).toBe(true);
    expect(typed.toString()).toBe('ana@mail.com');
  });

  it.each(['', 'ana', 'ana@mail', 'ana @mail.com'])(
    'should_reject_email_when_format_is_invalid_%j',
    (raw) => {
      // Arrange, Act and Assert
      expect(() => Email.of(raw)).toThrow(InvalidEmailError);
    },
  );
});
