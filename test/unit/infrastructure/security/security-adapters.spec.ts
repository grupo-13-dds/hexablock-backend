import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';

import { Actor } from '../../../../src/application/shared/actor.js';
import { NotAuthenticatedError } from '../../../../src/application/shared/application-error.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';
import { BcryptPasswordHasher } from '../../../../src/infrastructure/security/bcrypt-password-hasher.js';
import {
  JwtTokenService,
  SESSION_LIFETIME_SECONDS,
} from '../../../../src/infrastructure/security/jwt-token-service.js';

const SECRET = 'a-test-secret-that-is-long-enough-for-hs256';
const NOW = new Date('2026-11-22T10:00:00Z');
const AFTER_EXPIRY = new Date(NOW.getTime() + (SESSION_LIFETIME_SECONDS + 1) * 1000);
const FAST_COST = 4;

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher(FAST_COST);

  it('should_accept_the_password_when_it_is_the_hashed_one', async () => {
    // Arrange
    const hash = await hasher.hash('hexagons1');

    // Act + Assert
    expect(hash).not.toContain('hexagons1');
    expect(await hasher.verify('hexagons1', hash)).toBe(true);
  });

  it('should_refuse_the_password_when_it_is_another_one', async () => {
    // Arrange
    const hash = await hasher.hash('hexagons1');

    // Act + Assert
    expect(await hasher.verify('hexagons2', hash)).toBe(false);
  });

  it('should_give_different_hashes_when_the_same_password_is_hashed_twice', async () => {
    // Act + Assert
    expect(await hasher.hash('hexagons1')).not.toBe(await hasher.hash('hexagons1'));
  });
});

describe('JwtTokenService', () => {
  const tokens = new JwtTokenService(SECRET);
  const admin = Actor.player(PlayerId.of('p-1'), 'ADMIN');

  it('should_give_back_the_same_actor_when_its_token_is_verified', () => {
    // Arrange
    const token = tokens.issue(admin, NOW);

    // Act
    const actor = tokens.verify(token.value, NOW);

    // Assert
    expect(actor.playerId().toString()).toBe('p-1');
    expect(actor.playerRole()).toBe('ADMIN');
  });

  it('should_expire_seven_days_after_now_when_a_token_is_issued', () => {
    // Act
    const token = tokens.issue(admin, NOW);

    // Assert
    expect(token.expiresAt).toEqual(new Date('2026-11-29T10:00:00Z'));
  });

  it('should_throw_when_the_token_has_expired', () => {
    // Arrange
    const token = tokens.issue(admin, NOW);

    // Act + Assert
    expect(() => tokens.verify(token.value, AFTER_EXPIRY)).toThrow();
  });

  it('should_throw_when_the_token_was_signed_with_another_secret', () => {
    // Arrange
    const other = new JwtTokenService('another-secret-that-is-long-enough-too');
    const token = other.issue(admin, NOW);

    // Act + Assert
    expect(() => tokens.verify(token.value, NOW)).toThrow();
  });

  it('should_throw_when_the_token_is_not_a_jwt', () => {
    // Act + Assert
    expect(() => tokens.verify('not-a-token', NOW)).toThrow();
  });

  it('should_throw_when_the_token_has_no_valid_role', () => {
    // Arrange
    const issuedAt = Math.floor(NOW.getTime() / 1000);
    const token = new JwtService({ secret: SECRET }).sign({
      sub: 'p-1',
      role: 'OWNER',
      iat: issuedAt,
      exp: issuedAt + 60,
    });

    // Act + Assert
    expect(() => tokens.verify(token, NOW)).toThrow('The token has no valid role.');
  });

  it('should_throw_when_the_token_has_no_player_id', () => {
    // Arrange
    const issuedAt = Math.floor(NOW.getTime() / 1000);
    const token = new JwtService({ secret: SECRET }).sign({
      role: 'PLAYER',
      iat: issuedAt,
      exp: issuedAt + 60,
    });

    // Act + Assert
    expect(() => tokens.verify(token, NOW)).toThrow('The token has no player id.');
  });

  it('should_throw_not_authenticated_when_issuing_for_an_anonymous_actor', () => {
    // Act + Assert
    expect(() => tokens.issue(Actor.anonymous(), NOW)).toThrow(NotAuthenticatedError);
  });

  it('should_refuse_to_start_when_the_secret_is_too_short', () => {
    // Act + Assert
    expect(() => new JwtTokenService('short')).toThrow(
      'The JWT secret needs at least 32 characters.',
    );
  });
});
