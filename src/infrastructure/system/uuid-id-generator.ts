import { randomUUID } from 'node:crypto';

import type { IIdGenerator } from '../../application/ports/i-id-generator.js';

/** New ids as random UUIDs (version 4), from the crypto module of Node. */
export class UuidIdGenerator implements IIdGenerator {
  next(): string {
    return randomUUID();
  }
}
