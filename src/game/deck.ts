import type { GameCard, Letter } from "./types";
import { randomId, secureRng, type Rng } from "./random";

export const CARD_DISTRIBUTION = {
  A: 10,
  B: 7,
  C: 5,
  D: 4,
  E: 3,
  F: 2,
  G: 1,
} as const satisfies Record<Letter, number>;

export const CARD_VALUES: Record<Letter, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 0,
};

export const CARD_NAMES: Record<Letter, string> = {
  A: "Capitão pirata",
  B: "Papagaio",
  C: "Baú do tesouro",
  D: "Timão",
  E: "Bandeira pirata",
  F: "Mapa do tesouro",
  G: "Âncora",
};

const BASE = `${import.meta.env?.BASE_URL ?? "/"}assets/cards/`;

export const CARD_IMAGES: Record<Letter, string> = {
  A: `${BASE}A.webp`,
  B: `${BASE}B.webp`,
  C: `${BASE}C.webp`,
  D: `${BASE}D.webp`,
  E: `${BASE}E.webp`,
  F: `${BASE}F.webp`,
  G: `${BASE}G.webp`,
};

export const EXTRA_IMAGES = {
  PASS: [1, 2, 3, 4].map((n) => `${BASE}PASS_${n}.webp`),
  helpFront: `${BASE}Ajuda_frente.webp`,
  helpBack: `${BASE}Ajuda_verso.webp`,
  back: `${BASE}Verso_A_G.webp`,
};

export const DECK_SIZE = 32;

export function createDeck(rng: Rng = secureRng): GameCard[] {
  const deck: GameCard[] = [];
  const used = new Set<string>();
  for (const [letter, quantity] of Object.entries(CARD_DISTRIBUTION)) {
    for (let i = 0; i < quantity; i++) {
      let id = randomId(rng);
      while (used.has(id)) id = randomId(rng);
      used.add(id);
      deck.push({ id, letter: letter as Letter, image: CARD_IMAGES[letter as Letter] });
    }
  }
  return deck;
}

export function validateDeck(deck: GameCard[]): void {
  if (deck.length !== DECK_SIZE) throw new Error(`O baralho deve ter ${DECK_SIZE} cartas.`);
  const ids = new Set(deck.map((c) => c.id));
  if (ids.size !== deck.length) throw new Error("Há identificadores repetidos no baralho.");
  for (const [letter, qty] of Object.entries(CARD_DISTRIBUTION)) {
    const n = deck.filter((c) => c.letter === letter).length;
    if (n !== qty) throw new Error(`Quantidade incorreta de cartas ${letter}.`);
  }
}
