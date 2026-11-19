import { Controller, Get } from '@nestjs/common';

/** Body of the health check response. */
export interface IHealthResponse {
  readonly status: 'ok';
}

/** Answers whether the service is up, so deploys and CI have a real endpoint to call. */
@Controller('health')
export class HealthController {
  @Get()
  check(): IHealthResponse {
    return { status: 'ok' };
  }
}
