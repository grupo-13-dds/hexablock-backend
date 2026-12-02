import { Email } from '../../src/domain/identity/email.js';
import { Player } from '../../src/domain/identity/player.js';
import { Username } from '../../src/domain/identity/username.js';
import { PlayerId } from '../../src/domain/shared/player-id.js';

/** When the accounts were registered: before anything a test does. */
const EARLIER = new Date('2026-11-09T10:00:00Z');

/** What a test may change in a registered account. */
export interface PlayerChanges {
  readonly id?: string;
  readonly email?: string;
  readonly username?: string;
  readonly passwordHash?: string;
}

/** Registered accounts. By default the player of `ActorMother.player()` (`player-1`). */
export const PlayerMother = {
  registered(changes: PlayerChanges = {}): Player {
    return Player.register(
      PlayerId.of(changes.id ?? 'player-1'),
      Email.of(changes.email ?? 'cesar@example.com'),
      Username.of(changes.username ?? 'cesar'),
      changes.passwordHash ?? 'a-password-hash',
      EARLIER,
    );
  },

  admin(changes: PlayerChanges = {}): Player {
    const player = PlayerMother.registered({ id: 'admin-1', ...changes });
    player.grantAdmin();
    return player;
  },
};
