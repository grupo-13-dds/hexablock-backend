import type { Mark } from './mark.js';
import type { PersonalBest } from './personal-best.js';
import type { Ranking } from './ranking.js';
import type { Stage } from './stage.js';

/**
 * How a game keeps progress: which stages and metrics it accepts, what "better" means in each stage,
 * and whether the overall mark is computed from the level bests.
 *
 * Strategy pattern: `Progress` holds this interface, never a concrete model, so a new game brings
 * its own model without changing `Progress`.
 */
export interface IProgressModel {
  /** Throws a domain error when the game does not accept `mark` in `stage`. */
  assertAdmits(stage: Stage, mark: Mark): void;

  /** The ranking that decides which of two marks in `stage` is better. */
  rankingFor(stage: Stage): Ranking;

  /** The overall mark computed from the level bests, or `null` when this model has none. */
  summarize(levelBests: readonly PersonalBest[]): Mark | null;
}
