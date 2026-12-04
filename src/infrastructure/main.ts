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
  // The host's proxy sits in front of the API: trust one hop, so the client's IP (which the rate
  // limit counts) is the one that proxy saw, and a forged X-Forwarded-For cannot replace it.
  app.set('trust proxy', 1);
  app.enableShutdownHooks();
  serveApiDocs(app);
  await app.listen(config.port);
}

await bootstrap();
