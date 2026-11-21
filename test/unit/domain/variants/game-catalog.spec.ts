import { describe, expect, it } from 'vitest';

import { GameId } from '../../../../src/domain/shared/game-id.js';
import { GameCatalog, UnknownGameError } from '../../../../src/domain/variants/game-catalog.js';
import {
  GameVariant,
  InvalidGameVariantError,
} from '../../../../src/domain/variants/game-variant.js';
import { LINES } from '../../../../src/domain/variants/lines/lines.variant.js';
import { REGISTERED_VARIANTS } from '../../../../src/domain/variants/registered-variants.js';

describe('GameCatalog', () => {
  it('should_find_each_registered_game_when_asked_by_its_id', () => {
    // Arrange
    const catalog = new GameCatalog(REGISTERED_VARIANTS);

    // Act
    const found = REGISTERED_VARIANTS.map((variant) => catalog.find(variant.id));

    // Assert: every registered game is found, so adding a game needs no change here.
    expect(found).toEqual(REGISTERED_VARIANTS);
    expect(catalog.all()).toHaveLength(REGISTERED_VARIANTS.length);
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

  it('should_reject_catalog_when_a_game_is_registered_twice', () => {
    // Arrange, Act and Assert
    expect(() => new GameCatalog([LINES, LINES])).toThrow(InvalidGameVariantError);
  });

  it('should_reject_variant_when_its_display_name_is_empty', () => {
    // Arrange, Act and Assert
    expect(
      () => new GameVariant(GameId.of('test-game'), ' ', LINES.progressModel, LINES.levelContent),
    ).toThrow(InvalidGameVariantError);
  });
});
