import { Actor } from '../../src/application/shared/actor.js';
import { PlayerId } from '../../src/domain/shared/player-id.js';

/** Who makes a request in a test: the same player every time, an admin, or nobody. */
export const ActorMother = {
  player(): Actor {
    return Actor.player(PlayerId.of('player-1'), 'PLAYER');
  },

  admin(): Actor {
    return Actor.player(PlayerId.of('admin-1'), 'ADMIN');
  },

  anonymous(): Actor {
    return Actor.anonymous();
  },
};
