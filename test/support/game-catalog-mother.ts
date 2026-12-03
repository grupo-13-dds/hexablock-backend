import { HighScoreProgressModel } from '../../src/domain/progress/high-score-progress-model.js';
import { type MetricRule, MetricSchema } from '../../src/domain/progress/metric-schema.js';
import { asc, desc, Ranking } from '../../src/domain/progress/ranking.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { GameCatalog } from '../../src/domain/variants/game-catalog.js';
import { GameVariant } from '../../src/domain/variants/game-variant.js';
import { REGISTERED_VARIANTS } from '../../src/domain/variants/registered-variants.js';

/** One ranking criterion of a test game: which metric, and whether more or less of it wins. */
export interface TestCriterion {
  readonly metric: string;
  readonly wins: 'more' | 'less';
}

/** How a test game keeps progress. By default: one `moves` metric, fewer moves win. */
export interface TestGameDefinition {
  readonly metrics?: readonly MetricRule[];
  readonly ranking?: readonly TestCriterion[];
}

/** The games a test runs with. */
export const GameCatalogMother = {
  /** The real games of HexaBlock Suite. */
  registered(): GameCatalog {
    return new GameCatalog(REGISTERED_VARIANTS);
  },

  /**
   * Only `test-puzzle`, a game that is none of the real ones. A test that passes with it shows the
   * code works for any game, with nothing written for one game in particular. Defining it with
   * `definition` checks the rules every game definition must follow.
   */
  withTestPuzzle(definition: TestGameDefinition = {}): GameCatalog {
    const ranking = definition.ranking ?? [{ metric: 'moves', wins: 'less' }];
    const testPuzzle = new GameVariant(
      GameId.of('test-puzzle'),
      'Test puzzle',
      new HighScoreProgressModel(
        MetricSchema.of(definition.metrics ?? [{ metric: 'moves', min: 1 }]),
        Ranking.by(
          ...ranking.map((item) => (item.wins === 'more' ? desc(item.metric) : asc(item.metric))),
        ),
      ),
    );
    return new GameCatalog({ withoutLevels: [testPuzzle], withLevels: [] });
  },
};
