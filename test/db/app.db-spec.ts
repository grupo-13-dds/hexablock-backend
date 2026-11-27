import 'reflect-metadata';

import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import register from '../../docs/api-examples/01-register.json' with { type: 'json' };
import login from '../../docs/api-examples/02-login.json' with { type: 'json' };
import syncProgress from '../../docs/api-examples/03-sync-progress.json' with { type: 'json' };
import getProgress from '../../docs/api-examples/04-get-progress.json' with { type: 'json' };
import upsertLevel from '../../docs/api-examples/05-upsert-level.json' with { type: 'json' };
import listLevels from '../../docs/api-examples/06-list-levels.json' with { type: 'json' };
import leaderboard from '../../docs/api-examples/07-leaderboard.json' with { type: 'json' };
import levelLeaderboard from '../../docs/api-examples/08-level-leaderboard.json' with { type: 'json' };
import conflict from '../../docs/api-examples/13-error-conflict.json' with { type: 'json' };
import { AppModule } from '../../src/infrastructure/app.module.js';
import { connect, emptyTables } from './database.js';

const JWT_SECRET = 'a-test-secret-that-is-long-enough-for-hs256';

/** A matcher for a body with every field of `example`, whatever their values. */
function sameFieldsAs(example: object): Record<string, ReturnType<typeof expect.anything>> {
  return Object.fromEntries(Object.keys(example).map((key) => [key, expect.anything()]));
}

/** The access token of a session response, read from its raw text so the body stays untyped. */
function accessTokenOf(response: request.Response): string {
  return /"accessToken":"([^"]+)"/.exec(response.text)?.[1] ?? '';
}

/**
 * The success examples of docs/api-examples, replayed in order against the real composition root:
 * PostgreSQL, JWT and bcrypt. Tokens, ids and times are real here, so only the status and the
 * fields of each body are compared with the example.
 */
describe('API over PostgreSQL', () => {
  const db = connect();
  let app: INestApplication<Server>;
  let token = '';

  beforeAll(async () => {
    await emptyTables(db);
    const moduleRef = await Test.createTestingModule({
      imports: [
        AppModule.register({
          port: 0,
          databaseUrl: process.env['DATABASE_URL'] ?? '',
          jwtSecret: JWT_SECRET,
        }),
      ],
    }).compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await db.$disconnect();
  });

  it('should_register_and_log_in_when_the_account_is_new', async () => {
    // Act
    const registered = await request(app.getHttpServer())
      .post(register.request.path)
      .send(register.request.body);
    const loggedIn = await request(app.getHttpServer())
      .post(login.request.path)
      .send(login.request.body);

    // Assert
    expect(registered.status).toBe(register.response.status);
    expect(registered.body).toMatchObject(sameFieldsAs(register.response.body));
    expect(loggedIn.status).toBe(login.response.status);
    expect(loggedIn.body).toMatchObject({ player: { username: 'ana', role: 'PLAYER' } });
    token = accessTokenOf(loggedIn);
    expect(token).not.toBe('');
  });

  it('should_answer_409_when_the_email_is_registered_again', async () => {
    // Act
    const response = await request(app.getHttpServer())
      .post(conflict.request.path)
      .send(conflict.request.body);

    // Assert
    expect(response.status).toBe(conflict.response.status);
    expect(response.body).toEqual(conflict.response.body);
  });

  it('should_keep_the_best_score_when_progress_is_synced_and_read', async () => {
    // Act
    const synced = await request(app.getHttpServer())
      .post(syncProgress.request.path)
      .set('Authorization', `Bearer ${token}`)
      .send(syncProgress.request.body);
    const read = await request(app.getHttpServer())
      .get(getProgress.request.path)
      .set('Authorization', `Bearer ${token}`);

    // Assert
    expect(synced.status).toBe(syncProgress.response.status);
    expect(read.status).toBe(getProgress.response.status);
    expect(read.body).toMatchObject({
      gameId: 'lines',
      bests: [{ levelId: null, metrics: { score: 900 } }],
    });
  });

  it('should_restore_the_best_merge_score_when_progress_is_synced_twice_and_read', async () => {
    // Arrange
    const auth = `Bearer ${token}`;
    await request(app.getHttpServer())
      .post('/api/v1/games/merge/progress/sync')
      .set('Authorization', auth)
      .send({ marks: [{ metrics: { score: 1200 } }] });
    const second = await request(app.getHttpServer())
      .post('/api/v1/games/merge/progress/sync')
      .set('Authorization', auth)
      .send({ marks: [{ metrics: { score: 800 } }] });

    // Act
    const read = await request(app.getHttpServer())
      .get('/api/v1/games/merge/progress')
      .set('Authorization', auth);

    // Assert: the second sync updates the saved row and answers, even with nothing improved.
    expect(second.status).toBe(200);
    expect(second.body).toMatchObject({ improved: [] });
    expect(read.status).toBe(200);
    expect(read.body).toMatchObject({
      gameId: 'merge',
      bests: [{ levelId: null, metrics: { score: 1200 } }],
    });
  });

  it('should_restore_fit_level_bests_and_overall_when_progress_is_synced_and_read', async () => {
    // Arrange
    const auth = `Bearer ${token}`;
    await request(app.getHttpServer())
      .post('/api/v1/games/fit/progress/sync')
      .set('Authorization', auth)
      .send({
        marks: [
          { levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 40000 } },
          { levelId: 'fit-02', metrics: { stars: 3 } },
        ],
      });
    await request(app.getHttpServer())
      .post('/api/v1/games/fit/progress/sync')
      .set('Authorization', auth)
      .send({ marks: [{ levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 30000 } }] });

    // Act
    const read = await request(app.getHttpServer())
      .get('/api/v1/games/fit/progress')
      .set('Authorization', auth);

    // Assert
    expect(read.status).toBe(200);
    expect(read.body).toHaveProperty('bests.length', 3);
    expect(read.body).toMatchObject({ gameId: 'fit' });
    expect(read.body).toHaveProperty(
      'bests',
      expect.arrayContaining([
        expect.objectContaining({ levelId: 'fit-01', metrics: { stars: 2, elapsedMs: 30000 } }),
        expect.objectContaining({ levelId: 'fit-02', metrics: { stars: 3 } }),
        expect.objectContaining({ levelId: null, metrics: { stars: 5, levels: 2 } }),
      ]),
    );
  });

  it('should_list_ana_on_the_leaderboard_when_she_has_a_best', async () => {
    // Act
    const response = await request(app.getHttpServer()).get(leaderboard.request.path);

    // Assert
    expect(response.status).toBe(leaderboard.response.status);
    expect(response.body).toMatchObject({
      gameId: 'lines',
      entries: [{ position: 1, username: 'ana', metrics: { score: 900 } }],
    });
  });

  it('should_save_and_list_a_level_when_an_admin_upserts_it', async () => {
    // Arrange: no endpoint makes an admin, so the test promotes ana in the database and logs in again.
    await db.player.update({ where: { username: 'ana' }, data: { role: 'ADMIN' } });
    const adminLogin = await request(app.getHttpServer())
      .post(login.request.path)
      .send(login.request.body);
    const adminToken = accessTokenOf(adminLogin);

    // Act
    const saved = await request(app.getHttpServer())
      .put(upsertLevel.request.path)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(upsertLevel.request.body);
    const listed = await request(app.getHttpServer()).get(listLevels.request.path);
    const levelBoard = await request(app.getHttpServer()).get(levelLeaderboard.request.path);

    // Assert
    expect(saved.status).toBe(upsertLevel.response.status);
    expect(saved.body).toMatchObject(sameFieldsAs(upsertLevel.response.body));
    expect(listed.status).toBe(listLevels.response.status);
    expect(listed.body).toMatchObject({
      gameId: 'fit',
      levels: [{ levelId: 'fit-1', revision: 1 }],
    });
    expect(levelBoard.status).toBe(levelLeaderboard.response.status);
    expect(levelBoard.body).toMatchObject({ gameId: 'fit', levelId: 'fit-1', entries: [] });
  });
});
