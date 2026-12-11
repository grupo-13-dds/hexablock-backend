import { PendingLevelContentPolicy } from '../../src/domain/levels/pending-level-content-policy.js';
import { HighScoreProgressModel } from '../../src/domain/progress/high-score-progress-model.js';
import { type MetricRule, MetricSchema } from '../../src/domain/progress/metric-schema.js';
import { asc, desc, Ranking } from '../../src/domain/progress/ranking.js';
import { GameId } from '../../src/domain/shared/game-id.js';
import { GameCatalog } from '../../src/domain/variants/game-catalog.js';
import { GameVariant } from '../../src/domain/variants/game-variant.js';
import { LevelBasedGameVariant } from '../../src/domain/variants/level-based-game-variant.js';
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
  /** Defaults to 'Test puzzle'. */
  readonly name?: string;
  /** Defaults to `false`: a game without levels. */
  readonly withLevels?: boolean;
}

/** The ids of the games to register in each list. */
export interface GameIdLists {
  readonly withoutLevels: readonly string[];
  readonly withLevels: readonly string[];
}

/** The ranking of a test game, built from its criteria. */
export function rankingOf(criteria: readonly TestCriterion[]): Ranking {
  return Ranking.by(
    ...criteria.map((item) => (item.wins === 'more' ? desc(item.metric) : asc(item.metric))),
  );
}

const ALL_REGISTERED: readonly GameVariant[] = [
  ...REGISTERED_VARIANTS.withoutLevels,
  ...REGISTERED_VARIANTS.withLevels,
];

function testModel(definition: TestGameDefinition): HighScoreProgressModel {
  return new HighScoreProgressModel(
    MetricSchema.of(definition.metrics ?? [{ metric: 'moves', min: 1 }]),
    rankingOf(definition.ranking ?? [{ metric: 'moves', wins: 'less' }]),
  );
}

function testGame(id: string, definition: TestGameDefinition = {}): GameVariant {
  return new GameVariant(GameId.of(id), definition.name ?? 'Test puzzle', testModel(definition));
}

function testLevelGame(id: string, definition: TestGameDefinition = {}): LevelBasedGameVariant {
  return new LevelBasedGameVariant(
    GameId.of(id),
    definition.name ?? 'Test puzzle',
    testModel(definition),
    new PendingLevelContentPolicy(),
  );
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
    return definition.withLevels === true
      ? new GameCatalog({
          withoutLevels: [],
          withLevels: [testLevelGame('test-puzzle', definition)],
        })
      : new GameCatalog({ withoutLevels: [testGame('test-puzzle', definition)], withLevels: [] });
  },

  /**
   * A catalog with the games of `lists`, in the list each one is given, right or wrong. A registered
   * id gives the real game as it is; any other id gives a test game, with levels in `withLevels`.
   */
  withGames(lists: GameIdLists): GameCatalog {
    return new GameCatalog({
      withoutLevels: lists.withoutLevels.map(
        (id) => ALL_REGISTERED.find((variant) => variant.id.toString() === id) ?? testGame(id),
      ),
      withLevels: lists.withLevels.map(
        (id) =>
          REGISTERED_VARIANTS.withLevels.find((variant) => variant.id.toString() === id) ??
          testLevelGame(id),
      ),
    });
  },
};
