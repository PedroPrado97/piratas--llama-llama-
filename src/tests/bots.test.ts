import { describe, expect, it } from "vitest";
import { chooseGoalCard, choosePassCards } from "../game/bots";
import { advance, chooseGoal, confirmPass, createMatch } from "../game/match";
import { seededRng } from "../game/random";
import type { BotDifficulty, PlayerInfo } from "../game/types";
import { getPlayerView } from "../game/view";

function sim(diffs: BotDifficulty[], seed: number) {
  const players: PlayerInfo[] = diffs.map((d, i) => ({ id: `b${i}`, name: d, avatar: "capitao", color: "#000", isBot: true, botDifficulty: d }));
  const r = seededRng(seed);
  let s = createMatch(players);
  while (s.phase !== "GAME_OVER") {
    if (s.phase === "SELECTING_GOALS")
      for (const p of s.players) s = chooseGoal(s, p.id, chooseGoalCard(getPlayerView(s, p.id), p.botDifficulty!, r));
    if (s.phase === "SELECTING_PASS")
      for (const p of s.players) s = confirmPass(s, p.id, choosePassCards(getPlayerView(s, p.id), p.botDifficulty!, r));
    s = advance(s, r);
  }
  return s;
}

describe("bots", () => {
  it("bots difíceis pontuam, em média, mais que os fáceis", () => {
    let hard = 0, easy = 0, rounds = 0;
    for (let seed = 1; seed <= 30; seed++) {
      // alterna as posições para não favorecer ninguém
      const diffs: BotDifficulty[] = seed % 2 ? ["dificil", "facil", "dificil", "facil"] : ["facil", "dificil", "facil", "dificil"];
      const s = sim(diffs, seed);
      for (const rec of s.history) {
        rounds++;
        for (const sc of rec.scores) {
          const d = s.players.find((p) => p.id === sc.playerId)!.botDifficulty;
          if (d === "dificil") hard += sc.roundTotal;
          else easy += sc.roundTotal;
        }
      }
    }
    console.log(`média por rodada — difícil: ${(hard / rounds / 2).toFixed(1)} · fácil: ${(easy / rounds / 2).toFixed(1)}`);
    expect(hard).toBeGreaterThan(easy);
  }, 120_000);
});
