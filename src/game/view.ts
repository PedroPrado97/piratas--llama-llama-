import { requiredPassCount } from "./pass";
import type { GameCard, GamePhase, Letter, MatchState, PassRecord, PlayerInfo, RoundRecord } from "./types";

/** O que UM jogador pode ver. Nunca contém cartas secretas de outros. */
export interface PlayerView {
  me: string;
  version: number;
  phase: GamePhase;
  round: number;
  passIndex: number;
  requiredPass: number;
  players: PlayerInfo[];
  myHand: GameCard[];
  handCounts: Record<string, number>;
  goals: { position: number; revealed: boolean; letter: Letter | null; cardId: string | null }[];
  myGoal: GameCard | null;
  confirmed: Record<string, boolean>;
  myPassChoice: string[] | null;
  totals: Record<string, number>;
  history: RoundRecord[];
  myPasses: PassRecord[]; // apenas o que eu passei ou recebi
  myLastReceived: string[];
  winners: string[] | null;
}

export function getPlayerView(state: MatchState, me: string): PlayerView {
  const hand = state.hands[me] ?? [];
  const goalChoiceId = state.goalChoices[me] ?? null;
  const myGoalSlot = state.goals.find((g) => g.selectedBy === me);
  const myGoal =
    myGoalSlot?.card ?? (goalChoiceId ? hand.find((c) => c.id === goalChoiceId) ?? null : null);

  const confirmed: Record<string, boolean> = {};
  for (const p of state.players) {
    confirmed[p.id] =
      state.phase === "SELECTING_GOALS"
        ? !!state.goalChoices[p.id]
        : state.phase === "SELECTING_PASS"
          ? !!state.passChoices[p.id]
          : false;
  }

  const handCounts: Record<string, number> = {};
  for (const p of state.players) handCounts[p.id] = state.hands[p.id]?.length ?? 0;

  let phase = state.phase;
  if (phase === "SELECTING_PASS" && state.passChoices[me]) phase = "WAITING_PLAYERS";

  return {
    me,
    version: state.version,
    phase,
    round: state.round,
    passIndex: state.passIndex,
    requiredPass: state.round > 0 ? requiredPassCount(Math.min(state.passIndex, 3)) : 0,
    players: state.players,
    myHand: hand.map((c) => ({ ...c })),
    handCounts,
    goals: state.goals
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((g) => ({
        position: g.position,
        revealed: g.revealed,
        letter: g.revealed ? g.card.letter : null,
        cardId: g.revealed ? g.card.id : null,
      })),
    myGoal: myGoal ? { ...myGoal } : null,
    confirmed,
    myPassChoice: state.passChoices[me] ? [...state.passChoices[me]!] : null,
    totals: { ...state.totals },
    history: state.history,
    myPasses: state.passLog.filter((r) => r.from === me || r.to === me),
    myLastReceived: state.lastReceived[me] ?? [],
    winners: state.winners,
  };
}
