import { create } from "zustand";
import { load, save } from "../services/storage";
import { setMusicEnabled, setSfxEnabled } from "../services/audio";
import type { BotDifficulty } from "../game/types";

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  color: string;
}
export interface Settings {
  sfx: boolean;
  music: boolean;
  reducedMotion: boolean;
  botDifficulty: BotDifficulty;
}

const DEFAULT_SETTINGS: Settings = { sfx: true, music: false, reducedMotion: false, botDifficulty: "medio" };

interface PlayerState {
  profile: Profile | null;
  settings: Settings;
  setProfile: (p: Omit<Profile, "id">) => void;
  updateSettings: (s: Partial<Settings>) => void;
}

const initialSettings = { ...DEFAULT_SETTINGS, ...load<Partial<Settings>>("piratas.settings", {}) };
setSfxEnabled(initialSettings.sfx);
setMusicEnabled(initialSettings.music);

export const usePlayer = create<PlayerState>((set, get) => ({
  profile: load<Profile | null>("piratas.profile", null),
  settings: initialSettings,
  setProfile: (p) => {
    const profile = { id: get().profile?.id ?? `local-${crypto.randomUUID?.() ?? Date.now()}`, ...p };
    save("piratas.profile", profile);
    set({ profile });
  },
  updateSettings: (s) => {
    const settings = { ...get().settings, ...s };
    save("piratas.settings", settings);
    setSfxEnabled(settings.sfx);
    if (s.music !== undefined) setMusicEnabled(settings.music);
    set({ settings });
  },
}));
