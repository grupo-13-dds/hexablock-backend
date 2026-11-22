import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { HealthController } from '../interface-adapters/health.controller.js';
import { ErrorResponseFilter } from '../interface-adapters/http/error-response.filter.js';

/** Composition root: the only place that wires the layers together. */
@Module({
  controllers: [HealthController],
  providers: [{ provide: APP_FILTER, useClass: ErrorResponseFilter }],
})
export class AppModule {}
