import { create } from "zustand";
import type { Letter } from "../game/types";

export type Screen = "home" | "game" | "rules" | "cards";
export type ZoomTarget = { kind: "card"; letter: Letter } | { kind: "image"; src: string; alt: string };

interface UIState {
  screen: Screen;
  showHelp: boolean;
  showScoreboard: boolean;
  showSettings: boolean;
  showProfile: boolean;
  showLocalSetup: boolean;
  zoom: ZoomTarget | null;
  toast: string | null;
  go: (s: Screen) => void;
  set: (p: Partial<Omit<UIState, "go" | "set" | "notify">>) => void;
  notify: (msg: string) => void;
}

let toastTimer: number | null = null;

export const useUI = create<UIState>((set) => ({
  screen: "home",
  showHelp: false,
  showScoreboard: false,
  showSettings: false,
  showProfile: false,
  showLocalSetup: false,
  zoom: null,
  toast: null,
  go: (screen) => set({ screen }),
  set: (p) => set(p),
  notify: (toast) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast });
    toastTimer = window.setTimeout(() => set({ toast: null }), 2600);
  },
}));
