import { describe, expect, it } from "vitest";
import { choosePassCards, chooseGoalCard } from "../game/bots";
import {
  advance,
  advanceUntilBlocked,
  chooseGoal,
  computeWinners,
  confirmPass,
  createMatch,
} from "../game/match";
import { rankingOrderWithTieShuffle } from "../game/objectives";
import { seededRng } from "../game/random";
import { EngineError } from "../game/stateMachine";
import { PASS_SEQUENCE, type MatchState } from "../game/types";
import { checkIntegrity } from "../game/validation";
import { getPlayerView } from "../game/view";
import { PLAYERS } from "./helpers";

const rng = seededRng(7);
function dealt(): MatchState {
  return advanceUntilBlocked(createMatch(PLAYERS), rng);
}
function allChooseGoals(s: MatchState) {
  for (const p of s.players) s = chooseGoal(s, p.id, s.hands[p.id][0].id);
  return s;
}
function allPassFirst(s: MatchState) {
  const n = PASS_SEQUENCE[s.passIndex];
  for (const p of s.players) s = confirmPass(s, p.id, s.hands[p.id].slice(0, n).map((c) => c.id));
  return s;
}

/** Joga uma partida inteira com 4 bots, validando a integridade a cada passo. */
function playBots(seed: number) {
  const r = seededRng(seed);
  let s = createMatch(PLAYERS);
  let steps = 0;
  const passesSeen: number[] = [];
  while (s.phase !== "GAME_OVER") {
    if (steps++ > 500) throw new Error("partida não terminou");
    if (s.phase === "SELECTING_GOALS") {
      for (const p of s.players) {
        const v = getPlayerView(s, p.id);
        s = chooseGoal(s, p.id, chooseGoalCard(v, p.botDifficulty!, r));
      }
    } else if (s.phase === "SELECTING_PASS") {
      passesSeen.push(PASS_SEQUENCE[s.passIndex]);
      for (const p of s.players) {
        const v = getPlayerView(s, p.id);
        s = confirmPass(s, p.id, choosePassCards(v, p.botDifficulty!, r));
      }
    }
    s = advance(s, r);
    checkIntegrity(s);
  }
  return { s, passesSeen };
}

describe("estrutura da partida", () => {
  it("exige quatro jogadores", () => {
    expect(() => createMatch(PLAYERS.slice(0, 3))).toThrow(EngineError);
  });

  it("distribui oito cartas a cada jogador, 32 no total", () => {
    const s = dealt();
    expect(s.phase).toBe("SELECTING_GOALS");
    for (const p of s.players) expect(s.hands[p.id]).toHaveLength(8);
    expect(new Set(Object.values(s.hands).flat().map((c) => c.id)).size).toBe(32);
  });

  it("cada jogador escolhe apenas um objetivo", () => {
    let s = dealt();
    s = chooseGoal(s, "p1", s.hands.p1[0].id);
    expect(() => chooseGoal(s, "p1", s.hands.p1[1].id)).toThrow(/já confirmou/);
    expect(() => chooseGoal(s, "p2", "nao-existe")).toThrow();
  });

  it("não avança sem todos os objetivos", () => {
    let s = dealt();
    s = chooseGoal(s, "p1", s.hands.p1[0].id);
    expect(() => advance(s, rng)).toThrow(EngineError);
  });

  it("após a preparação: 4 objetivos ocultos, 7 cartas por mão, 28 + 4 = 32", () => {
    let s = allChooseGoals(dealt());
    s = advance(s, rng); // PLACING_GOALS
    expect(s.goals).toHaveLength(4);
    expect(s.goals.every((g) => !g.revealed)).toBe(true);
    for (const p of s.players) expect(s.hands[p.id]).toHaveLength(7);
    expect(Object.values(s.hands).flat()).toHaveLength(28);
    for (const g of s.goals) {
      expect(Object.values(s.hands).flat().some((c) => c.id === g.card.id)).toBe(false);
    }
  });

  it("ordem de passagem 4, 3, 2, 1 e sempre 7 cartas por jogador", () => {
    let s = advanceUntilBlocked(allChooseGoals(dealt()), rng);
    const seen: number[] = [];
    for (let i = 0; i < 4; i++) {
      expect(s.phase).toBe("SELECTING_PASS");
      expect(s.goals.filter((g) => g.revealed)).toHaveLength(i + 1);
      const n = PASS_SEQUENCE[s.passIndex];
      seen.push(n);
      const before = Object.fromEntries(s.players.map((p) => [p.id, s.hands[p.id].slice(0, n).map((c) => c.id)]));
      s = allPassFirst(s);
      s = advance(s, rng); // PASSING_CARDS
      // p2 recebe exatamente o que p1 passou (esquerda de p1 = p2)
      for (const id of before.p1) expect(s.hands.p2.some((c) => c.id === id)).toBe(true);
      for (const p of s.players) expect(s.hands[p.id]).toHaveLength(7);
      s = advance(s, rng); // REVEALING_GOAL ou SCORING
      if (s.phase === "REVEALING_GOAL") s = advance(s, rng);
    }
    expect(seen).toEqual([4, 3, 2, 1]);
    expect(s.phase).toBe("SCORING");
  });

  it("rejeita cartas inexistentes, quantidade errada e instâncias repetidas", () => {
    const s = advanceUntilBlocked(allChooseGoals(dealt()), rng);
    const h = s.hands.p1;
    expect(() => confirmPass(s, "p1", [h[0].id, h[1].id, h[2].id])).toThrow(/exatamente 4/);
    expect(() => confirmPass(s, "p1", [h[0].id, h[0].id, h[1].id, h[2].id])).toThrow(/duas vezes/);
    expect(() => confirmPass(s, "p1", [h[0].id, h[1].id, h[2].id, s.hands.p2[0].id])).toThrow(/não está/);
  });

  it("não permite pular etapas", () => {
    const s = dealt();
    expect(() => confirmPass(s, "p1", [])).toThrow(/Não é hora/);
  });

  it("revela os objetivos em ordem, sem criar objetivos extras", () => {
    let s = advanceUntilBlocked(allChooseGoals(dealt()), rng);
    const ids = s.goals.map((g) => g.card.id).join();
    for (let i = 0; i < 4; i++) {
      expect(s.goals.map((g) => g.revealed)).toEqual([0, 1, 2, 3].map((x) => x <= i));
      s = advance(allPassFirst(s), rng);
      if (i < 3) s = advance(advance(s, rng), rng);
    }
    expect(s.goals.map((g) => g.card.id).join()).toBe(ids);
  });
});

describe("rodadas, fim de partida e desempate", () => {
  it("a partir da 2ª rodada a posição segue a classificação, com sorteio só entre empatados", () => {
    const order = rankingOrderWithTieShuffle(["a", "b", "c", "d"], { a: 10, b: 30, c: 10, d: 5 }, seededRng(1));
    expect(order[0]).toBe("b");
    expect(order[3]).toBe("d");
    expect(order.slice(1, 3).sort()).toEqual(["a", "c"]);
    const firsts = new Set<string>();
    for (let i = 0; i < 50; i++) {
      firsts.add(rankingOrderWithTieShuffle(["a", "b"], { a: 1, b: 1 }, seededRng(i))[0]);
    }
    expect(firsts.size).toBe(2);
  });

  it("partidas completas entre 4 bots terminam sem inconsistências", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const { s, passesSeen } = playBots(seed);
      expect(s.history.length).toBeGreaterThanOrEqual(1);
      expect(s.history.length).toBeLessThanOrEqual(4);
      expect(passesSeen.length).toBe(4 * s.history.length);
      const last = s.history[s.history.length - 1];
      const reached100 = Object.values(s.totals).some((t) => t >= 100);
      expect(s.history.length === 4 || reached100).toBe(true);
      // não termina antes da hora: rodadas anteriores sem ninguém >= 100
      for (const r of s.history.slice(0, -1)) {
        expect(r.scores.every((x) => x.accumulatedTotal < 100)).toBe(true);
      }
      for (const sc of last.scores) expect(sc.accumulatedTotal).toBe(s.totals[sc.playerId]);
      expect(s.winners!.length).toBeGreaterThanOrEqual(1);
    }
  }, 120_000);

  function finalState(totals: number[], lastRound: number[], round = 4): MatchState {
    const s = createMatch(PLAYERS);
    return {
      ...s,
      phase: "ROUND_RESULTS",
      round,
      totals: Object.fromEntries(PLAYERS.map((p, i) => [p.id, totals[i]])),
      history: [
        {
          round,
          goals: [],
          scores: PLAYERS.map((p, i) => ({
            playerId: p.id,
            hand: [],
            goalScores: [],
            roundTotal: lastRound[i],
            accumulatedTotal: totals[i],
          })),
        },
      ],
    };
  }

  it("encerra após a 4ª rodada", () => {
    const s = finalState([50, 40, 30, 20], [10, 10, 10, 10]);
    expect(computeWinners(s)).toEqual(["p1"]);
  });

  it("encerra ao atingir 100 pontos ao fim de uma rodada", async () => {
    const { isMatchOver } = await import("../game/match");
    expect(isMatchOver(finalState([100, 40, 30, 20], [50, 1, 1, 1], 2))).toBe(true);
    expect(isMatchOver(finalState([99, 40, 30, 20], [50, 1, 1, 1], 2))).toBe(false);
  });

  it("desempate pela maior pontuação na última rodada", () => {
    expect(computeWinners(finalState([80, 80, 30, 20], [10, 25, 10, 10]))).toEqual(["p2"]);
  });

  it("vitória compartilhada quando o empate persiste", () => {
    expect(computeWinners(finalState([80, 80, 30, 20], [20, 20, 10, 10]))).toEqual(["p1", "p2"]);
  });
});

describe("privacidade, reconexão e sincronização", () => {
  it("a visão de um jogador nunca contém cartas secretas dos outros", () => {
    let s = advanceUntilBlocked(allChooseGoals(dealt()), rng);
    const view = getPlayerView(s, "p1");
    const json = JSON.stringify(view);
    for (const p of ["p2", "p3", "p4"]) {
      for (const c of s.hands[p]) expect(json).not.toContain(c.id);
    }
    for (const g of s.goals.filter((g) => !g.revealed && g.selectedBy !== "p1")) {
      expect(json).not.toContain(g.card.id);
    }
    expect(view.handCounts.p2).toBe(7);
    // seleções de passagem dos adversários continuam secretas
    s = confirmPass(s, "p2", s.hands.p2.slice(0, 4).map((c) => c.id));
    const v2 = JSON.stringify(getPlayerView(s, "p1"));
    for (const c of s.hands.p2) expect(v2).not.toContain(c.id);
    expect(getPlayerView(s, "p1").confirmed.p2).toBe(true);
  });

  it("reconexão: o estado salvo e restaurado mantém todas as cartas", () => {
    const s = advanceUntilBlocked(allChooseGoals(dealt()), rng);
    const restored: MatchState = JSON.parse(JSON.stringify(s));
    expect(restored).toEqual(s);
    expect(() => checkIntegrity(restored)).not.toThrow();
    const next = advance(allPassFirst(restored), rng);
    for (const p of next.players) expect(next.hands[p.id]).toHaveLength(7);
  });

  it("todos os clientes enxergam a mesma mesa pública", () => {
    const s = advanceUntilBlocked(allChooseGoals(dealt()), rng);
    const views = s.players.map((p) => getPlayerView(s, p.id));
    for (const v of views) {
      expect(v.version).toBe(s.version);
      expect(v.goals).toEqual(views[0].goals);
      expect(v.totals).toEqual(views[0].totals);
    }
  });

  it("bots só usam a própria visão (não recebem mãos alheias)", () => {
    const s = dealt();
    const v = getPlayerView(s, "p2");
    const id = chooseGoalCard(v, "dificil", seededRng(3));
    expect(s.hands.p2.some((c) => c.id === id)).toBe(true);
  });
});
