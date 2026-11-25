import { describe, expect, it } from 'vitest';

import { Actor } from '../../../../src/application/shared/actor.js';
import type { JsonValue } from '../../../../src/domain/levels/json.js';
import {
  MAX_MARKS_PER_SYNC,
  toSyncProgressInput,
} from '../../../../src/interface-adapters/progress/progress.requests.js';

const ACTOR = Actor.anonymous();

function sync(body: JsonValue): () => void {
  return (): void => {
    toSyncProgressInput('fit', ACTOR, body);
  };
}

describe('toSyncProgressInput', () => {
  it('should_copy_game_actor_and_marks_when_the_body_is_well_formed', () => {
    // Arrange
    const body = { marks: [{ levelId: 'fit-3', metrics: { stars: 3, elapsedMs: 40000 } }] };

    // Act
    const input = toSyncProgressInput('fit', ACTOR, body);

    // Assert
    expect(input).toEqual({
      actor: ACTOR,
      gameId: 'fit',
      marks: [{ levelId: 'fit-3', metrics: { stars: 3, elapsedMs: 40000 } }],
    });
  });

  it('should_use_null_level_when_the_mark_has_no_level_id', () => {
    // Arrange
    const body = { marks: [{ metrics: { score: 900 } }] };

    // Act
    const input = toSyncProgressInput('lines', ACTOR, body);

    // Assert
    expect(input.marks).toEqual([{ levelId: null, metrics: { score: 900 } }]);
  });

  it('should_accept_an_empty_list_when_there_are_no_marks', () => {
    // Arrange
    const body = { marks: [] };

    // Act
    const input = toSyncProgressInput('fit', ACTOR, body);

    // Assert
    expect(input.marks).toEqual([]);
  });

  it('should_accept_the_cap_when_the_list_has_exactly_the_maximum', () => {
    // Arrange
    const marks = Array.from({ length: MAX_MARKS_PER_SYNC }, () => ({ metrics: { score: 1 } }));

    // Act
    const input = toSyncProgressInput('lines', ACTOR, { marks });

    // Assert
    expect(input.marks).toHaveLength(100);
  });

  it('should_throw_invalid_input_when_the_list_passes_the_maximum', () => {
    // Arrange
    const marks = Array.from({ length: MAX_MARKS_PER_SYNC + 1 }, () => ({ metrics: { score: 1 } }));

    // Act
    const act = sync({ marks });

    // Assert
    expect(act).toThrow('Invalid input: "marks" can hold at most 100 marks.');
  });

  it.each([
    { body: {}, message: '"marks" must be a list' },
    { body: { marks: ['x'] }, message: '"marks[0]" must be a JSON object' },
    { body: { marks: [{ levelId: 3, metrics: {} }] }, message: '"marks[0].levelId" must be text' },
    { body: { marks: [{ levelId: 'a' }] }, message: '"marks[0].metrics" must be a JSON object' },
    {
      body: { marks: [{ metrics: { score: 1 } }, { metrics: { score: '9' } }] },
      message: '"marks[1].metrics.score" must be a number',
    },
  ])('should_say_where_the_problem_is_when_$message', ({ body, message }) => {
    // Arrange
    const sent: JsonValue = body;

    // Act
    const act = sync(sent);

    // Assert
    expect(act).toThrow(message);
  });
});
