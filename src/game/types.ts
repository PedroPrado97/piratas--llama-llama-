// Tipos centrais do motor do PIRATAS. Nada aqui depende da interface.

export type Letter = "A" | "B" | "C" | "D" | "E" | "F" | "G";
export type CardLetter = Letter;

export const LETTERS: Letter[] = ["A", "B", "C", "D", "E", "F", "G"];

export interface GameCard {
  /** Identificador aleatório: não revela a letra. */
  id: string;
  letter: Letter;
  image: string;
}

export type GamePhase =
  | "LOBBY"
  | "SHUFFLING"
  | "DEALING"
  | "SELECTING_GOALS"
  | "PLACING_GOALS"
  | "REVEALING_GOAL"
  | "SELECTING_PASS"
  | "WAITING_PLAYERS"
  | "PASSING_CARDS"
  | "SCORING"
  | "ROUND_RESULTS"
  | "GAME_OVER";

export type BotDifficulty = "facil" | "medio" | "dificil";

export interface PlayerInfo {
  id: string;
  name: string;
  avatar: string;
  color: string;
  isBot: boolean;
  botDifficulty?: BotDifficulty;
}

export interface GoalSlot {
  /** 0..3 — corresponde a PASS_1..PASS_4 */
  position: number;
  card: GameCard;
  selectedBy: string;
  revealed: boolean;
}

export interface RuleBreakdown {
  pattern: string;
  occurrences: number;
  pointsPerOccurrence: number;
  subtotal: number;
}

export interface GoalScore {
  position: number; // 1..4
  goal: Letter;
  breakdown: RuleBreakdown[];
  total: number;
}

export interface PlayerRoundScore {
  playerId: string;
  hand: Letter[];
  goalScores: GoalScore[];
  roundTotal: number;
  accumulatedTotal: number;
}

export interface RoundRecord {
  round: number;
  goals: { position: number; letter: Letter; selectedBy: string }[];
  scores: PlayerRoundScore[];
}

export interface PassRecord {
  round: number;
  passIndex: number;
  from: string;
  to: string;
  cards: GameCard[];
}

export interface MatchState {
  version: number;
  phase: GamePhase;
  players: PlayerInfo[]; // ordem lógica dos assentos (sentido horário)
  round: number; // 1..4 (0 antes de começar)
  passIndex: number; // 0..3
  hands: Record<string, GameCard[]>;
  goals: GoalSlot[];
  goalChoices: Record<string, string | null>; // cardId escolhido (secreto)
  passChoices: Record<string, string[] | null>; // cardIds escolhidos (secreto)
  totals: Record<string, number>;
  history: RoundRecord[];
  passLog: PassRecord[];
  /** Últimas cartas recebidas por cada jogador (para animação). */
  lastReceived: Record<string, string[]>;
  winners: string[] | null;
}

export const MAX_ROUNDS = 4;
export const WIN_SCORE = 100;
export const HAND_SIZE = 8;
export const PLAYERS = 4;
export const PASS_SEQUENCE = [4, 3, 2, 1] as const;
