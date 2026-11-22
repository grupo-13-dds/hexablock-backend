import type { ILogger, LogFields } from '../../application/ports/i-logger.js';

type Level = 'info' | 'warn' | 'error';

/** Where the lines go; the standard output and error of the process by default. */
export interface ILogSink {
  out(line: string): void;
  err(line: string): void;
}

const PROCESS_SINK: ILogSink = {
  out: (line) => process.stdout.write(`${line}\n`),
  err: (line) => process.stderr.write(`${line}\n`),
};

/**
 * Writes each entry as one JSON line, such as
 * `{"at":"2026-11-22T10:00:00.000Z","level":"info","event":"use-case.done","useCase":"Login"}`,
 * so a log service can read the fields. Errors and warnings go to the standard error.
 */
export class JsonLineLogger implements ILogger {
  constructor(private readonly sink: ILogSink = PROCESS_SINK) {}

  info(event: string, fields: LogFields): void {
    this.sink.out(this.line('info', event, fields));
  }

  warn(event: string, fields: LogFields): void {
    this.sink.err(this.line('warn', event, fields));
  }

  error(event: string, fields: LogFields): void {
    this.sink.err(this.line('error', event, fields));
  }

  private line(level: Level, event: string, fields: LogFields): string {
    return JSON.stringify({ at: new Date().toISOString(), level, event, ...fields });
  }
}
