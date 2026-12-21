import { motion } from "framer-motion";
import { CARD_IMAGES, CARD_NAMES, EXTRA_IMAGES } from "../../game/deck";
import { PASS_SEQUENCE } from "../../game/types";
import type { PlayerView } from "../../game/view";
import { CardImage, FlipCard } from "../cards/Card";

export function GoalsRow({
  view,
  width,
  onZoom,
  reduced,
}: {
  view: PlayerView;
  width: number;
  onZoom: (src: string, alt: string) => void;
  reduced: boolean;
}) {
  const h = width * (1232 / 840);
  const offset = h * 0.25; // parte visível da PASS acima do objetivo
  const placed = view.goals.length === 4;
  const activeIdx =
    ["REVEALING_GOAL", "SELECTING_PASS", "WAITING_PLAYERS", "PASSING_CARDS"].includes(view.phase) ? view.passIndex : -1;

  return (
    <div className="flex items-start justify-center" style={{ gap: width * 0.14 }} aria-label="Objetivos da rodada">
      {[0, 1, 2, 3].map((pos) => {
        const goal = view.goals.find((g) => g.position === pos);
        const active = pos === activeIdx;
        return (
          <div key={pos} className="relative" style={{ width, height: h + offset }}>
            <button
              className="absolute top-0 left-0 block"
              onClick={() => onZoom(EXTRA_IMAGES.PASS[pos], `PASS ${pos + 1}: passe ${PASS_SEQUENCE[pos]} cartas`)}
              aria-label={`Posição ${pos + 1}: passe ${PASS_SEQUENCE[pos]} carta${pos < 3 ? "s" : ""}`}
              style={{ borderRadius: width * 0.07 }}
            >
              <CardImage
                src={EXTRA_IMAGES.PASS[pos]}
                alt={`PASS ${pos + 1}`}
                width={width}
                style={{
                  filter: active ? "none" : "brightness(.82)",
                  boxShadow: active ? "0 0 0 3px #E9B44C, 0 0 28px rgba(233,180,76,.7)" : undefined,
                }}
              />
            </button>
            {goal && placed && (
              <motion.div
                className="absolute left-0"
                style={{ top: offset }}
                initial={reduced ? false : { y: -180, opacity: 0, scale: 0.7 }}
                animate={{ y: active ? -4 : 0, opacity: 1, scale: active ? 1.04 : 1 }}
                transition={{ delay: reduced ? 0 : pos * 0.15, type: "spring", stiffness: 260, damping: 24 }}
              >
                <button
                  className="block"
                  disabled={!goal.revealed}
                  onClick={() => goal.letter && onZoom(CARD_IMAGES[goal.letter], `Objetivo ${goal.letter}`)}
                  aria-label={goal.revealed ? `Objetivo ${pos + 1}: ${goal.letter}, ${CARD_NAMES[goal.letter!]}` : `Objetivo ${pos + 1}: oculto`}
                  style={{ borderRadius: width * 0.07, cursor: goal.revealed ? "zoom-in" : "default" }}
                >
                  <FlipCard letter={goal.letter} revealed={goal.revealed} width={width} instant={reduced} />
                </button>
              </motion.div>
            )}
          </div>
        );
      })}
    </div>
  );
}
