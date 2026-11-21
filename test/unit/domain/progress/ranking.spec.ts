import { describe, expect, it } from 'vitest';

import { Mark } from '../../../../src/domain/progress/mark.js';
import { InvalidMetricNameError } from '../../../../src/domain/progress/metric-name.js';
import {
  asc,
  desc,
  InvalidRankingError,
  Ranking,
} from '../../../../src/domain/progress/ranking.js';

const FIT_LEVEL = Ranking.by(desc('stars'), asc('elapsedMs'));

describe('Ranking', () => {
  it('should_prefer_more_stars_when_stars_differ', () => {
    // Arrange
    const three = Mark.of({ stars: 3, elapsedMs: 90000 });
    const two = Mark.of({ stars: 2, elapsedMs: 10000 });

    // Act and Assert
    expect(FIT_LEVEL.isBetter(three, two)).toBe(true);
    expect(FIT_LEVEL.isBetter(two, three)).toBe(false);
  });

  it('should_prefer_less_time_when_stars_are_equal', () => {
    // Arrange
    const fast = Mark.of({ stars: 3, elapsedMs: 30000 });
    const slow = Mark.of({ stars: 3, elapsedMs: 40000 });

    // Act and Assert
    expect(FIT_LEVEL.isBetter(fast, slow)).toBe(true);
    expect(FIT_LEVEL.compare(slow, fast)).toBeGreaterThan(0);
  });

  it('should_not_prefer_either_mark_when_they_tie', () => {
    // Arrange
    const mark = Mark.of({ stars: 2, elapsedMs: 5000 });

    // Act and Assert
    expect(FIT_LEVEL.isBetter(mark, Mark.of({ stars: 2, elapsedMs: 5000 }))).toBe(false);
  });

  it('should_prefer_mark_with_time_when_stars_are_equal_and_only_one_has_time', () => {
    // Arrange
    const timed = Mark.of({ stars: 3, elapsedMs: 90000 });
    const untimed = Mark.of({ stars: 3 });

    // Act and Assert
    expect(FIT_LEVEL.isBetter(timed, untimed)).toBe(true);
    expect(FIT_LEVEL.isBetter(untimed, timed)).toBe(false);
  });

  it('should_tie_when_neither_mark_has_the_criterion_metric', () => {
    // Arrange
    const first = Mark.of({ stars: 2 });

    // Act
    const result = FIT_LEVEL.compare(first, Mark.of({ stars: 2 }));

    // Assert
    expect(result).toBe(0);
  });

  it('should_reject_criterion_when_metric_name_is_not_valid', () => {
    // Arrange, Act and Assert
    expect(() => asc('elapsed_ms')).toThrow(InvalidMetricNameError);
    expect(() => desc('Stars')).toThrow(InvalidMetricNameError);
  });

  it('should_reject_ranking_when_it_has_no_criteria_or_repeats_a_metric', () => {
    // Arrange, Act and Assert
    expect(() => Ranking.by()).toThrow(InvalidRankingError);
    expect(() => Ranking.by(desc('score'), asc('score'))).toThrow(InvalidRankingError);
  });
});
