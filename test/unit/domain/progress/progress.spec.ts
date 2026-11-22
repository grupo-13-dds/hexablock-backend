import { describe, expect, it } from 'vitest';

import { HighScoreProgressModel } from '../../../../src/domain/progress/high-score-progress-model.js';
import { LevelStarsProgressModel } from '../../../../src/domain/progress/level-stars-progress-model.js';
import { InvalidMarkError, Mark } from '../../../../src/domain/progress/mark.js';
import { MetricName } from '../../../../src/domain/progress/metric-name.js';
import { MetricSchema } from '../../../../src/domain/progress/metric-schema.js';
import { InvalidProgressError, Progress } from '../../../../src/domain/progress/progress.js';
import { StageNotSupportedError } from '../../../../src/domain/progress/progress-model-errors.js';
import { asc, desc, Ranking } from '../../../../src/domain/progress/ranking.js';
import { Stage } from '../../../../src/domain/progress/stage.js';
import { GameId } from '../../../../src/domain/shared/game-id.js';
import { LevelId } from '../../../../src/domain/shared/level-id.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';

const HIGH_SCORE = new HighScoreProgressModel(
  MetricSchema.of([{ metric: 'score', min: 0 }]),
  Ranking.by(desc('score')),
);
const LEVEL_STARS = new LevelStarsProgressModel(
  MetricSchema.of([
    { metric: 'stars', min: 1, max: 3 },
    { metric: 'elapsedMs', min: 0 },
  ]),
  Ranking.by(desc('stars'), asc('elapsedMs')),
  Ranking.by(desc('stars'), desc('levels')),
);

const MONDAY = new Date('2026-11-09T10:00:00Z');
const TUESDAY = new Date('2026-11-10T10:00:00Z');
const level = (n: number): Stage => Stage.level(LevelId.of(`level-${String(n)}`));
const fitMark = (stars: number, elapsedMs: number): Mark => Mark.of({ stars, elapsedMs });
const startProgress = (game = 'fit'): Progress =>
  Progress.start(PlayerId.of('player-1'), GameId.of(game));

describe('Progress', () => {
  it('should_keep_current_best_when_incoming_mark_is_worse', () => {
    // Arrange
    const progress = startProgress();
    progress.absorb([{ stage: level(3), mark: fitMark(3, 40000) }], LEVEL_STARS, MONDAY);

    // Act
    const improved = progress.absorb(
      [{ stage: level(3), mark: fitMark(1, 10000) }],
      LEVEL_STARS,
      TUESDAY,
    );

    // Assert
    expect(improved).toEqual([]);
    expect(progress.bestAt(level(3))?.mark.equals(fitMark(3, 40000))).toBe(true);
    expect(progress.bestAt(level(3))?.achievedAt()).toEqual(MONDAY);
  });

  it('should_replace_best_when_incoming_mark_is_better', () => {
    // Arrange
    const progress = startProgress('lines');
    progress.absorb(
      [{ stage: Stage.overall(), mark: Mark.of({ score: 100 }) }],
      HIGH_SCORE,
      MONDAY,
    );

    // Act
    const improved = progress.absorb(
      [{ stage: Stage.overall(), mark: Mark.of({ score: 250 }) }],
      HIGH_SCORE,
      TUESDAY,
    );

    // Assert
    expect(improved.map((stage) => stage.key())).toEqual(['overall']);
    expect(progress.bestAt(Stage.overall())?.mark.get(MetricName.of('score'))).toBe(250);
    expect(progress.bestAt(Stage.overall())?.achievedAt()).toEqual(TUESDAY);
  });

  it('should_end_with_the_same_best_when_marks_arrive_in_any_order', () => {
    // Arrange
    const marks = [fitMark(1, 9000), fitMark(3, 50000), fitMark(2, 1000)];
    const forward = startProgress();
    const backward = startProgress();

    // Act
    for (const mark of marks) forward.absorb([{ stage: level(1), mark }], LEVEL_STARS, MONDAY);
    for (const mark of [...marks].reverse())
      backward.absorb([{ stage: level(1), mark }], LEVEL_STARS, MONDAY);

    // Assert
    expect(forward.bestAt(level(1))?.mark.equals(fitMark(3, 50000))).toBe(true);
    expect(backward.bestAt(level(1))?.mark.equals(fitMark(3, 50000))).toBe(true);
  });

  it('should_sum_stars_into_overall_when_level_marks_are_absorbed', () => {
    // Arrange
    const progress = startProgress();

    // Act
    const improved = progress.absorb(
      [
        { stage: level(1), mark: fitMark(3, 30000) },
        { stage: level(2), mark: fitMark(2, 45000) },
      ],
      LEVEL_STARS,
      MONDAY,
    );

    // Assert
    expect(improved.map((stage) => stage.key())).toEqual([
      'level:level-1',
      'level:level-2',
      'overall',
    ]);
    expect(progress.bestAt(Stage.overall())?.mark.toValues()).toEqual({ stars: 5, levels: 2 });
  });

  it('should_change_nothing_when_one_incoming_mark_is_not_admitted', () => {
    // Arrange
    const progress = startProgress();

    // Act and Assert
    expect(() =>
      progress.absorb(
        [
          { stage: level(1), mark: fitMark(3, 30000) },
          { stage: level(2), mark: fitMark(4, 30000) },
        ],
        LEVEL_STARS,
        MONDAY,
      ),
    ).toThrow(InvalidMarkError);
    expect(progress.bestAt(level(1))).toBeNull();
  });

  it('should_reject_stage_when_the_model_does_not_keep_it', () => {
    // Arrange
    const lines = startProgress('lines');
    const fit = startProgress();

    // Act and Assert
    expect(() =>
      lines.absorb([{ stage: level(1), mark: Mark.of({ score: 5 }) }], HIGH_SCORE, MONDAY),
    ).toThrow(StageNotSupportedError);
    expect(() =>
      fit.absorb(
        [{ stage: Stage.overall(), mark: Mark.of({ stars: 9, levels: 3 }) }],
        LEVEL_STARS,
        MONDAY,
      ),
    ).toThrow(StageNotSupportedError);
  });

  it('should_restore_equal_progress_when_built_from_its_own_snapshot', () => {
    // Arrange
    const progress = startProgress();
    progress.absorb([{ stage: level(1), mark: fitMark(2, 20000) }], LEVEL_STARS, MONDAY);

    // Act
    const restored = Progress.restore(progress.toSnapshot());

    // Assert
    expect(restored.toSnapshot()).toEqual(progress.toSnapshot());
    expect(restored.equals(progress)).toBe(true);
    expect(restored.equals(startProgress('lines'))).toBe(false);
  });

  it('should_reject_snapshot_when_a_stage_has_two_bests', () => {
    // Arrange
    const best = { level: 'level-1', metrics: { stars: 1, elapsedMs: 1 }, achievedAt: MONDAY };

    // Act and Assert
    expect(() =>
      Progress.restore({ playerId: 'player-1', gameId: 'fit', bests: [best, best], version: 1 }),
    ).toThrow(InvalidProgressError);
  });

  it('should_start_at_version_0_and_keep_the_version_when_restored', () => {
    // Arrange
    const started = startProgress();

    // Act
    const restored = Progress.restore({ ...started.toSnapshot(), version: 4 });

    // Assert
    expect(started.toSnapshot().version).toBe(0);
    expect(restored.toSnapshot().version).toBe(4);
  });

  it.each([[-1], [1.5]])('should_reject_snapshot_when_the_version_is_%s', (version) => {
    // Act and Assert
    expect(() =>
      Progress.restore({ playerId: 'player-1', gameId: 'fit', bests: [], version }),
    ).toThrow(InvalidProgressError);
  });
});
