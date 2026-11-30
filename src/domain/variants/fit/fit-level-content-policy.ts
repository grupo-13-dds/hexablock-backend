import type { ILevelContent } from '../../levels/i-level-content.js';
import type { ILevelContentPolicy } from '../../levels/i-level-content-policy.js';
import type { JsonObject, JsonValue } from '../../levels/json.js';
import { InvalidLevelError } from '../../levels/level-definition.js';

/** One hexagon of the board, in the axial coordinates the game client uses; `[q, r]` in JSON. */
interface HexCell {
  readonly q: number;
  readonly r: number;
}

/** The move and time limits that decide a won level's stars (game spec FIT-01, FIT-13). */
interface FitStarBrackets {
  readonly minimumMoves: number;
  readonly secondMoveLimit: number;
  readonly firstTimeLimitSeconds: number;
  readonly secondTimeLimitSeconds: number;
}

/** A checked Fit level: the figure to fill, the pieces in the order they come, and the star limits. */
class FitLevelContent implements ILevelContent {
  constructor(
    private readonly figure: readonly HexCell[],
    private readonly pieces: readonly (readonly HexCell[])[],
    private readonly brackets: FitStarBrackets,
  ) {}

  /** The content in the format the game client reads; a new copy every time. */
  toJson(): JsonObject {
    return {
      figure: this.figure.map(cellToJson),
      pieces: this.pieces.map((piece) => piece.map(cellToJson)),
      brackets: { ...this.brackets },
    };
  }
}

/**
 * Hexa Fit's level content, in the format agreed with the game client (game repository Q-4):
 * `{ figure: [[q, r], …], pieces: [[[q, r], …], …], brackets: { minimumMoves, secondMoveLimit,
 * firstTimeLimitSeconds, secondTimeLimitSeconds } }`.
 * It refuses what the client's `FitLevelJsonMapper` refuses, so the server never serves a level the
 * game would drop: the figure and every piece are non-empty lists of distinct whole-number cells; the
 * pieces cover as many cells as the figure and the minimum moves are at least the pieces (FIT-02);
 * the second move limit is not below the minimum moves, and the time limits are 0 or more with the
 * second not below the first (FIT-01, FIT-13). Whether the pieces really tile the figure is the
 * designer's job (FIT-02), so it is not checked. Fields outside the format are not kept.
 *
 * Strategy pattern: a concrete strategy of `ILevelContentPolicy`.
 */
export class FitLevelContentPolicy implements ILevelContentPolicy {
  parse(raw: JsonObject): ILevelContent {
    const figure = cells(raw['figure'], '"figure"');
    const pieceList = list(raw['pieces'], '"pieces"');
    if (pieceList.length === 0) throw new InvalidLevelError('"pieces" must be a non-empty list');
    const pieces = pieceList.map((piece, index) => cells(piece, `piece ${String(index)}`));

    const covered = pieces.reduce((sum, piece) => sum + piece.length, 0);
    if (covered !== figure.length) {
      throw new InvalidLevelError(
        `the pieces cover ${String(covered)} cells but the figure has ${String(figure.length)}`,
      );
    }
    return new FitLevelContent(figure, pieces, brackets(raw['brackets'], pieces.length));
  }
}

function cells(value: JsonValue | undefined, label: string): readonly HexCell[] {
  const items = list(value, label);
  if (items.length === 0) throw new InvalidLevelError(`${label} must be a non-empty list of cells`);
  const seen = new Set<string>();
  return items.map((item) => {
    const cell = hexCell(item, label);
    const key = `${String(cell.q)},${String(cell.r)}`;
    if (seen.has(key)) {
      throw new InvalidLevelError(`${label} holds the cell [${key}] twice`);
    }
    seen.add(key);
    return cell;
  });
}

function hexCell(value: JsonValue, label: string): HexCell {
  const pair = list(value, `a cell of ${label}`);
  const [q, r] = pair;
  if (pair.length !== 2 || !isWholeNumber(q) || !isWholeNumber(r)) {
    throw new InvalidLevelError(`a cell of ${label} must be [q, r] with whole numbers`);
  }
  return { q, r };
}

function brackets(value: JsonValue | undefined, pieces: number): FitStarBrackets {
  const fields = object(value, '"brackets"');
  const minimumMoves = fields['minimumMoves'];
  const secondMoveLimit = fields['secondMoveLimit'];
  const firstTimeLimitSeconds = fields['firstTimeLimitSeconds'];
  const secondTimeLimitSeconds = fields['secondTimeLimitSeconds'];
  if (
    !isWholeNumber(minimumMoves) ||
    !isWholeNumber(secondMoveLimit) ||
    !isWholeNumber(firstTimeLimitSeconds) ||
    !isWholeNumber(secondTimeLimitSeconds)
  ) {
    throw new InvalidLevelError('"brackets" needs four whole numbers');
  }
  if (minimumMoves < pieces) {
    throw new InvalidLevelError(
      `minimumMoves ${String(minimumMoves)} is below the ${String(pieces)} pieces`,
    );
  }
  if (secondMoveLimit < minimumMoves) {
    throw new InvalidLevelError('secondMoveLimit is below minimumMoves');
  }
  if (firstTimeLimitSeconds < 0 || secondTimeLimitSeconds < firstTimeLimitSeconds) {
    throw new InvalidLevelError(
      'the time limits must be 0 or more, the second not below the first',
    );
  }
  return { minimumMoves, secondMoveLimit, firstTimeLimitSeconds, secondTimeLimitSeconds };
}

function list(value: JsonValue | undefined, label: string): readonly JsonValue[] {
  if (typeof value !== 'object' || value === null || !isJsonList(value)) {
    throw new InvalidLevelError(`${label} must be a list`);
  }
  return value;
}

function object(value: JsonValue | undefined, label: string): JsonObject {
  if (typeof value !== 'object' || value === null || isJsonList(value)) {
    throw new InvalidLevelError(`${label} must be an object`);
  }
  return value;
}

/** `Array.isArray` does not narrow readonly arrays away, so this states the same check as a type guard. */
function isJsonList(value: JsonObject | readonly JsonValue[]): value is readonly JsonValue[] {
  return Array.isArray(value);
}

/**
 * A whole number both sides read the same: a safe integer, since a larger one (1e20) is rounded here
 * and read as a decimal by the game client, which then drops the level.
 */
function isWholeNumber(value: JsonValue | undefined): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

function cellToJson(cell: HexCell): JsonValue {
  return [cell.q, cell.r];
}
