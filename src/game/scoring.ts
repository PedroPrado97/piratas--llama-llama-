import type { GoalScore, Letter, RuleBreakdown } from "./types";

export type ScoreRule = { pattern: string; points: number };

export const SCORE_RULES: Record<Letter, ScoreRule[]> = {
  A: [
    { pattern: "A", points: 1 },
    { pattern: "ABCDEFG", points: 50 },
  ],
  B: [
    { pattern: "B", points: 2 },
    { pattern: "AACC", points: 15 },
  ],
  C: [
    { pattern: "C", points: 3 },
    { pattern: "AABB", points: 10 },
  ],
  D: [
    { pattern: "D", points: 4 },
    { pattern: "AG", points: 5 },
    { pattern: "CE", points: 5 },
    { pattern: "BF", points: 5 },
  ],
  E: [
    { pattern: "E", points: 5 },
    { pattern: "BBDD", points: 20 },
  ],
  F: [
    { pattern: "F", points: 6 },
    { pattern: "AAAAAA", points: 30 },
  ],
  // A carta G NÃO tem valor individual.
  G: [
    { pattern: "ABCDEF", points: 30 },
    { pattern: "AA", points: 7 },
  ],
};

export function countLetters(letters: readonly string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const l of letters) counts[l] = (counts[l] || 0) + 1;
  return counts;
}

/** Quantas vezes o padrão cabe na mão, sem reutilizar cartas dentro da mesma condição. */
export function countCombinations(hand: readonly Letter[], pattern: string): number {
  const available = countLetters(hand);
  const required = countLetters(pattern.split(""));
  return Math.min(
    ...Object.entries(required).map(([letter, amount]) =>
      Math.floor((available[letter] || 0) / amount),
    ),
  );
}

export function calculateGoalScore(hand: readonly Letter[], goal: Letter): Omit<GoalScore, "position"> {
  const breakdown: RuleBreakdown[] = SCORE_RULES[goal].map((rule) => {
    const occurrences = countCombinations(hand, rule.pattern);
    return {
      pattern: rule.pattern,
      occurrences,
      pointsPerOccurrence: rule.points,
      subtotal: occurrences * rule.points,
    };
  });
  return { goal, breakdown, total: breakdown.reduce((s, b) => s + b.subtotal, 0) };
}

export function calculateRoundScore(hand: readonly Letter[], goals: readonly Letter[]) {
  if (hand.length !== 7) throw new Error("A mão deve conter sete cartas.");
  if (goals.length !== 4) throw new Error("São necessários quatro objetivos.");
  // Cada ocorrência de objetivo conta separadamente (sem remover repetidos).
  const results: GoalScore[] = goals.map((goal, index) => ({
    position: index + 1,
    ...calculateGoalScore(hand, goal),
  }));
  return { results, total: results.reduce((s, r) => s + r.total, 0) };
}

/** Índices das cartas da mão usadas por uma condição (para destacar na tela). */
export function cardsForPattern(hand: readonly Letter[], pattern: string): number[] {
  const occurrences = countCombinations(hand, pattern);
  if (occurrences === 0) return [];
  const need = countLetters(pattern.split(""));
  const used: number[] = [];
  for (const [letter, amount] of Object.entries(need)) {
    let left = amount * occurrences;
    hand.forEach((l, i) => {
      if (l === letter && left > 0) {
        used.push(i);
        left--;
      }
    });
  }
  return used;
}

export function isSpecialPattern(pattern: string) {
  return pattern.length > 1;
}
