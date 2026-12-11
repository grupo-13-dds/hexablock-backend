import { describe, it } from 'vitest';

import type { JsonObject } from '../../../src/domain/levels/json.js';
import { LevelFormatTestApi } from '../../support/level-format-test-api.js';
import { LevelMother } from '../../support/level-mother.js';

const BRACKETS = {
  minimumMoves: 2,
  secondMoveLimit: 5,
  firstTimeLimitSeconds: 30,
  secondTimeLimitSeconds: 60,
};

describe('The Hexa Fit level format', () => {
  it('should_keep_the_level_as_the_game_reads_it_when_content_is_a_real_fit_level', () => {
    const api = new LevelFormatTestApi();

    api.whenTheContentIsRead(LevelMother.fitContent());

    api.thenTheLevelReadsAs(LevelMother.fitContent());
  });

  it('should_leave_out_fields_outside_the_format_when_content_has_extra_fields', () => {
    const api = new LevelFormatTestApi();

    api.whenTheContentIsRead(LevelMother.fitContentWith('hint', 'start on the left'));

    api.thenTheLevelReadsAs(LevelMother.fitContent());
  });

  it('should_keep_its_content_unchanged_when_the_returned_json_is_modified', () => {
    const api = new LevelFormatTestApi().givenTheContentWasRead(LevelMother.fitContent());

    api.whenTheReturnedJsonIsModified();

    api.thenTheLevelReadsAs(LevelMother.fitContent());
  });

  it('should_accept_level_when_limits_are_at_their_lowest_allowed_values', () => {
    // Minimum moves equal to the pieces, second limits equal to the first, no time leeway.
    const tight = LevelMother.fitContentWith('brackets', {
      minimumMoves: 2,
      secondMoveLimit: 2,
      firstTimeLimitSeconds: 0,
      secondTimeLimitSeconds: 0,
    });
    const api = new LevelFormatTestApi();

    api.whenTheContentIsRead(tight);

    api.thenTheLevelReadsAs(tight);
  });

  it.each<{ readonly name: string; readonly content: JsonObject; readonly reason: string }>([
    {
      name: 'the_figure_is_missing',
      content: { pieces: LevelMother.fitContent()['pieces'] ?? [], brackets: BRACKETS },
      reason: '"figure" must be a list',
    },
    {
      name: 'the_figure_is_empty',
      content: LevelMother.fitContentWith('figure', []),
      reason: '"figure" must be a non-empty list of cells',
    },
    {
      name: 'a_cell_is_not_a_pair',
      content: LevelMother.fitContentWith('figure', [[0, 0, 0]]),
      reason: 'a cell of "figure" must be [q, r] with whole numbers',
    },
    {
      name: 'a_cell_is_not_a_list',
      content: LevelMother.fitContentWith('figure', [{ q: 0, r: 0 }]),
      reason: 'a cell of "figure" must be a list',
    },
    {
      name: 'a_cell_has_a_fraction',
      content: LevelMother.fitContentWith('figure', [[0, 0.5]]),
      reason: 'a cell of "figure" must be [q, r] with whole numbers',
    },
    {
      name: 'the_figure_holds_a_cell_twice',
      content: LevelMother.fitContentWith('figure', [
        [0, 0],
        [0, 1],
        [0, 0],
        [1, 2],
        [2, 2],
      ]),
      reason: '"figure" holds the cell [0,0] twice',
    },
    {
      name: 'the_pieces_are_not_a_list',
      content: LevelMother.fitContentWith('pieces', { first: [[0, 0]] }),
      reason: '"pieces" must be a list',
    },
    {
      name: 'there_are_no_pieces',
      content: LevelMother.fitContentWith('pieces', []),
      reason: '"pieces" must be a non-empty list',
    },
    {
      name: 'a_piece_is_empty',
      content: LevelMother.fitContentWith('pieces', [[], [[0, 0]]]),
      reason: 'piece 0 must be a non-empty list of cells',
    },
    {
      name: 'a_piece_holds_a_cell_twice',
      content: LevelMother.fitContentWith('pieces', [
        [
          [0, 0],
          [0, 0],
          [1, 0],
        ],
        [
          [0, 0],
          [0, 1],
        ],
      ]),
      reason: 'piece 0 holds the cell [0,0] twice',
    },
    {
      // Game spec FIT-02: the pieces' cells, added up, equal the figure's.
      name: 'the_pieces_cover_fewer_cells_than_the_figure',
      content: LevelMother.fitContentWith('pieces', [[[0, 0]], [[0, 0]]]),
      reason: 'the pieces cover 2 cells but the figure has 5',
    },
    {
      name: 'the_brackets_are_missing',
      content: {
        figure: LevelMother.fitContent()['figure'] ?? [],
        pieces: LevelMother.fitContent()['pieces'] ?? [],
      },
      reason: '"brackets" must be an object',
    },
    {
      name: 'a_bracket_is_not_a_whole_number',
      content: LevelMother.fitContentWith('brackets', { ...BRACKETS, firstTimeLimitSeconds: '30' }),
      reason: '"brackets" needs four whole numbers',
    },
    {
      name: 'a_bracket_is_too_large_to_be_read_exactly',
      content: LevelMother.fitContentWith('brackets', {
        ...BRACKETS,
        secondTimeLimitSeconds: 1e20,
      }),
      reason: '"brackets" needs four whole numbers',
    },
    {
      name: 'a_cell_is_too_large_to_be_read_exactly',
      content: LevelMother.fitContentWith('figure', [[2 ** 53, 0]]),
      reason: 'a cell of "figure" must be [q, r] with whole numbers',
    },
    {
      // Game spec FIT-02: the minimum moves are at least the number of pieces.
      name: 'the_minimum_moves_are_below_the_pieces',
      content: LevelMother.fitContentWith('brackets', { ...BRACKETS, minimumMoves: 1 }),
      reason: 'minimumMoves 1 is below the 2 pieces',
    },
    {
      // Game spec FIT-01: the second move limit comes after the first.
      name: 'the_second_move_limit_is_below_the_minimum_moves',
      content: LevelMother.fitContentWith('brackets', {
        ...BRACKETS,
        secondMoveLimit: 1,
        minimumMoves: 2,
      }),
      reason: 'secondMoveLimit is below minimumMoves',
    },
    {
      name: 'a_time_limit_is_negative',
      content: LevelMother.fitContentWith('brackets', { ...BRACKETS, firstTimeLimitSeconds: -1 }),
      reason: 'the time limits must be 0 or more, the second not below the first',
    },
    {
      // Game spec FIT-01: the second time limit comes after the first.
      name: 'the_second_time_limit_is_below_the_first',
      content: LevelMother.fitContentWith('brackets', { ...BRACKETS, secondTimeLimitSeconds: 29 }),
      reason: 'the time limits must be 0 or more, the second not below the first',
    },
  ])('should_reject_content_with_invalid_level_when_$name', ({ content, reason }) => {
    const api = new LevelFormatTestApi();

    api.whenTheContentIsRead(content);

    api.thenItIsRefusedBecause(reason);
  });
});

describe('A level format that is still pending', () => {
  it('should_keep_the_content_as_it_arrived_when_the_format_is_pending', () => {
    const raw = {
      figure: [
        [0, 0],
        [1, 0],
      ],
      pieces: ['bar'],
    };
    const api = new LevelFormatTestApi().givenAFormatThatIsStillPending();

    api.whenTheContentIsRead(raw);

    api.thenTheLevelReadsAs(raw);
  });
});
