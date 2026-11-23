import { describe, expect, it } from 'vitest';

import { CompletedLevelsProgressModel } from '../../../../src/domain/progress/completed-levels-progress-model.js';
import { InvalidMarkError, Mark } from '../../../../src/domain/progress/mark.js';
import { Progress } from '../../../../src/domain/progress/progress.js';
import { StageNotSupportedError } from '../../../../src/domain/progress/progress-model-errors.js';
import { Stage } from '../../../../src/domain/progress/stage.js';
import { GameId } from '../../../../src/domain/shared/game-id.js';
import { LevelId } from '../../../../src/domain/shared/level-id.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';

const MODEL = new CompletedLevelsProgressModel();
const MONDAY = new Date('2026-11-09T10:00:00Z');
const TUESDAY = new Date('2026-11-10T10:00:00Z');
const COMPLETED = Mark.of({ completed: 1 });
const level = (id: string): Stage => Stage.level(LevelId.of(id));
const startProgress = (): Progress => Progress.start(PlayerId.of('player-1'), GameId.of('sort'));

describe('CompletedLevelsProgressModel', () => {
  it('should_count_completed_levels_overall_when_levels_are_completed', () => {
    // Arrange
    const progress = startProgress();

    // Act
    progress.absorb(
      [
        { stage: level('sort-1'), mark: COMPLETED },
        { stage: level('sort-2'), mark: COMPLETED },
      ],
      MODEL,
      MONDAY,
    );

    // Assert
    expect(progress.bestAt(Stage.overall())?.mark.equals(Mark.of({ levels: 2 }))).toBe(true);
  });

  it('should_keep_first_completion_when_level_is_completed_again', () => {
    // Arrange
    const progress = startProgress();
    progress.absorb([{ stage: level('sort-1'), mark: COMPLETED }], MODEL, MONDAY);

    // Act
    const improved = progress.absorb([{ stage: level('sort-1'), mark: COMPLETED }], MODEL, TUESDAY);

    // Assert
    expect(improved).toEqual([]);
    expect(progress.bestAt(level('sort-1'))?.achievedAt()).toEqual(MONDAY);
  });

  it.each([{ completed: 0 }, { completed: 2 }, { completed: 1, stars: 3 }, { score: 10 }])(
    'should_reject_level_mark_when_it_is_%j',
    (values) => {
      // Arrange
      const progress = startProgress();

      // Act and Assert
      expect(() =>
        progress.absorb([{ stage: level('sort-1'), mark: Mark.of(values) }], MODEL, MONDAY),
      ).toThrow(InvalidMarkError);
    },
  );

  it('should_reject_overall_mark_when_client_sends_it', () => {
    // Arrange
    const progress = startProgress();

    // Act and Assert
    expect(() =>
      progress.absorb([{ stage: Stage.overall(), mark: Mark.of({ levels: 5 }) }], MODEL, MONDAY),
    ).toThrow(StageNotSupportedError);
  });
});
