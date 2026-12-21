// Uma única "alça" para a mesa de jogo: a mesma tela serve para a partida local
// (contra bots, no aparelho) e para a online (servidor manda).
import { isMatchOver } from "../game/match";
import type { PlayerView } from "../game/view";
import type { RoomSnapshot } from "../online/protocol";
import { useGame } from "./gameStore";
import { useOnline } from "./onlineStore";
import { useUI } from "./uiStore";

export interface Controller {
  mode: "local" | "online";
  view: PlayerView | null;
  error: string | null;
  matchOver: boolean;
  room: RoomSnapshot | null; // só online
  serverOffset: number;
  offline: boolean;
  isHost: boolean;
  submitGoal: (id: string) => void;
  submitPass: (ids: string[]) => void;
  continueAfterResults: () => void;
  playAgain: () => void;
  leave: () => void;
  clearError: () => void;
  setSpeed: (s: number) => void;
}

export function useController(): Controller {
  const mode = useUI((s) => s.mode);
  const local = useGame();
  const online = useOnline();
  if (mode === "online") {
    const room = online.room;
    return {
      mode,
      view: online.view,
      error: online.error,
      matchOver: !!room?.matchOver,
      room,
      serverOffset: online.serverOffset,
      offline: online.offline,
      isHost: !!room && !!room.seats[room.mySeat]?.isHost,
      submitGoal: online.submitGoal,
      submitPass: online.submitPass,
      continueAfterResults: online.continueAfterResults,
      playAgain: online.playAgain,
      leave: online.leave,
      clearError: online.clearError,
      setSpeed: online.setSpeed,
    };
  }
  return {
    mode,
    view: local.view,
    error: local.error,
    matchOver: !!local.match && isMatchOver(local.match),
    room: null,
    serverOffset: 0,
    offline: false,
    isHost: true,
    submitGoal: local.submitGoal,
    submitPass: local.submitPass,
    continueAfterResults: local.continueAfterResults,
    playAgain: local.playAgain,
    leave: local.leave,
    clearError: local.clearError,
    setSpeed: local.setSpeed,
  };
}
