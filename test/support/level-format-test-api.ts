import { expect } from 'vitest';

import type { ILevelContent } from '../../src/domain/levels/i-level-content.js';
import type { ILevelContentPolicy } from '../../src/domain/levels/i-level-content-policy.js';
import type { JsonObject } from '../../src/domain/levels/json.js';
import { InvalidLevelError } from '../../src/domain/levels/level-definition.js';
import { PendingLevelContentPolicy } from '../../src/domain/levels/pending-level-content-policy.js';
import { FitLevelContentPolicy } from '../../src/domain/variants/fit/fit-level-content-policy.js';
import { Failure } from './failure.js';

/**
 * Testing API for the format of a level's content: how the content an admin sends is read and
 * checked. By default, the format of Hexa Fit. `given...` only notes the scene; `when...` reads the
 * content and keeps it or the error; `then...` checks them. Every method returns `this`.
 */
export class LevelFormatTestApi {
  private policy: ILevelContentPolicy = new FitLevelContentPolicy();
  private earlier: JsonObject | null = null;
  private content: ILevelContent | null = null;
  private readonly failure = new Failure();

  /** A game whose level format is not decided yet: its content is kept as it arrives. */
  givenAFormatThatIsStillPending(): this {
    this.policy = new PendingLevelContentPolicy();
    return this;
  }

  /** This content was read before the request. */
  givenTheContentWasRead(json: JsonObject): this {
    this.earlier = json;
    return this;
  }

  whenTheContentIsRead(json: JsonObject): this {
    this.content = this.failure.attemptNow(() => this.policy.parse(json));
    return this;
  }

  /** Someone changes the JSON the content gave them. */
  whenTheReturnedJsonIsModified(): this {
    if (this.earlier !== null) this.content = this.policy.parse(this.earlier);
    Object.assign(this.read().toJson(), { figure: 'tampered' });
    return this;
  }

  /** The content, as the game reads it. */
  thenTheLevelReadsAs(json: JsonObject): this {
    expect(this.read().toJson()).toEqual(json);
    return this;
  }

  thenItIsRefusedBecause(reason: string): this {
    this.failure.expectToBeA(InvalidLevelError, new InvalidLevelError(reason).message);
    return this;
  }

  private read(): ILevelContent {
    if (this.content === null) {
      throw new Error(`No content was read: ${this.failure.message ?? 'it never ran'}`);
    }
    return this.content;
  }
}
