import type { Actor } from './actor.js';

/** What the authorization aspect needs from an input: who makes the request. */
export interface IActorRequest {
  readonly actor: Actor;
}
