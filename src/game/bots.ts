// Jogadores virtuais. Recebem SOMENTE a PlayerView (informação pública + a própria mão).
import { CARD_DISTRIBUTION, CARD_VALUES } from "./deck";
import { secureRng, shuffle, type Rng } from "./random";
import { SCORE_RULES, calculateGoalScore, countLetters } from "./scoring";
import { LETTERS, type BotDifficulty, type GameCard, type Letter } from "./types";
import type { PlayerView } from "./view";

export const BOT_NAMES = [
  "Capitão Ferrugem",
  "Barba de Sal",
  "Marina dos Mares",
  "Perna de Pau",
  "Dolores da Costa",
  "Capitão Tempestade",
  "Bento Sete Mares",
  "Rosa dos Ventos",
];

/** Tempo de decisão natural entre ~1 e 3 segundos. */
export function botThinkingTime(rng: Rng = secureRng) {
  return 1000 + rng.int(2000);
}

// ───────── utilidades de avaliação ─────────

function combinations<T>(items: T[], k: number): T[][] {
  const out: T[][] = [];
  const rec = (start: number, acc: T[]) => {
    if (acc.length === k) return void out.push(acc.slice());
    for (let i = start; i < items.length; i++) {
      acc.push(items[i]);
      rec(i + 1, acc);
      acc.pop();
    }
  };
  rec(0, []);
  return out;
}

/** Cartas cujo paradeiro o bot desconhece (pode estar com adversários ou em objetivos ocultos). */
export function unknownPool(view: PlayerView): Letter[] {
  const left: Record<Letter, number> = { ...CARD_DISTRIBUTION } as Record<Letter, number>;
  const take = (l: Letter) => (left[l] = Math.max(0, left[l] - 1));
  view.myHand.forEach((c) => take(c.letter));
  if (view.myGoal && !view.myHand.some((c) => c.id === view.myGoal!.id)) take(view.myGoal.letter);
  view.goals.forEach((g) => g.revealed && g.letter && g.cardId !== view.myGoal?.id && take(g.letter));
  const pool: Letter[] = [];
  for (const l of LETTERS) for (let i = 0; i < left[l]; i++) pool.push(l);
  return pool;
}

/** Objetivos que o bot sabe que estarão ativos: os revelados + o próprio. */
function knownGoals(view: PlayerView): Letter[] {
  const known: Letter[] = [];
  let mineCounted = false;
  for (const g of view.goals) {
    if (g.revealed && g.letter) {
      known.push(g.letter);
      if (g.cardId === view.myGoal?.id) mineCounted = true;
    }
  }
  if (view.myGoal && !mineCounted) known.push(view.myGoal.letter);
  return known;
}

function hiddenGoalCount(view: PlayerView) {
  return Math.max(0, 4 - knownGoals(view).length);
}

/** Bônus por estar perto de completar combinações dos objetivos conhecidos. */
function potential(hand: Letter[], goals: Letter[]) {
  const counts = countLetters(hand);
  let bonus = 0;
  for (const g of goals) {
    for (const rule of SCORE_RULES[g]) {
      if (rule.pattern.length < 2) continue;
      const need = countLetters(rule.pattern.split(""));
      let have = 0;
      let total = 0;
      for (const [l, n] of Object.entries(need)) {
        have += Math.min(counts[l] ?? 0, n);
        total += n;
      }
      const frac = have / total;
      if (frac < 1) bonus += rule.points * frac * frac * 0.35;
    }
  }
  return bonus;
}

function scoreUnder(hand: Letter[], goals: Letter[]) {
  return goals.reduce((s, g) => s + calculateGoalScore(hand, g).total, 0);
}

function letterValueUnder(letter: Letter, goals: Letter[]) {
  return goals.filter((g) => g === letter).length * CARD_VALUES[letter];
}

// ───────── escolha do objetivo ─────────

export function chooseGoalCard(view: PlayerView, difficulty: BotDifficulty, rng: Rng = secureRng): string {
  const hand = view.myHand;
  if (difficulty === "facil" && rng.int(100) < 70) {
    return hand[rng.int(hand.length)].id;
  }
  let best = hand[0].id;
  let bestValue = -Infinity;
  const pool = unknownPool(view);
  for (const card of hand) {
    const rest = hand.filter((c) => c.id !== card.id).map((c) => c.letter);
    let value: number;
    if (difficulty === "dificil") {
      // simula os três outros objetivos a partir do que é desconhecido
      let sum = 0;
      const samples = 40;
      for (let s = 0; s < samples; s++) {
        const others = shuffle(pool, rng).slice(0, 3);
        const goals = [card.letter, ...others];
        sum += scoreUnder(rest, goals) + potential(rest, goals);
      }
      value = sum / samples;
    } else {
      value = calculateGoalScore(rest, card.letter).total + potential(rest, [card.letter]);
      // escassez: cartas raras valem mais como objetivo próprio (garantem a condição)
      value += (10 - CARD_DISTRIBUTION[card.letter]) * 0.15;
    }
    value += rng.int(100) / 1000; // desempate
    if (value > bestValue) {
      bestValue = value;
      best = card.id;
    }
  }
  return best;
}

// ───────── escolha das cartas a passar ─────────

export function choosePassCards(view: PlayerView, difficulty: BotDifficulty, rng: Rng = secureRng): string[] {
  const k = view.requiredPass;
  const hand = view.myHand;
  if (difficulty === "facil" && rng.int(100) < 65) {
    return shuffle(hand, rng).slice(0, k).map((c) => c.id);
  }
  const goals = knownGoals(view);
  const options = combinations(hand, k);
  const pool = unknownPool(view);
  const hidden = hiddenGoalCount(view);
  const myTotal = view.totals[view.me] ?? 0;
  const leader = Math.max(...Object.values(view.totals));
  const behind = leader - myTotal;

  let best: GameCard[] = options[0];
  let bestValue = -Infinity;
  for (const give of options) {
    const giveIds = new Set(give.map((c) => c.id));
    const keep = hand.filter((c) => !giveIds.has(c.id)).map((c) => c.letter);
    let value: number;
    if (difficulty === "dificil") {
      const samples = 24;
      let sum = 0;
      for (let s = 0; s < samples; s++) {
        const drawn = shuffle(pool, rng);
        const incoming = drawn.slice(0, k);
        const futureGoals = drawn.slice(k, k + hidden);
        const finalGoals = [...goals, ...futureGoals];
        sum += scoreUnder([...keep, ...incoming], finalGoals);
      }
      value = sum / samples + potential(keep, goals) * 0.5;
      // evitar entregar pontos fáceis ao vizinho da esquerda (mais quando estamos atrás)
      const harm = give.reduce((s, c) => s + letterValueUnder(c.letter, goals), 0);
      value -= harm * (behind > 15 ? 0.45 : 0.25);
    } else {
      value = scoreUnder(keep, goals) + potential(keep, goals);
      // sem informação, guardar cartas de valor alto
      value += keep.reduce((s, l) => s + CARD_VALUES[l] * 0.05, 0);
    }
    value += rng.int(100) / 10000;
    if (value > bestValue) {
      bestValue = value;
      best = give;
    }
  }
  return best.map((c) => c.id);
}
