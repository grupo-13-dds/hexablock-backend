/**
 * Injection tokens of the identity use cases. Nest cannot inject an interface by its type, so the
 * controller asks for these and the composition root decides which `IUseCase` stands behind each.
 */
export const REGISTER_PLAYER = Symbol('REGISTER_PLAYER');
export const LOGIN = Symbol('LOGIN');
