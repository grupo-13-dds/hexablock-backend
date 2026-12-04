import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ActorMother } from '../support/actor-mother.js';
import { LevelMother } from '../support/level-mother.js';
import { TestApp } from '../support/test-app.js';

const LEVEL = {
  order: 1,
  title: 'First steps',
  difficulty: 2,
  published: true,
  content: LevelMother.fitContent(),
};

describe('/api/v1/games/:gameId/levels', () => {
  let testApp: TestApp;
  let ADMIN: string;
  let PLAYER: string;

  beforeEach(async () => {
    testApp = await TestApp.start();
    ADMIN = testApp.sessionFor(ActorMother.admin());
    PLAYER = testApp.sessionFor(ActorMother.player());
  });

  afterEach(async () => {
    await testApp.close();
  });

  it('should_answer_200_with_the_level_when_an_admin_puts_a_new_one', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server)
      .put('/api/v1/games/fit/levels/fit-1')
      .set('Authorization', ADMIN)
      .send(LEVEL);

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      gameId: 'fit',
      levelId: 'fit-1',
      order: 1,
      title: 'First steps',
      difficulty: 2,
      published: true,
      revision: 1,
      updatedAt: '2026-11-21T12:00:00.000Z',
      content: LevelMother.fitContent(),
    });
  });

  it('should_list_only_the_newer_levels_when_since_revision_is_sent', async () => {
    // Arrange
    const server = testApp.server;
    const put = (id: string, order: number): request.Test =>
      request(server)
        .put(`/api/v1/games/fit/levels/${id}`)
        .set('Authorization', ADMIN)
        .send({ ...LEVEL, order });
    await put('fit-1', 1);
    await put('fit-2', 2);

    // Act
    const all = await request(server).get('/api/v1/games/fit/levels');
    const newer = await request(server).get('/api/v1/games/fit/levels?sinceRevision=1');

    // Assert
    expect(all.status).toBe(200);
    expect(all.body).toMatchObject({
      gameId: 'fit',
      latestRevision: 2,
      levels: [{ levelId: 'fit-1' }, { levelId: 'fit-2' }],
    });
    expect(newer.body).toMatchObject({ latestRevision: 2, levels: [{ levelId: 'fit-2' }] });
    expect(newer.body).toHaveProperty('levels.length', 1);
  });

  it('should_answer_403_and_save_nothing_when_a_player_puts_a_level', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server)
      .put('/api/v1/games/fit/levels/fit-1')
      .set('Authorization', PLAYER)
      .send(LEVEL);

    // Assert
    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ code: 'FORBIDDEN' });
    expect(testApp.levels.saveCount()).toBe(0);
  });

  it('should_answer_401_and_save_nothing_when_nobody_is_logged_in_and_puts_a_level', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).put('/api/v1/games/fit/levels/fit-1').send(LEVEL);

    // Assert
    expect(response.status).toBe(401);
    expect(testApp.levels.saveCount()).toBe(0);
  });

  it('should_answer_400_and_save_nothing_when_a_new_level_leaves_a_gap_in_the_order', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server)
      .put('/api/v1/games/fit/levels/fit-3')
      .set('Authorization', ADMIN)
      .send({ ...LEVEL, order: 3 });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'LEVEL_ORDER_GAP' });
    expect(testApp.levels.saveCount()).toBe(0);
  });

  it('should_answer_400_with_code_and_message_when_fit_content_breaks_the_format', async () => {
    // Arrange
    const server = testApp.server;
    const pieces = [[[0, 0]], [[0, 0]]];

    // Act
    const response = await request(server)
      .put('/api/v1/games/fit/levels/fit-1')
      .set('Authorization', ADMIN)
      .send({ ...LEVEL, content: { ...LevelMother.fitContent(), pieces } });
    const listed = await request(server).get('/api/v1/games/fit/levels');

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'INVALID_LEVEL',
      message: 'Invalid level: the pieces cover 2 cells but the figure has 5.',
    });
    expect(listed.body).toMatchObject({ latestRevision: 0, levels: [] });
  });

  it('should_answer_422_when_the_game_has_no_levels', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server).get('/api/v1/games/lines/levels');

    // Assert
    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({ code: 'GAME_HAS_NO_LEVELS' });
  });

  it('should_answer_422_and_save_nothing_when_an_admin_puts_a_level_in_a_game_without_levels', async () => {
    // Arrange
    const server = testApp.server;

    // Act
    const response = await request(server)
      .put('/api/v1/games/merge/levels/merge-1')
      .set('Authorization', ADMIN)
      .send(LEVEL);

    // Assert
    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({ code: 'GAME_HAS_NO_LEVELS' });
    expect(testApp.levels.saveCount()).toBe(0);
  });
});
