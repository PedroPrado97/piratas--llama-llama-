import { motion } from "framer-motion";
import { CardBack } from "../cards/Card";

export type Side = "bottom" | "left" | "top" | "right";
export const SEAT_POS: Record<Side, { x: number; y: number }> = {
  bottom: { x: 50, y: 86 },
  left: { x: 7, y: 42 },
  top: { x: 50, y: 6 },
  right: { x: 93, y: 42 },
};

/** Embaralhar: duas pilhas se intercalando no centro da mesa. */
export function ShuffleOverlay({ width }: { width: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center">
      <div className="relative" style={{ width: width * 2.6, height: width * 1.5 }}>
        {Array.from({ length: 8 }).map((_, i) => {
          const leftPile = i % 2 === 0;
          return (
            <motion.div
              key={i}
              className="absolute top-0 left-1/2"
              style={{ marginLeft: -width / 2 }}
              initial={{ x: 0, y: -i * 1.5 }}
              animate={{ x: [0, leftPile ? -width * 0.75 : width * 0.75, 0], y: [-i * 1.5, -i * 2 - 8, -i * 1.5], rotate: [0, leftPile ? -8 : 8, 0] }}
              transition={{ duration: 0.5, repeat: 1, delay: (i % 4) * 0.04 }}
            >
              <CardBack width={width} />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/** Distribuir: cartas saindo do centro até cada jogador. */
export function DealOverlay({ width }: { width: number }) {
  const order: Side[] = ["left", "top", "right", "bottom"];
  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      {Array.from({ length: 24 }).map((_, i) => {
        const to = SEAT_POS[order[i % 3]];
        return (
          <motion.div
            key={i}
            className="absolute"
            style={{ marginLeft: -width / 2, marginTop: -width * 0.73 }}
            initial={{ left: "50%", top: "45%", opacity: 1, rotate: 0 }}
            animate={{ left: `${to.x}%`, top: `${to.y}%`, opacity: [1, 1, 0], rotate: 180 + i * 7 }}
            transition={{ duration: 0.45, delay: i * 0.045, ease: "easeOut" }}
          >
            <CardBack width={width} />
          </motion.div>
        );
      })}
    </div>
  );
}

/** Passar: cartas viradas para baixo indo de cada adversário ao vizinho da esquerda. */
export function PassOverlay({ width, count }: { width: number; count: number }) {
  const flows: [Side, Side][] = [
    ["left", "top"],
    ["top", "right"],
    ["right", "bottom"],
  ];
  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      {flows.flatMap(([from, to], f) =>
        Array.from({ length: count }).map((_, i) => (
          <motion.div
            key={`${f}-${i}`}
            className="absolute"
            style={{ marginLeft: -width / 2, marginTop: -width * 0.73 }}
            initial={{ left: `${SEAT_POS[from].x}%`, top: `${SEAT_POS[from].y}%`, opacity: 0, rotate: -20 }}
            animate={{
              left: `${SEAT_POS[to].x}%`,
              top: `${SEAT_POS[to].y}%`,
              opacity: [0, 1, 1, 0],
              rotate: 20,
            }}
            transition={{ duration: 0.9, delay: i * 0.08, ease: "easeInOut" }}
          >
            <CardBack width={width} />
          </motion.div>
        )),
      )}
    </div>
  );
}
