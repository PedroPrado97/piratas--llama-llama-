// Tipos compartilhados entre o navegador e o servidor (Edge Function "piratas").
import type { BotDifficulty } from "../game/types";
import type { PlayerView } from "../game/view";

export interface RoomSettings {
  timeLimit: boolean;
  timeLimitSec: number; // segundos por decisão
  botTakeover: boolean; // bot assume quem ficar desconectado por 60s
}
export const DEFAULT_ROOM_SETTINGS: RoomSettings = { timeLimit: false, timeLimitSec: 60, botTakeover: true };

export interface SeatPublic {
  seat: number;
  name: string;
  avatar: string;
  color: string;
  isBot: boolean;
  botDifficulty?: BotDifficulty;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  left: boolean;
  botControlled: boolean; // humano desconectado sendo jogado por bot
}

export interface RoomSnapshot {
  id: string;
  code: string;
  name: string;
  isPrivate: boolean;
  status: "lobby" | "playing" | "finished" | "closed";
  settings: RoomSettings;
  seats: (SeatPublic | null)[];
  mySeat: number;
  version: number;
  view: PlayerView | null;
  deadline: number | null; // fim do tempo limite da decisão atual (ms)
  serverNow: number;
  continued: number[]; // assentos que já clicaram em continuar
  matchOver: boolean;
}

export interface PublicRoomInfo {
  code: string;
  name: string;
  players: number;
  humans: number;
  host: string;
}

export interface Profile {
  name: string;
  avatar: string;
  color: string;
}

export type Request =
  | { action: "list" }
  | { action: "create"; profile: Profile; name: string; isPrivate: boolean; settings: RoomSettings }
  | { action: "join"; code: string; profile: Profile; token?: string }
  | { action: "state"; code: string; token: string }
  | { action: "seat"; code: string; token: string; seat: number }
  | { action: "ready"; code: string; token: string; ready: boolean }
  | { action: "add_bot"; code: string; token: string; seat: number; difficulty: BotDifficulty }
  | { action: "remove_bot"; code: string; token: string; seat: number }
  | { action: "kick"; code: string; token: string; seat: number }
  | { action: "settings"; code: string; token: string; settings: RoomSettings; name?: string; isPrivate?: boolean }
  | { action: "start"; code: string; token: string }
  | { action: "goal"; code: string; token: string; cardId: string }
  | { action: "pass"; code: string; token: string; cardIds: string[] }
  | { action: "continue"; code: string; token: string }
  | { action: "again"; code: string; token: string }
  | { action: "leave"; code: string; token: string };

export type Response =
  | { ok: true; room?: RoomSnapshot; token?: string; rooms?: PublicRoomInfo[] }
  | { ok: false; error: string };
