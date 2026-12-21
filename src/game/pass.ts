import type { GameCard, PassRecord } from "./types";
import { PASS_SEQUENCE } from "./types";

export function requiredPassCount(passIndex: number): number {
  const n = PASS_SEQUENCE[passIndex];
  if (n === undefined) throw new Error("Etapa de passagem inválida.");
  return n;
}

/** Assento à esquerda (para quem as cartas vão). Ordem lógica no sentido horário. */
export function leftOf(seat: number, total = 4) {
  return (seat + 1) % total;
}
export function rightOf(seat: number, total = 4) {
  return (seat - 1 + total) % total;
}

/**
 * Transferência simultânea e atômica: todos retiram as cartas, depois todos recebem.
 * Retorna novas mãos (não altera as originais).
 */
export function executePass(
  playerIds: string[],
  hands: Record<string, GameCard[]>,
  choices: Record<string, string[]>,
  meta: { round: number; passIndex: number },
): { hands: Record<string, GameCard[]>; records: PassRecord[]; received: Record<string, string[]> } {
  const outgoing: Record<string, GameCard[]> = {};
  const remaining: Record<string, GameCard[]> = {};
  for (const pid of playerIds) {
    const sel = new Set(choices[pid]);
    outgoing[pid] = hands[pid].filter((c) => sel.has(c.id));
    remaining[pid] = hands[pid].filter((c) => !sel.has(c.id));
  }
  const newHands: Record<string, GameCard[]> = {};
  const records: PassRecord[] = [];
  const received: Record<string, string[]> = {};
  playerIds.forEach((pid, seat) => {
    const from = playerIds[rightOf(seat, playerIds.length)];
    newHands[pid] = [...remaining[pid], ...outgoing[from]];
    received[pid] = outgoing[from].map((c) => c.id);
    records.push({
      round: meta.round,
      passIndex: meta.passIndex,
      from: pid,
      to: playerIds[leftOf(seat, playerIds.length)],
      cards: outgoing[pid],
    });
  });
  return { hands: newHands, records, received };
}
