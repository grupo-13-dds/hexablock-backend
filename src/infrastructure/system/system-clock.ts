import type { IClock } from '../../application/ports/i-clock.js';

/** The real clock of the machine. Only the infrastructure reads it; the use cases get it through `IClock`. */
export class SystemClock implements IClock {
  now(): Date {
    return new Date();
  }
}
