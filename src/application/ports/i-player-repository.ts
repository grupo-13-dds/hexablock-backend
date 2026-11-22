import type { Email } from '../../domain/identity/email.js';
import type { Player } from '../../domain/identity/player.js';
import type { Username } from '../../domain/identity/username.js';

/**
 * Where player accounts are kept. Repository pattern: the database hides behind this interface.
 * Two registrations at once could pass the use case's checks, so an implementation must keep emails
 * and usernames unique and reject the second one.
 */
export interface IPlayerRepository {
  findByEmail(email: Email): Promise<Player | null>;
  existsByUsername(username: Username): Promise<boolean>;
  save(player: Player): Promise<void>;
}
