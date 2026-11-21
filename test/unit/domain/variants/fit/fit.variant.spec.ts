import { describe, expect, it } from 'vitest';

import { Mark } from '../../../../../src/domain/progress/mark.js';
import { Progress } from '../../../../../src/domain/progress/progress.js';
import { Stage } from '../../../../../src/domain/progress/stage.js';
import { LevelId } from '../../../../../src/domain/shared/level-id.js';
import { PlayerId } from '../../../../../src/domain/shared/player-id.js';
import { FIT } from '../../../../../src/domain/variants/fit/fit.variant.js';

const MONDAY = new Date('2026-11-09T10:00:00Z');
const TUESDAY = new Date('2026-11-10T10:00:00Z');
const LEVEL = Stage.level(LevelId.of('fit-01'));
const startProgress = (): Progress => Progress.start(PlayerId.of('player-1'), FIT.id);

describe('Hexa Fit variant', () => {
  it('should_accept_level_mark_when_client_sends_no_time', () => {
    // Arrange
    const progress = startProgress();

    // Act
    const improved = progress.absorb(
      [{ stage: LEVEL, mark: Mark.of({ stars: 2 }) }],
      FIT.progressModel,
      MONDAY,
    );

    // Assert
    expect(improved.map((stage) => stage.key())).toEqual(['level:fit-01', 'overall']);
  });

  it('should_replace_untimed_best_when_same_stars_arrive_with_time', () => {
    // Arrange
    const progress = startProgress();
    progress.absorb([{ stage: LEVEL, mark: Mark.of({ stars: 3 }) }], FIT.progressModel, MONDAY);

    // Act
    progress.absorb(
      [{ stage: LEVEL, mark: Mark.of({ stars: 3, elapsedMs: 42000 }) }],
      FIT.progressModel,
      TUESDAY,
    );

    // Assert
    expect(progress.bestAt(LEVEL)?.mark.equals(Mark.of({ stars: 3, elapsedMs: 42000 }))).toBe(true);
  });
});
