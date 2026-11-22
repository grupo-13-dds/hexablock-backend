import { describe, expect, it } from 'vitest';

import { readConfig } from '../../../src/infrastructure/config.js';

const VALID = { DATABASE_URL: 'postgresql://localhost/db', JWT_SECRET: 'secret' };

describe('readConfig', () => {
  it('should_use_port_3000_when_port_is_not_set', () => {
    // Act
    const config = readConfig(VALID);

    // Assert
    expect(config).toEqual({
      port: 3000,
      databaseUrl: 'postgresql://localhost/db',
      jwtSecret: 'secret',
    });
  });

  it('should_read_the_port_when_it_is_set', () => {
    // Act + Assert
    expect(readConfig({ ...VALID, PORT: '8080' }).port).toBe(8080);
  });

  it('should_name_every_missing_variable_when_some_are_not_set', () => {
    // Act + Assert
    expect(() => readConfig({ JWT_SECRET: '' })).toThrow(
      'Missing environment variables: DATABASE_URL, JWT_SECRET.',
    );
  });

  it('should_throw_when_the_port_is_not_a_whole_number', () => {
    // Act + Assert
    expect(() => readConfig({ ...VALID, PORT: 'abc' })).toThrow(
      'PORT must be a whole number from 1, got "abc".',
    );
  });
});
