import { describe, expect, it } from 'vitest';

import { GameId } from '../../../../src/domain/shared/game-id.js';
import { GameCatalog, UnknownGameError } from '../../../../src/domain/variants/game-catalog.js';
import {
  GameVariant,
  InvalidGameVariantError,
} from '../../../../src/domain/variants/game-variant.js';
import { HEXA_LINES } from '../../../../src/domain/variants/hexa-lines/hexa-lines.variant.js';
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

  it('should_throw_unknown_game_when_game_id_is_not_registered', () => {
    // Arrange
    const catalog = new GameCatalog(REGISTERED_VARIANTS);

    // Act and Assert
    expect(() => catalog.find(GameId.of('hexa-sort'))).toThrow(UnknownGameError);
  });

  it('should_reject_catalog_when_a_game_is_registered_twice', () => {
    // Arrange, Act and Assert
    expect(() => new GameCatalog([HEXA_LINES, HEXA_LINES])).toThrow(InvalidGameVariantError);
  });

  it('should_reject_variant_when_its_display_name_is_empty', () => {
    // Arrange, Act and Assert
    expect(
      () =>
        new GameVariant(
          GameId.of('hexa-x'),
          ' ',
          HEXA_LINES.progressModel,
          HEXA_LINES.levelContent,
        ),
    ).toThrow(InvalidGameVariantError);
  });
});
