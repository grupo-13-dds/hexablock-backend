import { Prisma } from '../../infrastructure/persistence/generated/client.js';

/** The Prisma code of a write that breaks a unique constraint. */
const UNIQUE_VIOLATION = 'P2002';

/** Whether `error` is a write that broke a unique constraint, such as a second account with the same email. */
export function isUniqueViolation(error: Error): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_VIOLATION;
}
