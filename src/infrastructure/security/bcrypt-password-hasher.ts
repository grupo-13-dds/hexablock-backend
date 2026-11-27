import bcrypt from 'bcryptjs';

import type { IPasswordHasher } from '../../application/ports/i-password-hasher.js';

/** Cost of each hash (2^12 rounds); OWASP asks for at least 10. Tests may pass a lower one to run fast. */
const DEFAULT_COST = 12;

/**
 * Hashes passwords with bcrypt (pure JavaScript, nothing native to compile). The salt goes inside the
 * hash, so the same password gives a different hash each time. bcrypt reads only the first 72 bytes.
 *
 * Adapter pattern: adapts the `bcryptjs` library (the adaptee) to the `IPasswordHasher` port (the target).
 */
export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly cost: number = DEFAULT_COST) {}

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.cost);
  }

  verify(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
