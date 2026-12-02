import type { JsonObject } from '../../src/domain/levels/json.js';
import { LevelDefinition } from '../../src/domain/levels/level-definition.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { LevelId } from '../../src/domain/shared/level-id.js';
import { LevelOrder } from '../../src/domain/shared/level-order.js';
import { FitLevelContentPolicy } from '../../src/domain/variants/fit/fit-level-content-policy.js';

/** When the saved levels were last changed: before any change a test makes. */
const EARLIER = new Date('2026-11-09T10:00:00Z');

/** What a test may change in a saved Fit level. */
export interface FitLevelChanges {
  readonly title?: string;
  readonly published?: boolean;
  /** Defaults to the level's order, as if the levels had been saved one after the other. */
  readonly revision?: number;
}

/** Levels of Hexa Fit, valid for its content policy. */
export const LevelMother = {
  /**
   * The `content` of level `fit-01`, copied from the game client's `app/assets/levels/fit.json`
   * (repository `grupo-13-dds/hexablock-game`), so the tests check the format the game really reads.
   */
  fitContent(): JsonObject {
    return {
      figure: [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2],
        [2, 2],
      ],
      pieces: [
        [
          [0, 0],
          [1, -1],
          [2, -2],
        ],
        [
          [0, 0],
          [0, 1],
        ],
      ],
      brackets: {
        minimumMoves: 2,
        secondMoveLimit: 5,
        firstTimeLimitSeconds: 30,
        secondTimeLimitSeconds: 60,
      },
    };
  },

  /** A saved Fit level `fit-<order>` in place `order`. */
  fit(order: number, changes: FitLevelChanges = {}): LevelDefinition {
    return LevelDefinition.create(
      GameId.of('fit'),
      {
        id: LevelId.of(`fit-${String(order)}`),
        order: LevelOrder.of(order),
        title: changes.title ?? `Level ${String(order)}`,
        difficulty: 1,
        published: changes.published ?? true,
        content: new FitLevelContentPolicy().parse(LevelMother.fitContent()),
      },
      changes.revision ?? order,
      EARLIER,
    );
  },
};
