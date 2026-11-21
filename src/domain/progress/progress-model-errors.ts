import { DomainError } from '../shared/domain-error.js';
import type { Stage } from './stage.js';

/** The game does not keep marks in this stage, such as a level stage in Hexa Lines. */
export class StageNotSupportedError extends DomainError {
  constructor(stage: Stage) {
    super(
      'STAGE_NOT_SUPPORTED',
      'unsupported',
      `This game does not accept marks in ${stage.key()}.`,
    );
  }
}

/** A progress model was built with rules that contradict each other; a programming error, caught at startup. */
export class InvalidProgressModelError extends DomainError {
  constructor(reason: string) {
    super('INVALID_PROGRESS_MODEL', 'validation', `Invalid progress model: ${reason}.`);
  }
}
