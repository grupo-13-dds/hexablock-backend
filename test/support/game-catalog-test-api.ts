import { expect } from 'vitest';

import { GameId } from '../../src/domain/shared/game-id.js';
import type { GameCatalog } from '../../src/domain/variants/game-catalog.js';
import type { GameVariant } from '../../src/domain/variants/game-variant.js';
import { REGISTERED_VARIANTS } from '../../src/domain/variants/registered-variants.js';
import { type ErrorType, Failure } from './failure.js';
import {
  type GameIdLists,
  GameCatalogMother,
  type TestGameDefinition,
} from './game-catalog-mother.js';

const ALL_REGISTERED: readonly GameVariant[] = [
  ...REGISTERED_VARIANTS.withoutLevels,
  ...REGISTERED_VARIANTS.withLevels,
];

/**
 * Testing API for the catalog of games: finding a game by its id and defining a game.
 * It is the only place that knows how the catalog and the games are built. `when...` keeps the games
 * found or the errors, `then...` checks them. Every method returns `this`.
 */
export class GameCatalogTestApi {
  private readonly catalog = GameCatalogMother.registered();
  private found: readonly GameVariant[] = [];
  private failures: readonly Failure[] = [];

  whenEveryRegisteredGameIsLookedUp(): this {
    return this.lookUp(ALL_REGISTERED, (catalog, id) => catalog.find(id));
  }

  whenEveryGameWithLevelsIsLookedUpForItsLevels(): this {
    return this.lookUp(REGISTERED_VARIANTS.withLevels, (catalog, id) => catalog.findLevelBased(id));
  }

  whenEveryGameWithoutLevelsIsLookedUpForItsLevels(): this {
    return this.lookUp(REGISTERED_VARIANTS.withoutLevels, (catalog, id) =>
      catalog.findLevelBased(id),
    );
  }

  whenAGameIsLookedUp(gameId: string): this {
    return this.attempt(() => [this.catalog.find(GameId.of(gameId))]);
  }

  whenAGameIsLookedUpForItsLevels(gameId: string): this {
    return this.attempt(() => [this.catalog.findLevelBased(GameId.of(gameId))]);
  }

  whenTheGamesAreListed(): this {
    return this.attempt(() => this.catalog.all());
  }

  /** A catalog is built with these games, each in the list it is given. */
  whenTheCatalogIsBuiltWith(lists: GameIdLists): this {
    return this.attempt(() => GameCatalogMother.withGames(lists).all());
  }

  /** A test game is defined as `definition`. */
  whenATestGameIsDefinedAs(definition: TestGameDefinition): this {
    return this.attempt(() => GameCatalogMother.withTestPuzzle(definition).all());
  }

  /** Every registered game was found, so adding a game needs no change in the test. */
  thenEveryRegisteredGameIsFound(): this {
    expect(this.found).toEqual(ALL_REGISTERED);
    expect(this.catalog.all()).toHaveLength(ALL_REGISTERED.length);
    return this;
  }

  thenEveryGameWithLevelsIsFound(): this {
    expect(this.found).toEqual(REGISTERED_VARIANTS.withLevels);
    return this;
  }

  /** The ids of the games found, in order. */
  thenTheGameIdsAre(...ids: readonly string[]): this {
    expect(this.found.map((variant) => variant.id.toString())).toEqual(ids);
    return this;
  }

  /** Every lookup of the last `when...` failed with `errorType`. */
  thenItFailsWith(errorType: ErrorType): this {
    expect(this.failures.length).toBeGreaterThan(0);
    for (const failure of this.failures) failure.expectToBeA(errorType);
    return this;
  }

  private lookUp(
    variants: readonly GameVariant[],
    find: (catalog: GameCatalog, id: GameId) => GameVariant,
  ): this {
    const results = variants.map((variant) => {
      const failure = new Failure();
      return { failure, found: failure.attemptNow(() => find(this.catalog, variant.id)) };
    });
    this.failures = results.map((result) => result.failure);
    this.found = results.flatMap((result) => (result.found === null ? [] : [result.found]));
    return this;
  }

  private attempt(request: () => readonly GameVariant[]): this {
    const failure = new Failure();
    this.found = failure.attemptNow(request) ?? [];
    this.failures = [failure];
    return this;
  }
}
