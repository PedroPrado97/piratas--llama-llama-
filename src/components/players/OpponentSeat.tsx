import { motion } from "framer-motion";
import { Bot, Check, Crown, Hourglass } from "lucide-react";
import type { PlayerInfo } from "../../game/types";
import { CardBack } from "../cards/Card";
import { Avatar } from "./avatars";

const DIFF_LABEL = { facil: "fácil", medio: "médio", dificil: "difícil" } as const;

export function OpponentSeat({
  player,
  score,
  cardCount,
  status,
  side,
  compact,
  leader,
  cardWidth,
  tag,
}: {
  player: PlayerInfo;
  score: number;
  cardCount: number;
  status: "thinking" | "confirmed" | "idle";
  side: "left" | "top" | "right";
  compact: boolean;
  leader: boolean;
  cardWidth: number;
  tag?: string;
}) {
  const vertical = side !== "top" && !compact;
  const backs = Array.from({ length: cardCount });
  return (
    <div className={`flex items-center gap-2 ${vertical ? "flex-col" : "flex-row"} ${compact ? "flex-col" : ""}`}>
      <div
        className="relative flex items-center gap-2 rounded-2xl px-2 py-1.5"
        style={{
          background: "rgba(33,23,19,.78)",
          border: `2px solid ${status === "thinking" ? "rgba(233,180,76,.8)" : "rgba(233,180,76,.25)"}`,
          boxShadow: status === "thinking" ? "0 0 18px rgba(233,180,76,.35)" : undefined,
        }}
      >
        <div className="relative">
          <Avatar id={player.avatar} color={player.color} size={compact ? 38 : 50} />
          {leader && (
            <Crown size={16} className="absolute -top-2 -left-1 rotate-[-20deg] text-gold drop-shadow" aria-label="Líder" />
          )}
        </div>
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1 truncate text-[13px] font-extrabold text-cream sm:text-sm" style={{ maxWidth: compact ? 88 : 150 }}>
            <span className="truncate">{player.name}</span>
            {player.isBot && (
              <span title={`Bot ${DIFF_LABEL[player.botDifficulty ?? "medio"]}`} className="flex-none text-gold/80">
                <Bot size={13} />
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[12px] text-parchment/80">
            <span className="text-base font-black text-gold">{score}</span>
            <span>pts</span>
            {!compact && <span>· {cardCount} cartas</span>}
          </div>
          {tag && <div className="mt-0.5 rounded bg-[#541525] px-1 text-[10px] font-extrabold text-cream">{tag}</div>}
        </div>
        <div className="absolute -right-2 -bottom-2">
          {status === "confirmed" && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid h-6 w-6 place-items-center rounded-full bg-[#17594F] text-cream shadow" aria-label="Confirmado">
              <Check size={14} strokeWidth={3} />
            </motion.span>
          )}
          {status === "thinking" && (
            <span className="grid h-6 w-6 place-items-center rounded-full bg-[#541525] text-gold shadow" aria-label="Escolhendo">
              <Hourglass size={13} className="animate-pulse" />
            </span>
          )}
        </div>
      </div>
      {!compact && (
        <div className="relative flex flex-row" style={{ padding: 2 }}>
          {backs.map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.03 }}
              style={{
                marginLeft: i ? -cardWidth * 0.68 : 0,
                transform: `rotate(${(i - (backs.length - 1) / 2) * 5}deg)`,
                transformOrigin: "50% 120%",
                width: cardWidth,
                height: cardWidth * 1.47,
                display: "grid",
                placeItems: "center",
              }}
            >
              <CardBack width={cardWidth} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
