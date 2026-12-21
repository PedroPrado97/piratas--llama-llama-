import { DECK_SIZE } from "./deck";
import { EngineError } from "./stateMachine";
import type { GameCard, MatchState } from "./types";

/** Valida uma seleção de cartas: existentes na mão, sem repetição, quantidade exata. */
export function validateSelection(hand: GameCard[], cardIds: string[], required: number) {
  if (!Array.isArray(cardIds)) throw new EngineError("Seleção inválida.");
  if (cardIds.length !== required) {
    throw new EngineError(`Selecione exatamente ${required} carta${required > 1 ? "s" : ""}.`);
  }
  if (new Set(cardIds).size !== cardIds.length) {
    throw new EngineError("A mesma carta não pode ser selecionada duas vezes.");
  }
  const ids = new Set(hand.map((c) => c.id));
  for (const id of cardIds) {
    if (!ids.has(id)) throw new EngineError("Essa carta não está na sua mão.");
  }
}

/** Confere a integridade do estado: 32 cartas, nenhuma duplicada, tamanhos de mão. */
export function checkIntegrity(state: MatchState) {
  if (state.round === 0 || state.phase === "SHUFFLING" || state.phase === "LOBBY") return;
  const all: GameCard[] = [
    ...Object.values(state.hands).flat(),
    ...state.goals.map((g) => g.card),
  ];
  // Objetivos ainda escolhidos mas não retirados ficam na mão durante SELECTING_GOALS.
  if (all.length !== DECK_SIZE) throw new EngineError(`Integridade: ${all.length} cartas em jogo.`);
  const ids = new Set(all.map((c) => c.id));
  if (ids.size !== DECK_SIZE) throw new EngineError("Integridade: carta em dois lugares ao mesmo tempo.");
  if (all.filter((c) => c.letter === "G").length !== 1) throw new EngineError("Integridade: deve haver uma única carta G.");
  const expected =
    state.phase === "DEALING" || state.phase === "SELECTING_GOALS" ? 8 : 7;
  for (const p of state.players) {
    const n = state.hands[p.id]?.length ?? 0;
    if (n !== expected) throw new EngineError(`Integridade: ${p.name} tem ${n} cartas (esperado ${expected}).`);
  }
  for (const g of state.goals) {
    for (const hand of Object.values(state.hands)) {
      if (hand.some((c) => c.id === g.card.id)) {
        throw new EngineError("Integridade: carta de objetivo ainda está numa mão.");
      }
    }
  }
}
