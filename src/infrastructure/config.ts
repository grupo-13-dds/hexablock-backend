/** The settings the API needs to start. Read once, at start, from the environment. */
export interface AppConfig {
  readonly port: number;
  readonly databaseUrl: string;
  readonly jwtSecret: string;
}

/** The environment as text values, such as `process.env`. */
export type Environment = Readonly<Record<string, string | undefined>>;

const DEFAULT_PORT = 3000;

/** Builds the config from `env`; throws, naming every missing variable, so a bad deploy fails at start. */
export function readConfig(env: Environment): AppConfig {
  const missing = ['DATABASE_URL', 'JWT_SECRET'].filter((name) => (env[name] ?? '') === '');
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}.`);
  }
  const port = Number(env['PORT'] ?? DEFAULT_PORT);
  if (!Number.isInteger(port) || port < 1) {
    throw new Error(`PORT must be a whole number from 1, got "${env['PORT'] ?? ''}".`);
  }
  return { port, databaseUrl: env['DATABASE_URL'] ?? '', jwtSecret: env['JWT_SECRET'] ?? '' };
}
