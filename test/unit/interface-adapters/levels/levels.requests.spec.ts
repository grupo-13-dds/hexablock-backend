import { describe, expect, it } from 'vitest';

import { Actor } from '../../../../src/application/shared/actor.js';
import type { JsonValue } from '../../../../src/domain/levels/json.js';
import {
  toListLevelsInput,
  toUpsertLevelInput,
} from '../../../../src/interface-adapters/levels/levels.requests.js';

const ACTOR = Actor.anonymous();
const LEVEL = {
  order: 1,
  title: 'First steps',
  difficulty: 2,
  published: true,
  content: { board: [1, 2] },
};

describe('toListLevelsInput', () => {
  it('should_ask_from_revision_0_when_there_is_no_since_revision', () => {
    // Arrange
    const sinceRevision = undefined;

    // Act
    const input = toListLevelsInput('fit', sinceRevision);

    // Assert
    expect(input).toEqual({ gameId: 'fit', sinceRevision: 0 });
  });

  it('should_pass_the_revision_when_it_is_sent', () => {
    // Arrange
    const sinceRevision = '4';

    // Act
    const input = toListLevelsInput('fit', sinceRevision);

    // Assert
    expect(input.sinceRevision).toBe(4);
  });
});

describe('toUpsertLevelInput', () => {
  it('should_take_the_level_id_from_the_url_when_the_body_is_well_formed', () => {
    // Arrange
    const body = { ...LEVEL, levelId: 'ignored' };

    // Act
    const input = toUpsertLevelInput('fit', 'fit-1', ACTOR, body);

    // Assert
    expect(input).toEqual({ actor: ACTOR, gameId: 'fit', levelId: 'fit-1', ...LEVEL });
  });

  it.each([
    { body: { ...LEVEL, order: '1' }, message: '"order" must be a number' },
    { body: { ...LEVEL, title: 3 }, message: '"title" must be text' },
    { body: { ...LEVEL, difficulty: null }, message: '"difficulty" must be a number' },
    { body: { ...LEVEL, published: 'yes' }, message: '"published" must be true or false' },
    { body: { ...LEVEL, content: [1] }, message: '"content" must be a JSON object' },
    { body: { order: 1, title: 'a', difficulty: 1, published: true }, message: '"content"' },
  ])('should_throw_invalid_input_when_$message', ({ body, message }) => {
    // Arrange
    const sent: JsonValue = body;

    // Act
    const act = (): void => {
      toUpsertLevelInput('fit', 'fit-1', ACTOR, sent);
    };

    // Assert
    expect(act).toThrow(message);
  });
});
