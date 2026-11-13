import type { Mark } from './mark.js';
import type { Ranking } from './ranking.js';
import type { Stage } from './stage.js';

/**
 * The best mark a player has made in one stage, and when.
 * Value object: immutable; a better mark replaces it whole.
 */
export class PersonalBest {
  private readonly at: Date;

  constructor(
    readonly stage: Stage,
    readonly mark: Mark,
    achievedAt: Date,
  ) {
    this.at = new Date(achievedAt.getTime());
  }

  /** When the mark was made; a copy, so nobody can change this best through it. */
  achievedAt(): Date {
    return new Date(this.at.getTime());
  }

  /** Whether `candidate` beats this best under `ranking`; a tie does not. */
  isBeatenBy(candidate: Mark, ranking: Ranking): boolean {
    return ranking.isBetter(candidate, this.mark);
  }
}
