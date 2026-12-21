import { describe, expect, it } from "vitest";
import { CARD_DISTRIBUTION, createDeck, validateDeck } from "../game/deck";
import { secureRng, shuffle, seededRng } from "../game/random";

describe("baralho", () => {
  it("tem exatamente 32 cartas com a distribuição oficial", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(32);
    for (const [l, n] of Object.entries(CARD_DISTRIBUTION)) {
      expect(deck.filter((c) => c.letter === l)).toHaveLength(n);
    }
    expect(() => validateDeck(deck)).not.toThrow();
  });
  it("tem apenas uma carta G", () => {
    expect(createDeck().filter((c) => c.letter === "G")).toHaveLength(1);
  });
  it("cada carta tem identificador exclusivo que não revela a letra", () => {
    const deck = createDeck();
    expect(new Set(deck.map((c) => c.id)).size).toBe(32);
    for (const c of deck) expect(c.id.toUpperCase()).not.toContain(c.letter + "-");
    expect(deck.every((c) => /^[0-9a-f]{16}$/.test(c.id))).toBe(true);
  });
  it("cartas PASS e de ajuda não fazem parte do baralho", () => {
    expect(createDeck().some((c) => /PASS|Ajuda|Verso/.test(c.image))).toBe(false);
  });
  it("embaralhamento Fisher-Yates é aproximadamente uniforme", () => {
    const counts = [0, 0, 0, 0];
    const rng = seededRng(42);
    for (let i = 0; i < 20000; i++) counts[shuffle([0, 1, 2, 3], rng)[0]]++;
    for (const c of counts) expect(Math.abs(c - 5000)).toBeLessThan(300);
    expect(shuffle([1, 2, 3], secureRng).sort()).toEqual([1, 2, 3]);
  });
});
