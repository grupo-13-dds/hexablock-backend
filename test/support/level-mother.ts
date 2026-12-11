import type { JsonObject, JsonValue } from '../../src/domain/levels/json.js';
import { LevelDefinition, type LevelDraft } from '../../src/domain/levels/level-definition.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { LevelId } from '../../src/domain/shared/level-id.js';
import { LevelOrder } from '../../src/domain/shared/level-order.js';
import { FitLevelContentPolicy } from '../../src/domain/variants/fit/fit-level-content-policy.js';

/** When the saved levels were last changed: before any change a test makes. */
const EARLIER = new Date('2026-11-09T10:00:00Z');

/** What a test may change in a saved Fit level. */
export interface FitLevelChanges {
  /** Defaults to `fit-<order>`. */
  readonly levelId?: string;
  readonly title?: string;
  readonly difficulty?: number;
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

  /** The content of level `fit-01` with `field` replaced by `value`. */
  fitContentWith(field: string, value: JsonValue): JsonObject {
    return { ...LevelMother.fitContent(), [field]: value };
  },

  /** What an admin sends to save Fit level `fit-<order>` in place `order` (the revision apart). */
  fitDraft(order: number, changes: FitLevelChanges = {}): LevelDraft {
    return {
      id: LevelId.of(changes.levelId ?? `fit-${String(order)}`),
      order: LevelOrder.of(order),
      title: changes.title ?? `Level ${String(order)}`,
      difficulty: changes.difficulty ?? 1,
      published: changes.published ?? true,
      content: new FitLevelContentPolicy().parse(LevelMother.fitContent()),
    };
  },

  /** A saved Fit level `fit-<order>` in place `order`. */
  fit(order: number, changes: FitLevelChanges = {}): LevelDefinition {
    return LevelDefinition.create(
      GameId.of('fit'),
      LevelMother.fitDraft(order, changes),
      changes.revision ?? order,
      EARLIER,
    );
  },
};
