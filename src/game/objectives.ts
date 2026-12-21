import { shuffle, type Rng } from "./random";
import type { GameCard, GoalSlot, PlayerInfo } from "./types";

/**
 * Define a posição (PASS 1..4) de cada objetivo.
 * Rodada 1: ordem aleatória.
 * Rodadas seguintes: pela classificação acumulada (1º → PASS 1).
 * Empates: sorteio apenas entre os empatados, nas posições que eles ocupam.
 */
export function placeGoals(
  round: number,
  players: PlayerInfo[],
  chosen: Record<string, GameCard>,
  totals: Record<string, number>,
  rng: Rng,
): GoalSlot[] {
  let order: string[];
  if (round === 1) {
    order = shuffle(players.map((p) => p.id), rng);
  } else {
    order = rankingOrderWithTieShuffle(players.map((p) => p.id), totals, rng);
  }
  return order.map((pid, position) => ({
    position,
    card: chosen[pid],
    selectedBy: pid,
    revealed: false,
  }));
}

export function rankingOrderWithTieShuffle(
  ids: string[],
  totals: Record<string, number>,
  rng: Rng,
): string[] {
  const sorted = ids.slice().sort((a, b) => (totals[b] ?? 0) - (totals[a] ?? 0));
  const out: string[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j < sorted.length && (totals[sorted[j]] ?? 0) === (totals[sorted[i]] ?? 0)) j++;
    out.push(...shuffle(sorted.slice(i, j), rng));
    i = j;
  }
  return out;
}
