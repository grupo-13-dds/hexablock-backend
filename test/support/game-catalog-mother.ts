import { HighScoreProgressModel } from '../../src/domain/progress/high-score-progress-model.js';
import { MetricSchema } from '../../src/domain/progress/metric-schema.js';
import { asc, Ranking } from '../../src/domain/progress/ranking.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { GameCatalog } from '../../src/domain/variants/game-catalog.js';
import { GameVariant } from '../../src/domain/variants/game-variant.js';
import { REGISTERED_VARIANTS } from '../../src/domain/variants/registered-variants.js';

/** The games a test runs with. */
export const GameCatalogMother = {
  /** The real games of HexaBlock Suite. */
  registered(): GameCatalog {
    return new GameCatalog(REGISTERED_VARIANTS);
  },

  /**
   * Only `test-puzzle`, a game that is none of the real ones: fewer moves win. A test that passes
   * with it shows the code works for any game, with nothing written for one game in particular.
   */
  withTestPuzzle(): GameCatalog {
    const testPuzzle = new GameVariant(
      GameId.of('test-puzzle'),
      'Test puzzle',
      new HighScoreProgressModel(
        MetricSchema.of([{ metric: 'moves', min: 1 }]),
        Ranking.by(asc('moves')),
      ),
    );
    return new GameCatalog({ withoutLevels: [testPuzzle], withLevels: [] });
  },
};
