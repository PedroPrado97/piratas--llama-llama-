import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { preloadCardImages } from "./components/cards/Card";
import { LocalSetupModal } from "./components/modals/LocalSetupModal";
import { ProfileModal } from "./components/modals/ProfileModal";
import { SettingsModal } from "./components/modals/SettingsModal";
import { ZoomModal } from "./components/modals/ZoomModal";
import { Cards } from "./pages/Cards";
import { Game } from "./pages/Game";
import { Home } from "./pages/Home";
import { Lobby } from "./pages/Lobby";
import { Online } from "./pages/Online";
import { Rules } from "./pages/Rules";
import { unlockAudio } from "./services/audio";
import { useGame } from "./stores/gameStore";
import { useOnline } from "./stores/onlineStore";
import { useUI } from "./stores/uiStore";

export default function App() {
  const screen = useUI((s) => s.screen);
  const toast = useUI((s) => s.toast);
  const go = useUI((s) => s.go);
  const hasMatch = useGame((s) => !!s.match);
  const mode = useUI((s) => s.mode);
  const set = useUI((s) => s.set);
  const notify = useUI((s) => s.notify);
  const roomStatus = useOnline((s) => s.room?.status ?? null);
  const hasSession = useOnline((s) => !!s.session);
  const kicked = useOnline((s) => s.kickedMessage);
  const clearKicked = useOnline((s) => s.clearKicked);

  useEffect(() => {
    preloadCardImages();
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // Link de convite (?sala=CODIGO) e volta automática para a sala online.
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("sala");
    if (code) {
      history.replaceState(null, "", location.pathname);
      set({ pendingCode: code.toUpperCase().slice(0, 6), onlineTab: "join" });
      go("online");
      return;
    }
    void useOnline
      .getState()
      .resume()
      .then((ok) => {
        if (ok && useUI.getState().screen === "home") {
          set({ mode: "online" });
          go(useOnline.getState().room?.status === "lobby" ? "lobby" : "game");
        }
      });
  }, [go, set]);

  useEffect(() => {
    if (mode === "local" && screen === "game" && !hasMatch) go("home");
  }, [mode, screen, hasMatch, go]);

  useEffect(() => {
    if (mode !== "online") return;
    if (!hasSession && (screen === "lobby" || screen === "game")) {
      set({ mode: "local" });
      go("home");
      return;
    }
    if (roomStatus === "lobby" && screen === "game") go("lobby");
    if ((roomStatus === "playing" || roomStatus === "finished") && screen === "lobby") go("game");
  }, [mode, screen, hasSession, roomStatus, go, set]);

  useEffect(() => {
    if (kicked) {
      notify(kicked);
      clearKicked();
    }
  }, [kicked, notify, clearKicked]);

  return (
    <>
      {screen === "home" && <Home />}
      {screen === "game" && <Game />}
      {screen === "rules" && <Rules />}
      {screen === "cards" && <Cards />}
      {screen === "online" && <Online />}
      {screen === "lobby" && <Lobby />}
      <ProfileModal />
      <SettingsModal />
      <LocalSetupModal />
      <ZoomModal />
      <AnimatePresence>
        {toast && (
          <motion.div
            className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-xl border-2 border-gold/60 bg-ink px-4 py-2.5 text-center font-bold text-cream shadow-2xl"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
