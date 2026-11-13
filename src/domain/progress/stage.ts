import { LevelNumber } from '../shared/level-number.js';

/**
 * Where a mark was made: the whole game (`overall`) or one level.
 * Lines and Merge only have `overall`; Fit has one stage per level, plus an `overall` the server computes.
 * Value object: immutable and compared by value.
 */
export class Stage {
  private constructor(private readonly level: LevelNumber | null) {}

  static overall(): Stage {
    return new Stage(null);
  }

  static level(number: LevelNumber): Stage {
    return new Stage(number);
  }

  /** Rebuilds a stage from its snapshot: a level number, or `null` for `overall`. */
  static restore(level: number | null): Stage {
    return level === null ? Stage.overall() : Stage.level(LevelNumber.of(level));
  }

  isLevel(): boolean {
    return this.level !== null;
  }

  equals(other: Stage): boolean {
    return this.key() === other.key();
  }

  /** A text key, unique per stage, for maps: `overall` or `level:3`. */
  key(): string {
    return this.level === null ? 'overall' : `level:${String(this.level.toNumber())}`;
  }

  toSnapshot(): number | null {
    return this.level === null ? null : this.level.toNumber();
  }
}
