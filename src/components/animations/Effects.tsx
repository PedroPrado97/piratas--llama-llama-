import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useMemo } from "react";

/** Contagem progressiva de pontos. */
export function CountUp({ to, duration = 0.9, reduced }: { to: number; duration?: number; reduced?: boolean }) {
  const v = useMotionValue(reduced ? to : 0);
  const rounded = useTransform(v, (x) => Math.round(x).toString());
  useEffect(() => {
    if (reduced) {
      v.set(to);
      return;
    }
    const c = animate(v, to, { duration, ease: "easeOut" });
    return () => c.stop();
  }, [to, duration, reduced, v]);
  return <motion.span>{rounded}</motion.span>;
}

export function Coin({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="11" fill="#E9B44C" stroke="#6b3d10" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="7.5" fill="none" stroke="#b9822a" strokeWidth="1.5" />
      <path d="M9.5 8.5 L14.5 15.5 M14.5 8.5 L9.5 15.5" stroke="#8a5a1a" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="8.5" cy="7" rx="2.5" ry="1.4" fill="#fff6d0" opacity=".7" />
    </svg>
  );
}

/** Pequena explosão de moedas douradas. */
export function CoinBurst({ count = 14, onDone }: { count?: number; onDone?: () => void }) {
  const coins = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 320,
        y: -80 - Math.random() * 200,
        r: (Math.random() - 0.5) * 720,
        d: Math.random() * 0.2,
      })),
    [count],
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-40 grid place-items-center overflow-visible">
      {coins.map((c, i) => (
        <motion.div
          key={i}
          className="absolute"
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: c.x, y: [0, c.y, c.y + 260], opacity: [1, 1, 0], rotate: c.r, scale: 1 }}
          transition={{ duration: 1.4, delay: c.d, ease: "easeOut" }}
          onAnimationComplete={i === 0 ? onDone : undefined}
        >
          <Coin />
        </motion.div>
      ))}
    </div>
  );
}

/** Chuva de moedas para a vitória. */
export function CoinRain({ count = 40 }: { count?: number }) {
  const coins = useMemo(
    () => Array.from({ length: count }, () => ({ x: Math.random() * 100, d: Math.random() * 3, s: 14 + Math.random() * 18, t: 2.5 + Math.random() * 2 })),
    [count],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {coins.map((c, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ left: `${c.x}%`, top: -40 }}
          animate={{ y: ["0vh", "110vh"], rotate: [0, 540] }}
          transition={{ duration: c.t, delay: c.d, repeat: Infinity, ease: "linear" }}
        >
          <Coin size={c.s} />
        </motion.div>
      ))}
    </div>
  );
}

export function TreasureChest({ open, size = 200 }: { open: boolean; size?: number }) {
  return (
    <svg width={size} height={size * 0.85} viewBox="0 0 200 170" aria-label="Baú de tesouro aberto">
      <ellipse cx="100" cy="160" rx="85" ry="9" fill="rgba(0,0,0,.4)" />
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: open ? 1 : 0 }} transition={{ delay: 0.5 }}>
        <ellipse cx="100" cy="78" rx="70" ry="30" fill="#ffd36b" opacity=".45" />
        {[[60, 80], [80, 72], [100, 70], [120, 73], [140, 80], [72, 86], [128, 86], [100, 82]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="11" fill="#E9B44C" stroke="#6b3d10" strokeWidth="2" />
            <circle cx={x - 3} cy={y - 3} r="3" fill="#fff6d0" opacity=".8" />
          </g>
        ))}
        <path d="M95 66 l5 -12 l5 12 l-5 6 z" fill="#c22c37" stroke="#541525" strokeWidth="2" />
      </motion.g>
      <rect x="25" y="85" width="150" height="70" rx="8" fill="#7a452b" stroke="#211713" strokeWidth="4" />
      <rect x="25" y="100" width="150" height="10" fill="#E9B44C" stroke="#211713" strokeWidth="3" />
      <rect x="45" y="85" width="12" height="70" fill="#E9B44C" stroke="#211713" strokeWidth="3" />
      <rect x="143" y="85" width="12" height="70" fill="#E9B44C" stroke="#211713" strokeWidth="3" />
      <rect x="88" y="104" width="24" height="26" rx="4" fill="#E9B44C" stroke="#211713" strokeWidth="3" />
      <circle cx="100" cy="114" r="3" fill="#211713" />
      <motion.g
        style={{ originX: "100px", originY: "88px" }}
        initial={{ rotateX: 0 }}
        animate={{ y: open ? -40 : 0, scaleY: open ? 0.55 : 1 }}
        transition={{ duration: 0.7, ease: [0.3, 1.4, 0.5, 1] }}
      >
        <path d="M25 88 C25 40 175 40 175 88 Z" fill="#8a4f31" stroke="#211713" strokeWidth="4" />
        <path d="M45 88 C45 52 57 50 57 52 L57 88 Z M143 88 L143 52 C143 50 155 52 155 88 Z" fill="#E9B44C" stroke="#211713" strokeWidth="3" />
      </motion.g>
    </svg>
  );
}
