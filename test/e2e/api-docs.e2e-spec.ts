import 'reflect-metadata';

import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../../src/infrastructure/app.module.js';
import { serveApiDocs } from '../../src/infrastructure/docs/api-docs.js';
import { OPENAPI_DOCUMENT } from '../../src/infrastructure/docs/openapi.document.js';
import { TEST_CONFIG } from './test-config.js';

/** Every `METHOD /path` of an OpenAPI paths object, sorted. */
function operationsOf(paths: object): string[] {
  return Object.entries(paths)
    .flatMap(([path, item]: [string, object]) =>
      Object.keys(item).map((method) => `${method.toUpperCase()} ${path}`),
    )
    .sort();
}

describe('API docs', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.register(TEST_CONFIG)],
    }).compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>();
    serveApiDocs(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should_document_every_route_when_compared_with_the_controllers', () => {
    // Arrange: Swagger can read the routes from the controllers, though not their bodies.
    const scanned = SwaggerModule.createDocument(app, {
      openapi: '3.0.3',
      info: OPENAPI_DOCUMENT.info,
    });

    // Act + Assert
    expect(operationsOf(OPENAPI_DOCUMENT.paths)).toEqual(operationsOf(scanned.paths));
  });

  it('should_serve_the_document_when_its_json_is_requested', async () => {
    // Act
    const response = await request(app.getHttpServer()).get('/api/docs-json');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      openapi: '3.0.3',
      info: { title: 'HexaBlock Suite API' },
    });
  });

  it('should_serve_the_swagger_page_when_it_is_requested', async () => {
    // Act
    const response = await request(app.getHttpServer()).get('/api/docs');

    // Assert
    expect(response.status).toBe(200);
    expect(response.text).toContain('swagger');
  });
});
