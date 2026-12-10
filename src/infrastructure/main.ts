import 'reflect-metadata';

import { existsSync } from 'node:fs';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module.js';
import { readConfig } from './config.js';
import { serveApiDocs } from './docs/api-docs.js';

const ENV_FILE = '.env';

async function bootstrap(): Promise<void> {
  // Local runs read .env; a deploy sets the variables itself and has no such file.
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
  const config = readConfig(process.env);
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(config));
  app.enableShutdownHooks();
  serveApiDocs(app);
  await app.listen(config.port);
}

await bootstrap();
