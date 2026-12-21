import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect } from "react";
import { CARD_IMAGES, CARD_NAMES } from "../../game/deck";
import { useUI } from "../../stores/uiStore";
import { CardImage } from "../cards/Card";

export function ZoomModal() {
  const zoom = useUI((s) => s.zoom);
  const set = useUI((s) => s.set);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && set({ zoom: null });
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [set]);
  const src = zoom ? (zoom.kind === "card" ? CARD_IMAGES[zoom.letter] : zoom.src) : "";
  const alt = zoom ? (zoom.kind === "card" ? `Carta ${zoom.letter} — ${CARD_NAMES[zoom.letter]}` : zoom.alt) : "";
  return (
    <AnimatePresence>
      {zoom && (
        <motion.div
          className="fixed inset-0 z-[60] grid place-items-center p-4"
          style={{ background: "rgba(15,9,7,.82)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => set({ zoom: null })}
          role="dialog"
          aria-label={alt}
        >
          <motion.div initial={{ scale: 0.7, rotate: -4 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0.8, opacity: 0 }}>
            <CardImage src={src} alt={alt} width="min(420px, 82vw, calc(84dvh * 840 / 1232))" />
          </motion.div>
          <button className="icon-btn absolute top-4 right-4" aria-label="Fechar">
            <X />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
