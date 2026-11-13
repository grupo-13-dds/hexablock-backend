import { Module } from '@nestjs/common';

import { HealthController } from '../interface-adapters/health.controller.js';

/** Composition root: the only place that wires the layers together. */
@Module({
  controllers: [HealthController],
})
export class AppModule {}
