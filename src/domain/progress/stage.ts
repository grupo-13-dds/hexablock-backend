import { LevelId } from '../shared/level-id.js';

/**
 * Where a mark was made: the whole game (`overall`) or one level.
 * Lines and Merge only have `overall`; Fit and Sort have one stage per level, plus an `overall` the server computes.
 * Immutable and compared by value.
 */
export class Stage {
  private constructor(private readonly level: LevelId | null) {}

  static overall(): Stage {
    return new Stage(null);
  }

  static level(id: LevelId): Stage {
    return new Stage(id);
  }

  /** Rebuilds a stage from its snapshot: a level id, or `null` for `overall`. */
  static restore(level: string | null): Stage {
    return level === null ? Stage.overall() : Stage.level(LevelId.of(level));
  }

  isLevel(): boolean {
    return this.level !== null;
  }

  equals(other: Stage): boolean {
    return this.key() === other.key();
  }

  /** A text key, unique per stage, for maps: `overall` or `level:<id>`. */
  key(): string {
    return this.level === null ? 'overall' : `level:${this.level.toString()}`;
  }

  toSnapshot(): string | null {
    return this.level === null ? null : this.level.toString();
  }
}
