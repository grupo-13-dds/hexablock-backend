/** Extra data of a log entry. Never passwords or tokens. */
export type LogFields = Readonly<Record<string, string | number>>;

/** Writes log entries; where they go is decided outside. */
export interface ILogger {
  info(event: string, fields: LogFields): void;
  /** Something expected went wrong, such as a refused login. */
  warn(event: string, fields: LogFields): void;
  /** Something unexpected went wrong. */
  error(event: string, fields: LogFields): void;
}
