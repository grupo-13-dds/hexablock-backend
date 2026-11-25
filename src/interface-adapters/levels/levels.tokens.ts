/**
 * Injection tokens of the level use cases. Nest cannot inject an interface by its type, so the
 * controller asks for these and the composition root decides which `IUseCase` stands behind each.
 */
export const LIST_LEVELS = Symbol('LIST_LEVELS');
export const UPSERT_LEVEL = Symbol('UPSERT_LEVEL');
