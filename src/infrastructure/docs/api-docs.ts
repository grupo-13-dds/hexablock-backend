import type { INestApplication } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';

import { OPENAPI_DOCUMENT } from './openapi.document.js';

/** Where the Swagger page is served; the raw document is at the same path plus `-json`. */
export const API_DOCS_PATH = 'api/docs';

/** Serves the hand-written OpenAPI document as a Swagger page. */
export function serveApiDocs(app: INestApplication): void {
  SwaggerModule.setup(API_DOCS_PATH, app, OPENAPI_DOCUMENT);
}
