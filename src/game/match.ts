import { createDeck, validateDeck } from "./deck";
import { placeGoals } from "./objectives";
import { executePass, requiredPassCount } from "./pass";
import { secureRng, shuffle, type Rng } from "./random";
import { calculateRoundScore } from "./scoring";
import { EngineError, assertTransition } from "./stateMachine";
import {
  HAND_SIZE,
  MAX_ROUNDS,
  PLAYERS,
  WIN_SCORE,
  type GamePhase,
  type MatchState,
  type PlayerInfo,
  type PlayerRoundScore,
} from "./types";
import { checkIntegrity, validateSelection } from "./validation";

export function createMatch(players: PlayerInfo[]): MatchState {
  if (players.length !== PLAYERS) throw new EngineError("A partida precisa de quatro posições ocupadas.");
  if (new Set(players.map((p) => p.id)).size !== PLAYERS) throw new EngineError("Jogadores repetidos.");
  const totals: Record<string, number> = {};
  const hands: Record<string, never[]> = {};
  for (const p of players) {
    totals[p.id] = 0;
    hands[p.id] = [];
  }
  return {
    version: 0,
    phase: "LOBBY",
    players,
    round: 0,
    passIndex: 0,
    hands,
    goals: [],
    goalChoices: {},
    passChoices: {},
    totals,
    history: [],
    passLog: [],
    lastReceived: {},
    winners: null,
  };
}

function bump(state: MatchState, patch: Partial<MatchState>, to?: GamePhase): MatchState {
  if (to) assertTransition(state.phase, to);
  const next = { ...state, ...patch, phase: to ?? state.phase, version: state.version + 1 };
  checkIntegrity(next);
  return next;
}

export function everyoneChoseGoal(state: MatchState) {
  return state.players.every((p) => !!state.goalChoices[p.id]);
}
export function everyoneConfirmedPass(state: MatchState) {
  return state.players.every((p) => !!state.passChoices[p.id]);
}

/** O que a próxima transição automática exige. `null` = pode avançar. */
export function blockingReason(state: MatchState): string | null {
  if (state.phase === "SELECTING_GOALS" && !everyoneChoseGoal(state)) return "Aguardando objetivos";
  if (state.phase === "SELECTING_PASS" && !everyoneConfirmedPass(state)) return "Aguardando passagens";
  if (state.phase === "GAME_OVER") return "Partida encerrada";
  return null;
}

/** Avança a máquina de estados uma etapa. Única porta de entrada para transições. */
export function advance(state: MatchState, rng: Rng = secureRng): MatchState {
  const reason = blockingReason(state);
  if (reason) throw new EngineError(reason);

  switch (state.phase) {
    case "LOBBY":
      return bump(state, { round: 1 }, "SHUFFLING");

    case "SHUFFLING": {
      const deck = shuffle(createDeck(rng), rng);
      validateDeck(deck);
      const hands: MatchState["hands"] = {};
      state.players.forEach((p, i) => {
        hands[p.id] = deck.slice(i * HAND_SIZE, (i + 1) * HAND_SIZE);
      });
      return bump(
        state,
        { hands, goals: [], goalChoices: {}, passChoices: {}, passIndex: 0, lastReceived: {} },
        "DEALING",
      );
    }

    case "DEALING":
      return bump(state, {}, "SELECTING_GOALS");

    case "SELECTING_GOALS": {
      const chosen: Record<string, MatchState["hands"][string][number]> = {};
      const hands: MatchState["hands"] = {};
      for (const p of state.players) {
        const id = state.goalChoices[p.id]!;
        const card = state.hands[p.id].find((c) => c.id === id);
        if (!card) throw new EngineError("Objetivo escolhido não está na mão.");
        chosen[p.id] = card;
        hands[p.id] = state.hands[p.id].filter((c) => c.id !== id);
      }
      const goals = placeGoals(state.round, state.players, chosen, state.totals, rng);
      return bump(state, { hands, goals }, "PLACING_GOALS");
    }

    case "PLACING_GOALS":
      return reveal(state, 0);

    case "REVEALING_GOAL":
      return bump(state, { passChoices: {} }, "SELECTING_PASS");

    case "SELECTING_PASS": {
      const ids = state.players.map((p) => p.id);
      const required = requiredPassCount(state.passIndex);
      for (const p of state.players) validateSelection(state.hands[p.id], state.passChoices[p.id]!, required);
      const { hands, records, received } = executePass(
        ids,
        state.hands,
        state.passChoices as Record<string, string[]>,
        { round: state.round, passIndex: state.passIndex },
      );
      return bump(
        state,
        { hands, passLog: [...state.passLog, ...records], lastReceived: received },
        "PASSING_CARDS",
      );
    }

    case "PASSING_CARDS":
      if (state.passIndex < 3) return reveal(state, state.passIndex + 1);
      return bump(state, { passChoices: {} }, "SCORING");

    case "SCORING": {
      const goalLetters = state.goals
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((g) => g.card.letter);
      const totals = { ...state.totals };
      const scores: PlayerRoundScore[] = state.players.map((p) => {
        const hand = state.hands[p.id].map((c) => c.letter);
        const { results, total } = calculateRoundScore(hand, goalLetters);
        totals[p.id] = (totals[p.id] ?? 0) + total;
        return { playerId: p.id, hand, goalScores: results, roundTotal: total, accumulatedTotal: totals[p.id] };
      });
      const record = {
        round: state.round,
        goals: state.goals.map((g) => ({ position: g.position, letter: g.card.letter, selectedBy: g.selectedBy })),
        scores,
      };
      return bump(state, { totals, history: [...state.history, record] }, "ROUND_RESULTS");
    }

    case "ROUND_RESULTS": {
      if (isMatchOver(state)) {
        return bump(state, { winners: computeWinners(state) }, "GAME_OVER");
      }
      // Recolhe as 32 cartas: limpa mãos e objetivos antes de embaralhar de novo.
      const hands: MatchState["hands"] = {};
      for (const p of state.players) hands[p.id] = [];
      return bump(
        state,
        { round: state.round + 1, hands, goals: [], goalChoices: {}, passChoices: {}, passIndex: 0, lastReceived: {} },
        "SHUFFLING",
      );
    }

    default:
      throw new EngineError(`Não é possível avançar a partir de ${state.phase}.`);
  }
}

function reveal(state: MatchState, passIndex: number): MatchState {
  const goals = state.goals.map((g) => (g.position === passIndex ? { ...g, revealed: true } : g));
  return bump(state, { goals, passIndex, passChoices: {}, lastReceived: {} }, "REVEALING_GOAL");
}

export function isMatchOver(state: MatchState): boolean {
  if (state.phase !== "ROUND_RESULTS" && state.phase !== "GAME_OVER") return false;
  if (state.round >= MAX_ROUNDS) return true;
  return Object.values(state.totals).some((t) => t >= WIN_SCORE);
}

/** Maior total; desempate pela última rodada; persistindo, vitória compartilhada. */
export function computeWinners(state: MatchState): string[] {
  const ids = state.players.map((p) => p.id);
  const best = Math.max(...ids.map((id) => state.totals[id]));
  let tied = ids.filter((id) => state.totals[id] === best);
  if (tied.length > 1) {
    const last = state.history[state.history.length - 1];
    const lastScore = (id: string) => last?.scores.find((s) => s.playerId === id)?.roundTotal ?? 0;
    const bestLast = Math.max(...tied.map(lastScore));
    tied = tied.filter((id) => lastScore(id) === bestLast);
  }
  return tied;
}

// ───────── Ações dos jogadores ─────────

export function chooseGoal(state: MatchState, playerId: string, cardId: string): MatchState {
  if (state.phase !== "SELECTING_GOALS") throw new EngineError("Não é hora de escolher objetivo.");
  const hand = state.hands[playerId];
  if (!hand) throw new EngineError("Jogador desconhecido.");
  if (state.goalChoices[playerId]) throw new EngineError("Você já confirmou seu objetivo.");
  validateSelection(hand, [cardId], 1);
  return bump(state, { goalChoices: { ...state.goalChoices, [playerId]: cardId } });
}

export function confirmPass(state: MatchState, playerId: string, cardIds: string[]): MatchState {
  if (state.phase !== "SELECTING_PASS") throw new EngineError("Não é hora de passar cartas.");
  const hand = state.hands[playerId];
  if (!hand) throw new EngineError("Jogador desconhecido.");
  if (state.passChoices[playerId]) throw new EngineError("Você já confirmou a passagem.");
  validateSelection(hand, cardIds, requiredPassCount(state.passIndex));
  return bump(state, { passChoices: { ...state.passChoices, [playerId]: [...cardIds] } });
}

/** Avança até a próxima fase que depende de jogadores (útil em testes e simulações). */
export function advanceUntilBlocked(state: MatchState, rng: Rng = secureRng, stopAt: GamePhase[] = []): MatchState {
  let s = state;
  while (!blockingReason(s) && !stopAt.includes(s.phase)) s = advance(s, rng);
  return s;
}
