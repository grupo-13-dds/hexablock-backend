import { describe, it } from 'vitest';

import { InvalidMetricNameError } from '../../../src/domain/progress/metric-name.js';
import { InvalidMetricSchemaError } from '../../../src/domain/progress/metric-schema.js';
import { InvalidRankingError } from '../../../src/domain/progress/ranking.js';
import {
  GameHasNoLevelsError,
  UnknownGameError,
} from '../../../src/domain/variants/game-catalog.js';
import { InvalidGameVariantError } from '../../../src/domain/variants/game-variant.js';
import { GameCatalogTestApi } from '../../support/game-catalog-test-api.js';

describe('Finding a game', () => {
  it('should_find_each_registered_game_when_asked_by_its_id', () => {
    const api = new GameCatalogTestApi();

    api.whenEveryRegisteredGameIsLookedUp();

    api.thenEveryRegisteredGameIsFound();
  });

  it('should_use_the_game_clients_ids_when_games_are_registered', () => {
    const api = new GameCatalogTestApi();

    api.whenTheGamesAreListed();

    // The same ids as the game client, so both sides name a game the same way.
    api.thenTheGameIdsAre('lines', 'merge', 'fit', 'sort');
  });

  it('should_throw_unknown_game_when_game_id_is_not_registered', () => {
    const api = new GameCatalogTestApi();

    api.whenAGameIsLookedUp('tetris');

    api.thenItFailsWith(UnknownGameError);
  });

  it('should_find_each_game_with_levels_when_asked_for_a_level_based_game', () => {
    const api = new GameCatalogTestApi();

    api.whenEveryGameWithLevelsIsLookedUpForItsLevels();

    api.thenEveryGameWithLevelsIsFound();
  });

  it('should_throw_game_has_no_levels_when_a_game_without_levels_is_asked_for_its_levels', () => {
    const api = new GameCatalogTestApi();

    api.whenEveryGameWithoutLevelsIsLookedUpForItsLevels();

    api.thenItFailsWith(GameHasNoLevelsError);
  });

  it('should_throw_unknown_game_when_a_level_based_game_is_not_registered', () => {
    const api = new GameCatalogTestApi();

    api.whenAGameIsLookedUpForItsLevels('tetris');

    api.thenItFailsWith(UnknownGameError);
  });

  it('should_reject_catalog_when_a_game_is_registered_twice', () => {
    const api = new GameCatalogTestApi();

    api.whenTheCatalogIsBuiltWith({ withoutLevels: ['lines', 'lines'], withLevels: [] });

    api.thenItFailsWith(InvalidGameVariantError);
  });

  it('should_reject_catalog_when_a_game_is_registered_with_and_without_levels', () => {
    const api = new GameCatalogTestApi();

    api.whenTheCatalogIsBuiltWith({ withoutLevels: ['test-puzzle'], withLevels: ['test-puzzle'] });

    api.thenItFailsWith(InvalidGameVariantError);
  });

  it('should_reject_catalog_when_a_game_with_levels_is_registered_without_levels', () => {
    const api = new GameCatalogTestApi();

    api.whenTheCatalogIsBuiltWith({ withoutLevels: ['lines', 'fit'], withLevels: [] });

    api.thenItFailsWith(InvalidGameVariantError);
  });

  it('should_reject_a_game_without_levels_when_its_display_name_is_empty', () => {
    const api = new GameCatalogTestApi();

    api.whenATestGameIsDefinedAs({ name: ' ' });

    api.thenItFailsWith(InvalidGameVariantError);
  });

  it('should_reject_a_game_with_levels_when_its_display_name_is_empty', () => {
    const api = new GameCatalogTestApi();

    api.whenATestGameIsDefinedAs({ name: ' ', withLevels: true });

    api.thenItFailsWith(InvalidGameVariantError);
  });
});

describe('Defining a game', () => {
  it('should_reject_the_game_when_every_metric_is_optional', () => {
    const api = new GameCatalogTestApi();

    api.whenATestGameIsDefinedAs({ metrics: [{ metric: 'moves', min: 1, optional: true }] });

    api.thenItFailsWith(InvalidMetricSchemaError);
  });

  it.each([
    { case: 'no_metrics', metrics: [] },
    {
      case: 'a_metric_twice',
      metrics: [
        { metric: 'moves', min: 0 },
        { metric: 'moves', min: 1 },
      ],
    },
    { case: 'min_above_max', metrics: [{ metric: 'moves', min: 3, max: 1 }] },
  ])('should_reject_the_game_when_its_metric_rules_have_$case', ({ metrics }) => {
    const api = new GameCatalogTestApi();

    api.whenATestGameIsDefinedAs({ metrics });

    api.thenItFailsWith(InvalidMetricSchemaError);
  });

  it('should_reject_the_game_when_its_ranking_has_no_criteria', () => {
    const api = new GameCatalogTestApi();

    api.whenATestGameIsDefinedAs({ ranking: [] });

    api.thenItFailsWith(InvalidRankingError);
  });

  it('should_reject_the_game_when_its_ranking_repeats_a_metric', () => {
    const api = new GameCatalogTestApi();

    api.whenATestGameIsDefinedAs({
      ranking: [
        { metric: 'moves', wins: 'less' },
        { metric: 'moves', wins: 'more' },
      ],
    });

    api.thenItFailsWith(InvalidRankingError);
  });

  it.each(['elapsed_ms', 'Moves'])('should_reject_the_game_when_a_metric_name_is_%s', (metric) => {
    const api = new GameCatalogTestApi();

    api.whenATestGameIsDefinedAs({ ranking: [{ metric, wins: 'less' }] });

    api.thenItFailsWith(InvalidMetricNameError);
  });
});
