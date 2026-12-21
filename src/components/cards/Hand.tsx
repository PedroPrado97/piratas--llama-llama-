import { AnimatePresence, Reorder, motion } from "framer-motion";
import { ZoomIn } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { GameCard } from "../../game/types";
import { CardFace } from "./Card";

interface Props {
  cards: GameCard[];
  order: string[];
  onReorder: (ids: string[]) => void;
  selected: string[];
  onToggle: (id: string) => void;
  onZoom: (card: GameCard) => void;
  cardWidth: number;
  selectable: boolean;
  locked: string[]; // seleções já confirmadas (continuam visíveis até a troca)
  fresh: string[]; // cartas recém-recebidas
  dealing: boolean;
  scrollable: boolean;
  reduced: boolean;
  exitTo: "left" | "center";
}

export function Hand({
  cards,
  order,
  onReorder,
  selected,
  onToggle,
  onZoom,
  cardWidth,
  selectable,
  locked,
  fresh,
  dealing,
  scrollable,
  reduced,
  exitTo,
}: Props) {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const ids = order.filter((id) => byId.has(id));
  const n = ids.length;
  const overlap = scrollable ? cardWidth * 0.12 : cardWidth * 0.18;
  const dragging = useRef(false);
  const press = useRef<number | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => () => {
    if (press.current) clearTimeout(press.current);
  }, []);

  return (
    <div
      className={`relative w-full ${scrollable ? "no-scrollbar overflow-x-auto" : "overflow-visible"}`}
      style={{ paddingTop: cardWidth * 0.32, paddingBottom: cardWidth * 0.1 }}
    >
      <Reorder.Group
        axis="x"
        values={ids}
        onReorder={onReorder}
        className="mx-auto flex items-end justify-center"
        style={{ listStyle: "none", padding: `0 ${cardWidth * 0.3}px`, margin: 0, width: scrollable ? "max-content" : "100%", minWidth: "100%" }}
      >
        <AnimatePresence initial={false} custom={exitTo}>
          {ids.map((id, i) => {
            const card = byId.get(id)!;
            const isSel = selected.includes(id) || locked.includes(id);
            const isLocked = locked.includes(id);
            const isFresh = fresh.includes(id);
            const center = (n - 1) / 2;
            const rot = scrollable ? 0 : (i - center) * Math.min(4, 26 / Math.max(n, 1));
            const arc = scrollable ? 0 : Math.pow(i - center, 2) * cardWidth * 0.008;
            const lift = isSel ? -cardWidth * 0.3 : hover === id ? -cardWidth * 0.14 : 0;
            return (
              <Reorder.Item
                key={id}
                value={id}
                drag={selectable || !isLocked ? "x" : false}
                onDragStart={() => (dragging.current = true)}
                onDragEnd={() => setTimeout(() => (dragging.current = false), 60)}
                initial={
                  reduced
                    ? { opacity: 0 }
                    : dealing
                      ? { y: -320, x: 0, opacity: 0, scale: 0.5, rotate: 0 }
                      : isFresh
                        ? { x: 280, y: -220, opacity: 0, rotate: 25 }
                        : { opacity: 0, y: 40 }
                }
                animate={{ y: arc + lift, opacity: 1, scale: hover === id && !isSel ? 1.06 : 1, rotate: rot, x: 0 }}
                variants={{
                  gone: (dir: string) =>
                    reduced
                      ? { opacity: 0 }
                      : dir === "center"
                        ? { y: -380, scale: 0.6, opacity: 0, rotate: 0, transition: { duration: 0.6 } }
                        : { x: -420, y: -260, rotate: -35, opacity: 0, transition: { duration: 0.55 } },
                }}
                custom={exitTo}
                exit="gone"
                transition={{
                  type: "spring",
                  stiffness: 320,
                  damping: 28,
                  delay: dealing && !reduced ? i * 0.09 : isFresh ? 0.25 + i * 0.05 : 0,
                }}
                style={{
                  marginLeft: i === 0 ? 0 : -overlap,
                  zIndex: hover === id ? 50 : i,
                  transformOrigin: "50% 120%",
                  position: "relative",
                  touchAction: scrollable ? "pan-x" : "none",
                  cursor: selectable ? "pointer" : "grab",
                }}
                onHoverStart={() => setHover(id)}
                onHoverEnd={() => setHover((h) => (h === id ? null : h))}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onZoom(card);
                }}
                onPointerDown={(e) => {
                  if (e.pointerType !== "mouse") {
                    press.current = window.setTimeout(() => {
                      press.current = null;
                      dragging.current = true;
                      onZoom(card);
                      setTimeout(() => (dragging.current = false), 400);
                    }, 480);
                  }
                }}
                onPointerUp={() => {
                  if (press.current) clearTimeout(press.current);
                  press.current = null;
                }}
                onPointerCancel={() => {
                  if (press.current) clearTimeout(press.current);
                  press.current = null;
                }}
                onClick={() => {
                  if (dragging.current) return;
                  if (selectable && !isLocked) onToggle(id);
                }}
              >
                <div
                  className="relative"
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSel}
                  aria-label={`Carta ${card.letter}${isSel ? ", selecionada" : ""}`}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && selectable && !isLocked) {
                      e.preventDefault();
                      onToggle(id);
                    }
                    if (e.key.toLowerCase() === "z") onZoom(card);
                  }}
                  style={{
                    borderRadius: cardWidth * 0.08,
                    boxShadow: isSel
                      ? `0 0 0 ${Math.max(3, cardWidth * 0.035)}px #E9B44C, 0 18px 30px rgba(0,0,0,.55), 0 0 26px rgba(233,180,76,.55)`
                      : "none",
                    opacity: isLocked ? 0.85 : 1,
                  }}
                >
                  <CardFace letter={card.letter} width={cardWidth} />
                  {isFresh && (
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-[#17594F] px-2 py-0.5 text-[11px] font-black text-cream shadow">
                      nova
                    </span>
                  )}
                  {hover === id && (
                    <motion.button
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="absolute right-1 bottom-1 grid h-8 w-8 place-items-center rounded-full bg-ink/80 text-gold"
                      aria-label="Ampliar carta"
                      onClick={(e) => {
                        e.stopPropagation();
                        onZoom(card);
                      }}
                    >
                      <ZoomIn size={16} />
                    </motion.button>
                  )}
                </div>
              </Reorder.Item>
            );
          })}
        </AnimatePresence>
      </Reorder.Group>
    </div>
  );
}
