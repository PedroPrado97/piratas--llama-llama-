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
import { Rules } from "./pages/Rules";
import { unlockAudio } from "./services/audio";
import { useGame } from "./stores/gameStore";
import { useUI } from "./stores/uiStore";

export default function App() {
  const screen = useUI((s) => s.screen);
  const toast = useUI((s) => s.toast);
  const go = useUI((s) => s.go);
  const hasMatch = useGame((s) => !!s.match);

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

  useEffect(() => {
    if (screen === "game" && !hasMatch) go("home");
  }, [screen, hasMatch, go]);

  return (
    <>
      {screen === "home" && <Home />}
      {screen === "game" && <Game />}
      {screen === "rules" && <Rules />}
      {screen === "cards" && <Cards />}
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
