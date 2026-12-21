import { describe, expect, it } from "vitest";
import { calculateGoalScore, calculateRoundScore, countCombinations } from "../game/scoring";
import type { Letter } from "../game/types";

const L = (s: string) => s.split("") as Letter[];

describe("pontuação por objetivo (tabela da especificação)", () => {
  const cases: [string, Letter, number][] = [
    ["ABCDEFG", "A", 51],
    ["AABBCCD", "B", 19],
    ["AABBCCD", "C", 16],
    ["ABCDEFG", "D", 19],
    ["BBDDEEA", "E", 30],
    ["AAAAAAF", "F", 36],
    ["AABCDEF", "G", 37],
    ["AAAABCD", "G", 14],
    ["AAAAAAB", "G", 21],
    ["BBCCDDE", "G", 0],
    ["ABCDEFG", "C", 3],
    ["AAAAAAA", "A", 7],
  ];
  it.each(cases)("mão %s, objetivo %s = %i", (hand, goal, expected) => {
    expect(calculateGoalScore(L(hand), goal).total).toBe(expected);
  });

  it("exemplos do objetivo G", () => {
    expect(calculateGoalScore(L("AAABCDE"), "G").total).toBe(7);
    expect(calculateGoalScore(L("ABCDEFF"), "G").total).toBe(30);
  });

  it("a carta G nunca vale pontos individualmente", () => {
    expect(calculateGoalScore(L("GBBCCDD"), "G").total).toBe(0);
    expect(calculateGoalScore(L("G"), "G").total).toBe(0);
  });

  it("pares de A no objetivo G não reutilizam cartas", () => {
    const expected = [0, 0, 7, 7, 14, 14, 21, 21];
    for (let n = 1; n <= 7; n++) {
      const hand = L("A".repeat(n));
      expect(countCombinations(hand, "AA")).toBe(Math.floor(n / 2));
      expect(calculateGoalScore(hand, "G").total).toBe(expected[n]);
    }
  });

  it("cartas cujo objetivo não está ativo não pontuam", () => {
    // F na mão, mas sem objetivo F → 0 do F
    expect(calculateRoundScore(L("FBBCCDE"), L("AAAA")).total).toBe(0);
  });
});

describe("pontuação da rodada completa", () => {
  const cases: [string, string, number][] = [
    ["ABCDEFG", "ABBD", 74],
    ["AABBCCD", "ABBD", 44],
    ["AABBCDE", "CGDD", 38],
    ["AAAAAAB", "AAFG", 63],
    ["ABCDEFG", "ABCD", 75],
  ];
  it.each(cases)("mão %s, objetivos %s = %i", (hand, goals, expected) => {
    expect(calculateRoundScore(L(hand), L(goals)).total).toBe(expected);
  });

  it("objetivos repetidos contam separadamente", () => {
    const r = calculateRoundScore(L("AABBCCD"), L("ABBD"));
    expect(r.results.map((x) => x.total)).toEqual([2, 19, 19, 4]);
  });

  it("exige 7 cartas e 4 objetivos", () => {
    expect(() => calculateRoundScore(L("AAB"), L("ABBD"))).toThrow();
    expect(() => calculateRoundScore(L("ABCDEFG"), L("AB"))).toThrow();
  });
});
