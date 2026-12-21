import type { PlayerInfo } from "../game/types";
export const PLAYERS: PlayerInfo[] = ["p1", "p2", "p3", "p4"].map((id, i) => ({
  id,
  name: `Jogador ${i + 1}`,
  avatar: "capitao",
  color: "#E9B44C",
  isBot: i > 0,
  botDifficulty: (["facil", "medio", "dificil", "dificil"] as const)[i],
}));
