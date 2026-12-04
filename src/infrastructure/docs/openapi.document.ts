import type {
  OpenAPIObject,
  ParameterObject,
  ReferenceObject,
  RequestBodyObject,
  ResponsesObject,
  SchemaObject,
} from '@nestjs/swagger';

import { API_V1 } from '../../interface-adapters/http/api-version.js';
import {
  DEFAULT_LEADERBOARD_LIMIT,
  MAX_LEADERBOARD_LIMIT,
} from '../../interface-adapters/leaderboard/leaderboard.requests.js';
import { MAX_MARKS_PER_SYNC } from '../../interface-adapters/progress/progress.requests.js';

/*
 * The OpenAPI description of the API, written by hand because the request bodies are read by plain
 * functions, not by decorated DTO classes. A test checks that its paths match the routes of the
 * controllers, so a new or renamed route cannot be left undocumented.
 */

type Schema = SchemaObject | ReferenceObject;

const ref = (name: string): ReferenceObject => ({ $ref: `#/components/schemas/${name}` });
const text: SchemaObject = { type: 'string' };
const nullableText: SchemaObject = { type: 'string', nullable: true };
const integer: SchemaObject = { type: 'integer' };
const isoTime: SchemaObject = { type: 'string', format: 'date-time' };
const metrics: SchemaObject = {
  type: 'object',
  additionalProperties: { type: 'integer', minimum: 0 },
  description:
    'Metric values by name; each game accepts its own, such as score, stars or elapsedMs.',
  example: { stars: 3, elapsedMs: 21500 },
};

const gameId: ParameterObject = {
  name: 'gameId',
  in: 'path',
  required: true,
  schema: text,
  example: 'fit',
};
const levelId: ParameterObject = {
  name: 'levelId',
  in: 'path',
  required: true,
  schema: text,
  example: 'fit-1',
};
const limit: ParameterObject = {
  name: 'limit',
  in: 'query',
  required: false,
  schema: {
    type: 'integer',
    minimum: 1,
    maximum: MAX_LEADERBOARD_LIMIT,
    default: DEFAULT_LEADERBOARD_LIMIT,
  },
};
const sinceRevision: ParameterObject = {
  name: 'sinceRevision',
  in: 'query',
  required: false,
  schema: { type: 'integer', minimum: 0, default: 0 },
};
const bearer = [{ bearer: [] }];

const ERRORS: Readonly<Record<number, string>> = {
  400: 'Invalid data, or a body that is not valid JSON (`MALFORMED_REQUEST`)',
  401: 'No session, or an invalid or expired token',
  403: 'The session does not have the needed role',
  404: 'Unknown game',
  409: 'Conflict with existing data',
  413: 'The request body is too large (`PAYLOAD_TOO_LARGE`)',
  415: 'The request body is not JSON (`UNSUPPORTED_MEDIA_TYPE`)',
  422: 'The game does not support this, such as levels in Lines',
  429: 'Too many calls to this endpoint from this IP: more than 10 a minute (`TOO_MANY_REQUESTS`)',
  500: 'Unexpected server failure (`INTERNAL_ERROR`); the message never holds details',
};

function body(schema: Schema): RequestBodyObject {
  return { required: true, content: { 'application/json': { schema } } };
}

/** The errors every operation that takes a request body can also answer. */
const BODY_ERRORS: readonly number[] = [413, 415];

/**
 * The success response and the errors an operation can answer, all errors with `{ code, message }`.
 * Every operation can also fail unexpectedly, so 500 is always listed.
 */
function responses(status: number, schema: Schema, errors: readonly number[]): ResponsesObject {
  const result: ResponsesObject = {
    [String(status)]: { description: 'Success', content: { 'application/json': { schema } } },
  };
  for (const error of [...errors, 500]) {
    result[String(error)] = {
      description: ERRORS[error] ?? 'Error',
      content: { 'application/json': { schema: ref('Error') } },
    };
  }
  return result;
}

function object(properties: Record<string, Schema>, required: string[] = []): SchemaObject {
  return { type: 'object', properties, required };
}

const SCHEMAS: Record<string, SchemaObject> = {
  Error: object({ code: { type: 'string', example: 'INVALID_EMAIL' }, message: text }, [
    'code',
    'message',
  ]),
  RegisterBody: object(
    {
      email: { type: 'string', example: 'ana@example.com' },
      username: { type: 'string', pattern: '^[A-Za-z0-9_]{3,20}$', example: 'ana' },
      password: { type: 'string', minLength: 8, example: 'secret-123' },
    },
    ['email', 'username', 'password'],
  ),
  LoginBody: object({ email: text, password: text }, ['email', 'password']),
  Session: object({
    accessToken: {
      type: 'string',
      description: 'JWT; send it as `Authorization: Bearer <token>`.',
    },
    expiresAt: isoTime,
    player: object({
      id: text,
      username: text,
      role: { type: 'string', enum: ['PLAYER', 'ADMIN'] },
    }),
  }),
  SyncBody: object(
    {
      marks: {
        type: 'array',
        maxItems: MAX_MARKS_PER_SYNC,
        items: object(
          {
            levelId: { ...nullableText, description: 'Missing or null: the whole game.' },
            metrics,
          },
          ['metrics'],
        ),
      },
    },
    ['marks'],
  ),
  Progress: object({
    gameId: text,
    bests: {
      type: 'array',
      items: object({ levelId: nullableText, metrics, achievedAt: isoTime }),
    },
    improved: { type: 'array', items: nullableText },
  }),
  LevelBody: object(
    {
      order: { type: 'integer', minimum: 1 },
      title: { type: 'string', minLength: 1, maxLength: 60 },
      difficulty: { type: 'integer', minimum: 1, maximum: 5 },
      published: { type: 'boolean' },
      content: {
        type: 'object',
        description:
          'The section specific to the game. Hexa Fit: { figure, pieces, brackets } in the format the game client reads (see docs/api-examples/05-upsert-level.json); content that breaks it answers 400 INVALID_LEVEL.',
      },
    },
    ['order', 'title', 'difficulty', 'published', 'content'],
  ),
  Level: object({
    gameId: text,
    levelId: text,
    order: integer,
    title: text,
    difficulty: integer,
    published: { type: 'boolean' },
    revision: integer,
    updatedAt: isoTime,
    content: { type: 'object' },
  }),
  Levels: object({
    gameId: text,
    latestRevision: integer,
    levels: { type: 'array', items: ref('Level') },
  }),
  Leaderboard: object({
    gameId: text,
    levelId: nullableText,
    entries: {
      type: 'array',
      items: object({ position: integer, username: text, metrics, achievedAt: isoTime }),
    },
  }),
};

const games = `/${API_V1}/games/{gameId}`;

export const OPENAPI_DOCUMENT: OpenAPIObject = {
  openapi: '3.0.3',
  info: {
    title: 'HexaBlock Suite API',
    version: '1',
    description:
      'Accounts, progress per game, leaderboards and editable levels. Every error answers `{ code, message }`: the rules of the API, malformed JSON (400 `MALFORMED_REQUEST`), an unknown route (404 `ROUTE_NOT_FOUND`) and unexpected failures (500 `INTERNAL_ERROR`) alike.',
  },
  components: {
    schemas: SCHEMAS,
    securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
  },
  paths: {
    '/health': {
      get: {
        tags: ['health'],
        summary: 'Whether the service is up',
        responses: { 200: { description: 'Up' } },
      },
    },
    [`/${API_V1}/auth/register`]: {
      post: {
        tags: ['auth'],
        summary: 'Create an account and open its first session',
        requestBody: body(ref('RegisterBody')),
        responses: responses(201, ref('Session'), [400, 409, 429, ...BODY_ERRORS]),
      },
    },
    [`/${API_V1}/auth/login`]: {
      post: {
        tags: ['auth'],
        summary: 'Open a session; it lasts 7 days',
        requestBody: body(ref('LoginBody')),
        responses: responses(200, ref('Session'), [400, 401, 429, ...BODY_ERRORS]),
      },
    },
    [`${games}/progress`]: {
      get: {
        tags: ['progress'],
        summary: 'The progress of the caller in one game',
        security: bearer,
        parameters: [gameId],
        responses: responses(200, ref('Progress'), [400, 401, 404]),
      },
    },
    [`${games}/progress/sync`]: {
      post: {
        tags: ['progress'],
        summary: 'Send marks; only the ones that beat a best are kept',
        security: bearer,
        parameters: [gameId],
        requestBody: body(ref('SyncBody')),
        responses: responses(200, ref('Progress'), [400, 401, 404, 409, 422, ...BODY_ERRORS]),
      },
    },
    [`${games}/leaderboard`]: {
      get: {
        tags: ['leaderboard'],
        summary: 'The top players of one game, overall',
        parameters: [gameId, limit],
        responses: responses(200, ref('Leaderboard'), [400, 404]),
      },
    },
    [`${games}/levels/{levelId}/leaderboard`]: {
      get: {
        tags: ['leaderboard'],
        summary: 'The top players of one level',
        parameters: [gameId, levelId, limit],
        responses: responses(200, ref('Leaderboard'), [400, 404, 422]),
      },
    },
    [`${games}/levels`]: {
      get: {
        tags: ['levels'],
        summary: 'The levels changed after a revision, every level by default',
        parameters: [gameId, sinceRevision],
        responses: responses(200, ref('Levels'), [400, 404, 422]),
      },
    },
    [`${games}/levels/{levelId}`]: {
      put: {
        tags: ['levels'],
        summary: 'Create or change a level; admins only',
        security: bearer,
        parameters: [gameId, levelId],
        requestBody: body(ref('LevelBody')),
        responses: responses(200, ref('Level'), [400, 401, 403, 404, 409, 422, ...BODY_ERRORS]),
      },
    },
  },
};
