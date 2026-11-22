/** New unique ids, from outside, so the format (for example UUID) is not decided here (AGENTS.md rule 4). */
export interface IIdGenerator {
  next(): string;
}
