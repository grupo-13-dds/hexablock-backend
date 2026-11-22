import type { Role } from '../../domain/identity/role.js';

/** What a client gets after registering or logging in. Plain data. */
export interface SessionView {
  readonly accessToken: string;
  /** ISO 8601 time. */
  readonly expiresAt: string;
  readonly player: {
    readonly id: string;
    readonly username: string;
    readonly role: Role;
  };
}
