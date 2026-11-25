/**
 * Injection token of the leaderboard use case. Nest cannot inject an interface by its type, so the
 * controller asks for this and the composition root decides which `IUseCase` stands behind it.
 */
export const GET_LEADERBOARD = Symbol('GET_LEADERBOARD');
