// Controlador da partida local. Faz o papel do "servidor": guarda o estado completo,
// valida as ações e só entrega à interface (e aos bots) a visão de cada jogador.
import { create } from "zustand";
import { BOT_NAMES, botThinkingTime, chooseGoalCard, choosePassCards } from "../game/bots";
import { advance, blockingReason, chooseGoal, confirmPass, createMatch } from "../game/match";
import { secureRng, shuffle } from "../game/random";
import type { BotDifficulty, GamePhase, MatchState, PlayerInfo } from "../game/types";
import { getPlayerView, type PlayerView } from "../game/view";
import { play, type Sfx } from "../services/audio";
import { load, save } from "../services/storage";
import type { Profile } from "./playerStore";
import { AVATAR_IDS, PLAYER_COLORS } from "../components/players/avatars";

const KEY = "piratas.match";

/** Duração (ms) das etapas automáticas, para dar tempo às animações. */
const AUTO_DELAY: Partial<Record<GamePhase, number>> = {
  LOBBY: 300,
  SHUFFLING: 1100,
  DEALING: 1700,
  PLACING_GOALS: 1300,
  REVEALING_GOAL: 1400,
  PASSING_CARDS: 1500,
  SCORING: 1300,
};

const PHASE_SOUND: Partial<Record<GamePhase, Sfx>> = {
  SHUFFLING: "shuffle",
  DEALING: "deal",
  REVEALING_GOAL: "flip",
  PASSING_CARDS: "pass",
  ROUND_RESULTS: "roundEnd",
  GAME_OVER: "win",
};

interface Saved {
  match: MatchState;
  localId: string;
}

interface GameState {
  match: MatchState | null;
  localId: string;
  view: PlayerView | null;
  error: string | null;
  speed: number; // 1 = normal, <1 = mais rápido
  startLocalMatch: (profile: Profile, difficulty: BotDifficulty | BotDifficulty[]) => void;
  submitGoal: (cardId: string) => void;
  submitPass: (cardIds: string[]) => void;
  continueAfterResults: () => void;
  playAgain: () => void;
  leave: () => void;
  setSpeed: (s: number) => void;
  clearError: () => void;
}

let autoTimer: number | null = null;
const botTimers = new Map<string, number>();

function clearTimers() {
  if (autoTimer !== null) clearTimeout(autoTimer);
  autoTimer = null;
  botTimers.forEach((t) => clearTimeout(t));
  botTimers.clear();
}

export const useGame = create<GameState>((set, get) => {
  const commit = (next: MatchState, sound = true) => {
    const prev = get().match;
    if (sound && prev && prev.phase !== next.phase) {
      const s = PHASE_SOUND[next.phase];
      if (s) play(s);
    }
    save(KEY, { match: next, localId: get().localId } satisfies Saved);
    set({ match: next, view: getPlayerView(next, get().localId), error: null });
    schedule();
  };

  const safely = (fn: () => MatchState) => {
    try {
      commit(fn());
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) });
    }
  };

  const schedule = () => {
    const m = get().match;
    if (!m) return;
    if (autoTimer !== null) clearTimeout(autoTimer);
    autoTimer = null;

    // Bots decidem só com a própria visão da mesa.
    if (m.phase === "SELECTING_GOALS" || m.phase === "SELECTING_PASS") {
      for (const p of m.players) {
        if (!p.isBot) continue;
        const done = m.phase === "SELECTING_GOALS" ? !!m.goalChoices[p.id] : !!m.passChoices[p.id];
        const key = `${m.round}-${m.phase}-${m.passIndex}-${p.id}`;
        if (done || botTimers.has(key)) continue;
        const t = window.setTimeout(() => {
          const cur = get().match;
          if (!cur || cur.phase !== m.phase || cur.round !== m.round || cur.passIndex !== m.passIndex) return;
          const view = getPlayerView(cur, p.id);
          const diff = p.botDifficulty ?? "medio";
          safely(() =>
            cur.phase === "SELECTING_GOALS"
              ? chooseGoal(cur, p.id, chooseGoalCard(view, diff))
              : confirmPass(cur, p.id, choosePassCards(view, diff)),
          );
        }, botThinkingTime() * get().speed);
        botTimers.set(key, t);
      }
    }

    if (!blockingReason(m) && m.phase !== "ROUND_RESULTS" && m.phase !== "GAME_OVER") {
      const delay = (AUTO_DELAY[m.phase] ?? 600) * get().speed;
      autoTimer = window.setTimeout(() => {
        const cur = get().match;
        if (cur && cur.version === m.version) safely(() => advance(cur, secureRng));
      }, delay);
    }
  };

  const saved = load<Saved | null>(KEY, null);
  if (saved) setTimeout(schedule, 50);

  return {
    match: saved?.match ?? null,
    localId: saved?.localId ?? "",
    view: saved ? getPlayerView(saved.match, saved.localId) : null,
    error: null,
    speed: 1,

    startLocalMatch: (profile, difficulty) => {
      clearTimers();
      const names = shuffle(BOT_NAMES).slice(0, 3);
      const avatars = shuffle(AVATAR_IDS.filter((a) => a !== profile.avatar));
      const colors = shuffle(PLAYER_COLORS.filter((c) => c !== profile.color));
      const diffs = Array.isArray(difficulty) ? difficulty : [difficulty, difficulty, difficulty];
      const players: PlayerInfo[] = [
        { id: profile.id, name: profile.name, avatar: profile.avatar, color: profile.color, isBot: false },
        ...names.map((name, i) => ({
          id: `bot-${i + 1}`,
          name,
          avatar: avatars[i],
          color: colors[i],
          isBot: true,
          botDifficulty: diffs[i],
        })),
      ];
      set({ localId: profile.id, match: null });
      commit(createMatch(players));
    },

    submitGoal: (cardId) => {
      const m = get().match;
      if (!m) return;
      play("confirm");
      safely(() => chooseGoal(m, get().localId, cardId));
    },

    submitPass: (cardIds) => {
      const m = get().match;
      if (!m) return;
      play("confirm");
      safely(() => confirmPass(m, get().localId, cardIds));
    },

    continueAfterResults: () => {
      const m = get().match;
      if (!m || m.phase !== "ROUND_RESULTS") return;
      safely(() => advance(m, secureRng));
    },

    playAgain: () => {
      const m = get().match;
      if (!m) return;
      clearTimers();
      const fresh = createMatch(m.players);
      set({ match: null });
      commit(fresh);
    },

    leave: () => {
      clearTimers();
      save(KEY, null);
      set({ match: null, view: null, error: null });
    },

    setSpeed: (speed) => set({ speed }),
    clearError: () => set({ error: null }),
  };
});
