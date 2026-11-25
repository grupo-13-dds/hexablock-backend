/**
 * Injection tokens of the progress use cases. Nest cannot inject an interface by its type, so the
 * controller asks for these and the composition root decides which `IUseCase` stands behind each.
 */
export const GET_PROGRESS = Symbol('GET_PROGRESS');
export const SYNC_PROGRESS = Symbol('SYNC_PROGRESS');
