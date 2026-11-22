import { describe, expect, it } from 'vitest';

import {
  type ILogSink,
  JsonLineLogger,
} from '../../../../src/infrastructure/system/json-line-logger.js';
import { SystemClock } from '../../../../src/infrastructure/system/system-clock.js';
import { UuidIdGenerator } from '../../../../src/infrastructure/system/uuid-id-generator.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

class MemorySink implements ILogSink {
  readonly outLines: string[] = [];
  readonly errLines: string[] = [];
  out(line: string): void {
    this.outLines.push(line);
  }
  err(line: string): void {
    this.errLines.push(line);
  }
}

describe('SystemClock', () => {
  it('should_return_the_current_time_when_asked', () => {
    // Arrange
    const before = Date.now();

    // Act
    const now = new SystemClock().now().getTime();

    // Assert
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });
});

describe('UuidIdGenerator', () => {
  it('should_return_a_new_v4_uuid_when_asked_twice', () => {
    // Arrange
    const ids = new UuidIdGenerator();

    // Act
    const first = ids.next();
    const second = ids.next();

    // Assert
    expect(first).toMatch(UUID);
    expect(second).toMatch(UUID);
    expect(first).not.toBe(second);
  });
});

describe('JsonLineLogger', () => {
  it('should_write_one_json_line_to_out_when_logging_info', () => {
    // Arrange
    const sink = new MemorySink();

    // Act
    new JsonLineLogger(sink).info('use-case.done', { useCase: 'Login', ms: 3 });

    // Assert
    expect(sink.errLines).toEqual([]);
    expect(JSON.parse(sink.outLines[0] ?? '')).toMatchObject({
      level: 'info',
      event: 'use-case.done',
      useCase: 'Login',
      ms: 3,
    });
  });

  it('should_write_to_err_when_logging_a_warning_or_an_error', () => {
    // Arrange
    const sink = new MemorySink();
    const logger = new JsonLineLogger(sink);

    // Act
    logger.warn('login.refused', {});
    logger.error('use-case.failed', { code: 'X' });

    // Assert
    expect(sink.outLines).toEqual([]);
    expect(sink.errLines).toHaveLength(2);
    expect(sink.errLines[0]).toContain('"level":"warn"');
    expect(sink.errLines[1]).toContain('"level":"error"');
  });
});
