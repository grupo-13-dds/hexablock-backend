// Test doubles for the clock, ids, hashing, tokens and logging ports.
import type { IClock } from '../../src/application/ports/i-clock.js';
import type { IIdGenerator } from '../../src/application/ports/i-id-generator.js';
import type { ILogger, LogFields } from '../../src/application/ports/i-logger.js';
import type { IPasswordHasher } from '../../src/application/ports/i-password-hasher.js';
import type { AccessToken, ITokenService } from '../../src/application/ports/i-token-service.js';
import type { Actor } from '../../src/application/shared/actor.js';

const ONE_HOUR_MS = 3_600_000;

/** A clock that only moves when the test says so. */
export class FixedClock implements IClock {
  private current: number;

  constructor(start: Date) {
    this.current = start.getTime();
  }

  now(): Date {
    return new Date(this.current);
  }

  advance(ms: number): void {
    this.current += ms;
  }
}

export class SequentialIdGenerator implements IIdGenerator {
  private count = 0;

  next(): string {
    this.count += 1;
    return `player-${String(this.count)}`;
  }
}

/** Not a real hash: it only lets a test check that the plain password was never stored. */
export class FakePasswordHasher implements IPasswordHasher {
  verifications = 0;

  /** The hash this fake gives `plain`, for a test that stores an account directly. */
  static hashOf(plain: string): string {
    return `hashed:${plain}`;
  }

  hash(plain: string): Promise<string> {
    return Promise.resolve(FakePasswordHasher.hashOf(plain));
  }

  verify(plain: string, hash: string): Promise<boolean> {
    this.verifications += 1;
    return Promise.resolve(hash === `hashed:${plain}`);
  }
}

export class FakeTokenService implements ITokenService {
  readonly issued: Actor[] = [];

  issue(actor: Actor, now: Date): AccessToken {
    this.issued.push(actor);
    return {
      value: `token-for-${actor.playerId().toString()}`,
      expiresAt: new Date(now.getTime() + ONE_HOUR_MS),
    };
  }

  verify(): Actor {
    throw new Error('FakeTokenService.verify is not used by the application tests');
  }
}

export interface LogEntry {
  readonly level: 'info' | 'warn' | 'error';
  readonly event: string;
  readonly fields: LogFields;
}

export class SpyLogger implements ILogger {
  readonly entries: LogEntry[] = [];

  info(event: string, fields: LogFields): void {
    this.entries.push({ level: 'info', event, fields });
  }

  warn(event: string, fields: LogFields): void {
    this.entries.push({ level: 'warn', event, fields });
  }

  error(event: string, fields: LogFields): void {
    this.entries.push({ level: 'error', event, fields });
  }
}
