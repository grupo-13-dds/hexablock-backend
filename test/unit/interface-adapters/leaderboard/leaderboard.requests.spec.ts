import { describe, expect, it } from 'vitest';

import { InvalidInputError } from '../../../../src/application/shared/application-error.js';
import { toGetLeaderboardInput } from '../../../../src/interface-adapters/leaderboard/leaderboard.requests.js';

describe('toGetLeaderboardInput', () => {
  it('should_use_20_when_there_is_no_limit', () => {
    // Arrange
    const limit = undefined;

    // Act
    const input = toGetLeaderboardInput('fit', 'fit-3', limit);

    // Assert
    expect(input).toEqual({ gameId: 'fit', levelId: 'fit-3', limit: 20 });
  });

  it.each([
    { raw: '1', expected: 1 },
    { raw: '100', expected: 100 },
    { raw: '0', expected: 0 },
  ])('should_pass_$expected_when_the_limit_is_$raw', ({ raw, expected }) => {
    // Arrange
    const limit = raw;

    // Act
    const input = toGetLeaderboardInput('lines', null, limit);

    // Assert
    expect(input.limit).toBe(expected);
  });

  it('should_throw_invalid_input_when_the_limit_passes_100', () => {
    // Arrange
    const limit = '101';

    // Act
    const act = (): void => {
      toGetLeaderboardInput('lines', null, limit);
    };

    // Assert
    expect(act).toThrow('Invalid input: "limit" can be at most 100.');
  });

  it.each<string | readonly string[]>(['abc', '-1', '1.5', ' 5', '', ['5', '6']])(
    'should_throw_invalid_input_when_the_limit_is_%j',
    (raw) => {
      // Arrange
      const limit = raw;

      // Act
      const act = (): void => {
        toGetLeaderboardInput('lines', null, limit);
      };

      // Assert
      expect(act).toThrow(InvalidInputError);
    },
  );
});
