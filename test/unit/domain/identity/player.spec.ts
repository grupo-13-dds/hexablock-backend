import { describe, expect, it } from 'vitest';

import { Email } from '../../../../src/domain/identity/email.js';
import { InvalidPlayerError, Player } from '../../../../src/domain/identity/player.js';
import { Username } from '../../../../src/domain/identity/username.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';

const NOW = new Date('2026-11-12T10:00:00Z');

function registerPlayer(id = 'player-1'): Player {
  return Player.register(
    PlayerId.of(id),
    Email.of('ana@mail.com'),
    Username.of('ana'),
    'hashed-secret',
    NOW,
  );
}

describe('Player', () => {
  it('should_start_as_plain_player_when_registered', () => {
    // Arrange, Act
    const player = registerPlayer();

    // Assert
    expect(player.isAdmin()).toBe(false);
    expect(player.toSnapshot().role).toBe('PLAYER');
  });

  it('should_become_admin_when_admin_is_granted', () => {
    // Arrange
    const player = registerPlayer();

    // Act
    player.grantAdmin();

    // Assert
    expect(player.isAdmin()).toBe(true);
  });

  it('should_reject_player_when_password_hash_is_empty', () => {
    // Arrange, Act and Assert
    expect(() =>
      Player.register(PlayerId.of('p'), Email.of('a@b.co'), Username.of('ana'), '', NOW),
    ).toThrow(InvalidPlayerError);
  });

  it('should_restore_equal_player_when_built_from_its_own_snapshot', () => {
    // Arrange
    const player = registerPlayer();
    player.grantAdmin();

    // Act
    const restored = Player.restore(player.toSnapshot());

    // Assert
    expect(restored.toSnapshot()).toEqual(player.toSnapshot());
    expect(restored.equals(player)).toBe(true);
    expect(restored.equals(registerPlayer('player-2'))).toBe(false);
  });

  it('should_keep_its_registration_date_when_the_given_date_changes_later', () => {
    // Arrange
    const given = new Date(NOW.getTime());
    const player = Player.register(
      PlayerId.of('p'),
      Email.of('a@b.co'),
      Username.of('ana'),
      'h',
      given,
    );

    // Act
    given.setFullYear(2000);

    // Assert
    expect(player.toSnapshot().registeredAt).toEqual(NOW);
  });
});
