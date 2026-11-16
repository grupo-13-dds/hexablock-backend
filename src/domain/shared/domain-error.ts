/** What kind of rule a domain error breaks; the outer layers map it to a response, the domain never does. */
export type ErrorKind = 'validation' | 'not-found' | 'conflict' | 'unsupported';

/**
 * Base of every error the domain throws when a domain rule would break.
 * `code` is stable, so a client can rely on it; `message` is for people.
 */
export abstract class DomainError extends Error {
  readonly code: string;
  readonly kind: ErrorKind;

  protected constructor(code: string, kind: ErrorKind, message: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.kind = kind;
  }
}
