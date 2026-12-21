import type { GamePhase } from "./types";

/** Transições permitidas. Nenhuma etapa pode ser pulada. */
export const TRANSITIONS: Record<GamePhase, GamePhase[]> = {
  LOBBY: ["SHUFFLING"],
  SHUFFLING: ["DEALING"],
  DEALING: ["SELECTING_GOALS"],
  SELECTING_GOALS: ["PLACING_GOALS"],
  PLACING_GOALS: ["REVEALING_GOAL"],
  REVEALING_GOAL: ["SELECTING_PASS"],
  SELECTING_PASS: ["PASSING_CARDS"],
  WAITING_PLAYERS: ["PASSING_CARDS"], // fase de exibição (ver view.ts)
  PASSING_CARDS: ["REVEALING_GOAL", "SCORING"],
  SCORING: ["ROUND_RESULTS"],
  ROUND_RESULTS: ["SHUFFLING", "GAME_OVER"],
  GAME_OVER: [],
};

export function assertTransition(from: GamePhase, to: GamePhase) {
  if (!TRANSITIONS[from].includes(to)) {
    throw new EngineError(`Transição inválida: ${from} → ${to}`);
  }
}

export class EngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EngineError";
  }
}
