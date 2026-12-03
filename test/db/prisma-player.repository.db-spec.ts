import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import {
  EmailAlreadyRegisteredError,
  UsernameTakenError,
} from '../../src/application/shared/application-error.js';
import { Email } from '../../src/domain/identity/email.js';
import type { Player } from '../../src/domain/identity/player.js';
import { Username } from '../../src/domain/identity/username.js';
import { PrismaPlayerRepository } from '../../src/interface-adapters/persistence/prisma-player.repository.js';
import { PlayerMother } from '../support/player-mother.js';
import { connect, emptyTables } from './database.js';

const db = connect();
const players = new PrismaPlayerRepository(db);

function player(id: string, email: string, username: string): Player {
  return PlayerMother.registered({ id, email, username });
}

describe('PrismaPlayerRepository', () => {
  beforeEach(async () => {
    await emptyTables(db);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it('should_find_the_saved_player_when_email_matches', async () => {
    // Arrange
    const saved = player('p-1', 'cesar@example.com', 'cesar');
    await players.save(saved);

    // Act
    const found = await players.findByEmail(Email.of('cesar@example.com'));

    // Assert
    expect(found?.toSnapshot()).toEqual(saved.toSnapshot());
  });

  it('should_return_null_when_no_player_has_the_email', async () => {
    // Act
    const found = await players.findByEmail(Email.of('nobody@example.com'));

    // Assert
    expect(found).toBeNull();
  });

  it('should_tell_a_username_exists_when_a_player_has_it', async () => {
    // Arrange
    await players.save(player('p-1', 'cesar@example.com', 'cesar'));

    // Act + Assert
    expect(await players.existsByUsername(Username.of('cesar'))).toBe(true);
    expect(await players.existsByUsername(Username.of('ana'))).toBe(false);
  });

  it('should_keep_the_new_role_when_a_saved_player_is_saved_again', async () => {
    // Arrange
    const saved = player('p-1', 'cesar@example.com', 'cesar');
    await players.save(saved);
    saved.grantAdmin();

    // Act
    await players.save(saved);

    // Assert
    const found = await players.findByEmail(Email.of('cesar@example.com'));
    expect(found?.isAdmin()).toBe(true);
  });

  it('should_throw_email_already_registered_and_keep_the_first_player_when_another_player_has_the_email', async () => {
    // Arrange
    await players.save(player('p-1', 'cesar@example.com', 'cesar'));

    // Act + Assert
    await expect(players.save(player('p-2', 'cesar@example.com', 'other'))).rejects.toBeInstanceOf(
      EmailAlreadyRegisteredError,
    );
    const kept = await players.findByEmail(Email.of('cesar@example.com'));
    expect(kept?.toSnapshot()).toMatchObject({ id: 'p-1', username: 'cesar' });
    expect(await players.existsByUsername(Username.of('other'))).toBe(false);
  });

  it('should_throw_username_taken_and_save_nothing_when_another_player_has_the_username', async () => {
    // Arrange
    await players.save(player('p-1', 'cesar@example.com', 'cesar'));

    // Act + Assert
    await expect(players.save(player('p-2', 'ana@example.com', 'cesar'))).rejects.toBeInstanceOf(
      UsernameTakenError,
    );
    expect(await players.findByEmail(Email.of('ana@example.com'))).toBeNull();
  });
});
