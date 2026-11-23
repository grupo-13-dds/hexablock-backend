import { describe, expect, it } from 'vitest';

import { Actor } from '../../../../src/application/shared/actor.js';
import { NotAuthenticatedError } from '../../../../src/application/shared/application-error.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';

describe('Actor', () => {
  it('should_allow_player_actions_when_actor_is_an_admin', () => {
    // Arrange
    const admin = Actor.player(PlayerId.of('admin-1'), 'ADMIN');

    // Act and Assert
    expect(admin.can('PLAYER')).toBe(true);
    expect(admin.can('ADMIN')).toBe(true);
  });

  it('should_refuse_admin_actions_when_actor_is_a_player', () => {
    // Arrange
    const player = Actor.player(PlayerId.of('player-1'), 'PLAYER');

    // Act and Assert
    expect(player.can('PLAYER')).toBe(true);
    expect(player.can('ADMIN')).toBe(false);
  });

  it('should_throw_not_authenticated_when_anonymous_actor_is_asked_for_its_player', () => {
    // Arrange
    const anonymous = Actor.anonymous();

    // Act and Assert
    expect(anonymous.isAuthenticated()).toBe(false);
    expect(anonymous.can('PLAYER')).toBe(false);
    expect(() => anonymous.playerId()).toThrow(NotAuthenticatedError);
    expect(() => anonymous.playerRole()).toThrow(NotAuthenticatedError);
  });
});
