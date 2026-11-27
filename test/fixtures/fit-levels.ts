import type { JsonObject } from '../../src/domain/levels/json.js';

/**
 * The `content` of level `fit-01`, copied from the game client's `app/assets/levels/fit.json`
 * (repository `grupo-13-dds/hexablock-game`), so the tests check the format the game really reads.
 */
export const FIT_01_CONTENT: JsonObject = {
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
