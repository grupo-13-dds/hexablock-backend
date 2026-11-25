import { describe, expect, it } from 'vitest';

import { Email } from '../../../../src/domain/identity/email.js';
import { Player } from '../../../../src/domain/identity/player.js';
import { Username } from '../../../../src/domain/identity/username.js';
import { PlayerId } from '../../../../src/domain/shared/player-id.js';
import { promoteToAdmin } from '../../../../src/infrastructure/scripts/promote-to-admin.js';
import { InMemoryPlayerRepository } from '../../../fakes/in-memory-repositories.js';

const NOW = new Date('2026-11-22T10:00:00Z');

async function playersWithAna(): Promise<InMemoryPlayerRepository> {
  const players = new InMemoryPlayerRepository();
  await players.save(
    Player.register(PlayerId.of('p-1'), Email.of('ana@example.com'), Username.of('ana'), 'h', NOW),
  );
  return players;
}

describe('promoteToAdmin', () => {
  it('should_make_the_account_an_admin_when_the_email_is_registered', async () => {
    // Arrange
    const players = await playersWithAna();

    // Act
    await promoteToAdmin(players, 'Ana@Example.com');

    // Assert
    const ana = await players.findByEmail(Email.of('ana@example.com'));
    expect(ana?.isAdmin()).toBe(true);
  });

  it('should_keep_the_account_an_admin_when_run_twice', async () => {
    // Arrange
    const players = await playersWithAna();
    await promoteToAdmin(players, 'ana@example.com');

    // Act
    await promoteToAdmin(players, 'ana@example.com');

    // Assert
    expect((await players.findByEmail(Email.of('ana@example.com')))?.isAdmin()).toBe(true);
  });

  it('should_throw_when_no_account_has_the_email', async () => {
    // Arrange
    const players = await playersWithAna();

    // Act + Assert
    await expect(promoteToAdmin(players, 'bob@example.com')).rejects.toThrow(
      'No account has the email "bob@example.com"; register it through the API first.',
    );
  });
});
