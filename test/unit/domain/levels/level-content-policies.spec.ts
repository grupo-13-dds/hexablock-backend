import { describe, expect, it } from 'vitest';

import {
  GameHasNoLevelsError,
  NoLevelsPolicy,
} from '../../../../src/domain/levels/no-levels-policy.js';
import { PendingLevelContentPolicy } from '../../../../src/domain/levels/pending-level-content-policy.js';

describe('level content policies', () => {
  it('should_throw_game_has_no_levels_when_parsing_content_for_a_game_without_levels', () => {
    // Arrange
    const policy = new NoLevelsPolicy();

    // Act and Assert
    expect(policy.supportsLevels()).toBe(false);
    expect(() => policy.parse()).toThrow(GameHasNoLevelsError);
  });

  it('should_keep_content_as_it_arrived_when_its_format_is_pending', () => {
    // Arrange
    const policy = new PendingLevelContentPolicy();
    const raw = {
      figure: [
        [0, 0],
        [1, 0],
      ],
      pieces: ['bar'],
    };

    // Act
    const content = policy.parse(raw);

    // Assert
    expect(policy.supportsLevels()).toBe(true);
    expect(content.toJson()).toEqual(raw);
  });
});
