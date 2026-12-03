import { describe, expect, it } from 'vitest';

import { InvalidMetricNameError } from '../../../src/domain/progress/metric-name.js';
import { InvalidMetricSchemaError } from '../../../src/domain/progress/metric-schema.js';
import { InvalidRankingError } from '../../../src/domain/progress/ranking.js';
import { PendingLevelContentPolicy } from '../../../src/domain/levels/pending-level-content-policy.js';
import { GameId } from '../../../src/domain/shared/game-id.js';
import { FIT } from '../../../src/domain/variants/fit/fit.variant.js';
import {
  GameCatalog,
  GameHasNoLevelsError,
  UnknownGameError,
} from '../../../src/domain/variants/game-catalog.js';
import { GameVariant, InvalidGameVariantError } from '../../../src/domain/variants/game-variant.js';
import { LevelBasedGameVariant } from '../../../src/domain/variants/level-based-game-variant.js';
import { LINES } from '../../../src/domain/variants/lines/lines.variant.js';
import { REGISTERED_VARIANTS } from '../../../src/domain/variants/registered-variants.js';
import { GameCatalogMother } from '../../support/game-catalog-mother.js';

const ALL_REGISTERED = [...REGISTERED_VARIANTS.withoutLevels, ...REGISTERED_VARIANTS.withLevels];

describe('Finding a game', () => {
  it('should_find_each_registered_game_when_asked_by_its_id', () => {
    // Arrange
    const catalog = new GameCatalog(REGISTERED_VARIANTS);

    // Act
    const found = ALL_REGISTERED.map((variant) => catalog.find(variant.id));

    // Assert: every registered game is found, so adding a game needs no change here.
    expect(found).toEqual(ALL_REGISTERED);
    expect(catalog.all()).toHaveLength(ALL_REGISTERED.length);
  });

  it('should_use_the_game_clients_ids_when_games_are_registered', () => {
    // Arrange
    const catalog = new GameCatalog(REGISTERED_VARIANTS);

    // Act
    const ids = catalog.all().map((variant) => variant.id.toString());

    // Assert: the same ids as the game client, so both sides name a game the same way.
    expect(ids).toEqual(['lines', 'merge', 'fit', 'sort']);
  });

  it('should_throw_unknown_game_when_game_id_is_not_registered', () => {
    // Arrange
    const catalog = new GameCatalog(REGISTERED_VARIANTS);

    // Act and Assert
    expect(() => catalog.find(GameId.of('tetris'))).toThrow(UnknownGameError);
  });

  it('should_find_each_game_with_levels_when_asked_for_a_level_based_game', () => {
    // Arrange
    const catalog = new GameCatalog(REGISTERED_VARIANTS);

    // Act
    const found = REGISTERED_VARIANTS.withLevels.map((variant) =>
      catalog.findLevelBased(variant.id),
    );

    // Assert
    expect(found).toEqual(REGISTERED_VARIANTS.withLevels);
  });

  it('should_throw_game_has_no_levels_when_a_game_without_levels_is_asked_for_its_levels', () => {
    // Arrange
    const catalog = new GameCatalog(REGISTERED_VARIANTS);

    // Act and Assert
    for (const variant of REGISTERED_VARIANTS.withoutLevels) {
      expect(() => catalog.findLevelBased(variant.id)).toThrow(GameHasNoLevelsError);
    }
  });

  it('should_throw_unknown_game_when_a_level_based_game_is_not_registered', () => {
    // Arrange
    const catalog = new GameCatalog(REGISTERED_VARIANTS);

    // Act and Assert
    expect(() => catalog.findLevelBased(GameId.of('tetris'))).toThrow(UnknownGameError);
  });

  it('should_reject_catalog_when_a_game_is_registered_twice', () => {
    // Arrange, Act and Assert
    expect(() => new GameCatalog({ withoutLevels: [LINES, LINES], withLevels: [] })).toThrow(
      InvalidGameVariantError,
    );
  });

  it('should_reject_catalog_when_a_game_is_registered_with_and_without_levels', () => {
    // Arrange
    const twin = new GameVariant(FIT.id, 'Fit without levels', FIT.progressModel);

    // Act and Assert
    expect(() => new GameCatalog({ withoutLevels: [twin], withLevels: [FIT] })).toThrow(
      InvalidGameVariantError,
    );
  });

  it('should_reject_catalog_when_a_game_with_levels_is_registered_without_levels', () => {
    // Arrange
    const lists = { withoutLevels: [LINES, FIT], withLevels: [] };

    // Act and Assert
    expect(() => new GameCatalog(lists)).toThrow(InvalidGameVariantError);
  });

  it('should_reject_variant_when_its_display_name_is_empty', () => {
    // Arrange, Act and Assert
    expect(() => new GameVariant(GameId.of('test-game'), ' ', LINES.progressModel)).toThrow(
      InvalidGameVariantError,
    );
    expect(
      () =>
        new LevelBasedGameVariant(
          GameId.of('test-game'),
          ' ',
          FIT.progressModel,
          new PendingLevelContentPolicy(),
        ),
    ).toThrow(InvalidGameVariantError);
  });
});

describe('Defining a game', () => {
  it('should_reject_the_game_when_every_metric_is_optional', () => {
    expect(() =>
      GameCatalogMother.withTestPuzzle({
        metrics: [{ metric: 'moves', min: 1, optional: true }],
      }),
    ).toThrow(InvalidMetricSchemaError);
  });

  it.each([
    { case: 'no metrics', metrics: [] },
    {
      case: 'a metric twice',
      metrics: [
        { metric: 'moves', min: 0 },
        { metric: 'moves', min: 1 },
      ],
    },
    { case: 'min above max', metrics: [{ metric: 'moves', min: 3, max: 1 }] },
  ])('should_reject_the_game_when_its_metric_rules_have_$case', ({ metrics }) => {
    expect(() => GameCatalogMother.withTestPuzzle({ metrics })).toThrow(InvalidMetricSchemaError);
  });

  it('should_reject_the_game_when_its_ranking_has_no_criteria_or_repeats_a_metric', () => {
    expect(() => GameCatalogMother.withTestPuzzle({ ranking: [] })).toThrow(InvalidRankingError);
    expect(() =>
      GameCatalogMother.withTestPuzzle({
        ranking: [
          { metric: 'moves', wins: 'less' },
          { metric: 'moves', wins: 'more' },
        ],
      }),
    ).toThrow(InvalidRankingError);
  });

  it.each(['elapsed_ms', 'Moves'])('should_reject_the_game_when_a_metric_name_is_%s', (metric) => {
    expect(() => GameCatalogMother.withTestPuzzle({ ranking: [{ metric, wins: 'less' }] })).toThrow(
      InvalidMetricNameError,
    );
  });
});
