import { describe, expect, it } from 'vitest';

import { wholeNumberQuery } from '../../../../src/interface-adapters/http/query.js';

describe('wholeNumberQuery', () => {
  it('should_return_the_fallback_when_the_key_is_missing', () => {
    // Arrange
    const raw = undefined;

    // Act
    const value = wholeNumberQuery(raw, 'sinceRevision', 0);

    // Assert
    expect(value).toBe(0);
  });

  it.each([
    { raw: '0', expected: 0 },
    { raw: '7', expected: 7 },
    { raw: '120', expected: 120 },
  ])('should_return_$expected_when_the_value_is_$raw', ({ raw, expected }) => {
    // Arrange
    const sent = raw;

    // Act
    const value = wholeNumberQuery(sent, 'sinceRevision', 0);

    // Assert
    expect(value).toBe(expected);
  });

  it.each<string | readonly string[]>(['abc', '-1', '1.5', ' 5', '', ['5', '6']])(
    'should_throw_invalid_input_when_the_value_is_%j',
    (raw) => {
      // Arrange
      const sent = raw;

      // Act
      const act = (): void => {
        wholeNumberQuery(sent, 'sinceRevision', 0);
      };

      // Assert
      expect(act).toThrow('Invalid input: "sinceRevision" must be a whole number.');
    },
  );
});
