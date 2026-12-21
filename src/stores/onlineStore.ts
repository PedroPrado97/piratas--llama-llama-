// Controlador da partida online. Quem manda é o servidor: aqui só pedimos ações
// e mostramos a visão que ele devolve (nunca recebemos as cartas secretas dos outros).
import { create } from "zustand";
import type { BotDifficulty, GamePhase } from "../game/types";
import type { PlayerView } from "../game/view";
import type { PublicRoomInfo, Request, RoomSettings, RoomSnapshot } from "../online/protocol";
import { play, type Sfx } from "../services/audio";
import { callServer, subscribeRoom } from "../services/multiplayer";
import { load, save } from "../services/storage";
import type { Profile } from "./playerStore";

const KEY = "piratas.online";
const POLL_MS = 2000;

const PHASE_SOUND: Partial<Record<GamePhase, Sfx>> = {
  SHUFFLING: "shuffle",
  DEALING: "deal",
  REVEALING_GOAL: "flip",
  PASSING_CARDS: "pass",
  ROUND_RESULTS: "roundEnd",
  GAME_OVER: "win",
};

/** Erros que significam "você não está mais nessa sala". */
const LOST = ["não está nesta sala", "não está mais nesta sala", "foi encerrada", "Sala não encontrada"];

interface Session {
  code: string;
  token: string;
}

type Action = Exclude<Request, { action: "list" | "create" | "join" }>;
type ActionBody<A extends Action["action"]> = Omit<Extract<Action, { action: A }>, "action" | "code" | "token">;

interface OnlineState {
  session: Session | null;
  room: RoomSnapshot | null;
  view: PlayerView | null;
  error: string | null;
  busy: boolean;
  offline: boolean;
  serverOffset: number; // relógio do servidor − relógio local
  kickedMessage: string | null;
  rooms: PublicRoomInfo[] | null;
  listRooms: () => Promise<void>;
  createRoom: (profile: Profile, name: string, isPrivate: boolean, settings: RoomSettings) => Promise<boolean>;
  joinRoom: (code: string, profile: Profile) => Promise<boolean>;
  resume: () => Promise<boolean>;
  refresh: () => Promise<void>;
  act: <A extends Action["action"]>(action: A, body?: ActionBody<A>) => Promise<boolean>;
  setSeat: (seat: number) => Promise<boolean>;
  setReady: (ready: boolean) => Promise<boolean>;
  addBot: (seat: number, difficulty: BotDifficulty) => Promise<boolean>;
  removeBot: (seat: number) => Promise<boolean>;
  kick: (seat: number) => Promise<boolean>;
  updateRoom: (settings: RoomSettings, name?: string, isPrivate?: boolean) => Promise<boolean>;
  start: () => Promise<boolean>;
  submitGoal: (cardId: string) => void;
  submitPass: (cardIds: string[]) => void;
  continueAfterResults: () => void;
  playAgain: () => void;
  leave: () => void;
  clearError: () => void;
  clearKicked: () => void;
  setSpeed: (s: number) => void;
}

let pollTimer: number | null = null;
let unsubscribe: (() => void) | null = null;
let subscribedId = "";
let inflight = false;
let again = false;

function stopSync() {
  if (pollTimer !== null) clearInterval(pollTimer);
  pollTimer = null;
  unsubscribe?.();
  unsubscribe = null;
  subscribedId = "";
}

export const useOnline = create<OnlineState>((set, get) => {
  const accept = (room: RoomSnapshot) => {
    const prev = get().room;
    // Ignora respostas mais antigas do que o que já temos.
    if (prev && prev.id === room.id && room.version < prev.version) return;
    const pv = prev?.view;
    const nv = room.view;
    if (pv && nv && (pv.phase !== nv.phase || pv.round !== nv.round)) {
      const s = PHASE_SOUND[nv.phase];
      if (s) play(s);
    }
    set({ room, view: nv, offline: false, serverOffset: room.serverNow - Date.now() });
    if (room.id !== subscribedId) {
      unsubscribe?.();
      subscribedId = room.id;
      unsubscribe = subscribeRoom(room.id, () => void get().refresh());
    }
  };

  const lose = (msg: string) => {
    stopSync();
    save(KEY, null);
    set({ session: null, room: null, view: null, kickedMessage: msg });
  };

  const startSync = () => {
    if (pollTimer !== null) return;
    pollTimer = window.setInterval(() => void get().refresh(), POLL_MS);
  };

  const enter = (session: Session, room: RoomSnapshot) => {
    save(KEY, session);
    set({ session, room: null, view: null, error: null, kickedMessage: null });
    accept(room);
    startSync();
  };

  const act: OnlineState["act"] = async (action, body) => {
    const s = get().session;
    if (!s) return false;
    set({ busy: true });
    try {
      const r = await callServer({ action, code: s.code, token: s.token, ...(body ?? {}) } as Request);
      if (!r.ok) {
        if (LOST.some((m) => r.error.includes(m))) lose(r.error);
        else set({ error: r.error });
        return false;
      }
      if (r.room) accept(r.room);
      return true;
    } catch (e) {
      set({ error: (e as Error).message, offline: true });
      return false;
    } finally {
      set({ busy: false });
    }
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && get().session) void get().refresh();
    });
  }

  return {
    session: load<Session | null>(KEY, null),
    room: null,
    view: null,
    error: null,
    busy: false,
    offline: false,
    serverOffset: 0,
    kickedMessage: null,
    rooms: null,

    listRooms: async () => {
      try {
        const r = await callServer({ action: "list" });
        set({ rooms: r.ok ? r.rooms ?? [] : [], error: r.ok ? null : r.error });
      } catch (e) {
        set({ rooms: [], error: (e as Error).message });
      }
    },

    createRoom: async (profile, name, isPrivate, settings) => {
      set({ busy: true });
      try {
        const r = await callServer({ action: "create", profile: { name: profile.name, avatar: profile.avatar, color: profile.color }, name, isPrivate, settings });
        if (!r.ok || !r.room || !r.token) {
          set({ error: r.ok ? "Não foi possível criar a sala." : r.error });
          return false;
        }
        enter({ code: r.room.code, token: r.token }, r.room);
        return true;
      } catch (e) {
        set({ error: (e as Error).message });
        return false;
      } finally {
        set({ busy: false });
      }
    },

    joinRoom: async (rawCode, profile) => {
      const code = rawCode.trim().toUpperCase();
      const prev = get().session;
      set({ busy: true });
      try {
        const r = await callServer({
          action: "join",
          code,
          profile: { name: profile.name, avatar: profile.avatar, color: profile.color },
          token: prev && prev.code === code ? prev.token : undefined,
        });
        if (!r.ok || !r.room || !r.token) {
          set({ error: r.ok ? "Não foi possível entrar na sala." : r.error });
          return false;
        }
        enter({ code: r.room.code, token: r.token }, r.room);
        return true;
      } catch (e) {
        set({ error: (e as Error).message });
        return false;
      } finally {
        set({ busy: false });
      }
    },

    resume: async () => {
      const s = get().session;
      if (!s) return false;
      try {
        const r = await callServer({ action: "state", code: s.code, token: s.token });
        if (!r.ok || !r.room) {
          stopSync();
          save(KEY, null);
          set({ session: null, room: null, view: null });
          return false;
        }
        enter(s, r.room);
        return true;
      } catch {
        set({ offline: true });
        return false;
      }
    },

    refresh: async () => {
      const s = get().session;
      if (!s) return;
      if (inflight) {
        again = true;
        return;
      }
      inflight = true;
      try {
        const r = await callServer({ action: "state", code: s.code, token: s.token });
        if (get().session?.token !== s.token) return;
        if (!r.ok) {
          if (LOST.some((m) => r.error.includes(m))) lose(r.error);
          return;
        }
        if (r.room) accept(r.room);
      } catch {
        set({ offline: true });
      } finally {
        inflight = false;
        if (again) {
          again = false;
          void get().refresh();
        }
      }
    },

    act,
    setSeat: (seat) => act("seat", { seat }),
    setReady: (ready) => act("ready", { ready }),
    addBot: (seat, difficulty) => act("add_bot", { seat, difficulty }),
    removeBot: (seat) => act("remove_bot", { seat }),
    kick: (seat) => act("kick", { seat }),
    updateRoom: (settings, name, isPrivate) => act("settings", { settings, name, isPrivate }),
    start: () => act("start"),
    submitGoal: (cardId) => {
      play("confirm");
      void act("goal", { cardId });
    },
    submitPass: (cardIds) => {
      play("confirm");
      void act("pass", { cardIds });
    },
    continueAfterResults: () => void act("continue"),
    playAgain: () => void act("again"),
    leave: () => {
      const s = get().session;
      stopSync();
      save(KEY, null);
      set({ session: null, room: null, view: null, error: null });
      if (s) void callServer({ action: "leave", code: s.code, token: s.token }).catch(() => {});
    },
    clearError: () => set({ error: null }),
    clearKicked: () => set({ kickedMessage: null }),
    setSpeed: () => {},
  };
});
