/** Turns a password into an opaque hash and checks a password against it. The algorithm is outside. */
export interface IPasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}
