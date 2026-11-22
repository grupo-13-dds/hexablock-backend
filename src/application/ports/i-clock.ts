/** The current time, from outside, so use cases and tests never read the system clock (AGENTS.md rule 4). */
export interface IClock {
  now(): Date;
}
