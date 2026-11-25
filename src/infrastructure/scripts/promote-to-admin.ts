import type { IPlayerRepository } from '../../application/ports/i-player-repository.js';
import { Email } from '../../domain/identity/email.js';

/**
 * Gives the role ADMIN to the account with `email`, which must have registered through the API first,
 * so no password ever goes into a script or an environment variable. Running it twice changes nothing.
 */
export async function promoteToAdmin(players: IPlayerRepository, email: string): Promise<void> {
  const player = await players.findByEmail(Email.of(email));
  if (player === null) {
    throw new Error(`No account has the email "${email}"; register it through the API first.`);
  }
  player.grantAdmin();
  await players.save(player);
}
