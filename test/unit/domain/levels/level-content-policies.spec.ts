import { describe, expect, it } from 'vitest';

import { PendingLevelContentPolicy } from '../../../../src/domain/levels/pending-level-content-policy.js';

describe('level content policies', () => {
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
    expect(content.toJson()).toEqual(raw);
  });
});
