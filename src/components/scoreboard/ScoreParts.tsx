import { CARD_NAMES } from "../../game/deck";
import { cardsForPattern } from "../../game/scoring";
import type { GoalScore, Letter } from "../../game/types";
import { CardFace } from "../cards/Card";

export const LETTER_COLORS: Record<Letter, string> = {
  A: "#C8102E", B: "#D94F0F", C: "#E8A90E", D: "#0F7A3F", E: "#1064AA", F: "#6E3191", G: "#8A7414",
};

export function Pattern({ pattern, size = 22 }: { pattern: string; size?: number }) {
  return (
    <span className="inline-flex flex-wrap gap-0.5 align-middle" aria-label={pattern.split("").join(" ")}>
      {pattern.split("").map((l, i) => (
        <span
          key={i}
          className="grid place-items-center rounded-[5px] font-black text-white"
          style={{
            width: size,
            height: size * 1.1,
            fontSize: size * 0.62,
            background: LETTER_COLORS[l as Letter],
            color: l === "C" ? "#321B14" : "#fff",
            boxShadow: "0 2px 0 #321B14",
          }}
        >
          {l}
        </span>
      ))}
    </span>
  );
}

export function MiniHand({ hand, highlight = [], width = 34 }: { hand: Letter[]; highlight?: number[]; width?: number }) {
  return (
    <div className="flex flex-wrap gap-1">
      {hand.map((l, i) => {
        const on = highlight.includes(i);
        return (
          <div
            key={i}
            style={{
              borderRadius: width * 0.08,
              transform: on ? "translateY(-4px)" : undefined,
              boxShadow: on ? "0 0 0 3px #E9B44C, 0 0 14px rgba(233,180,76,.8)" : undefined,
              opacity: highlight.length && !on ? 0.45 : 1,
              transition: "all .2s",
            }}
          >
            <CardFace letter={l} width={width} />
          </div>
        );
      })}
    </div>
  );
}

export function ScoreDetail({
  playerName,
  score,
  hand,
  activePattern,
  onPattern,
}: {
  playerName: string;
  score: GoalScore;
  hand: Letter[];
  activePattern: string | null;
  onPattern: (p: string | null) => void;
}) {
  return (
    <div className="rounded-xl border-2 border-wood-light/40 bg-cream/70 p-3">
      <div className="mb-2 font-serif text-lg text-wood-dark">
        {playerName} — Objetivo {score.goal} <span className="text-sm italic">({CARD_NAMES[score.goal]})</span>
      </div>
      <table className="w-full text-sm text-wood-dark">
        <thead>
          <tr className="text-left text-xs font-black uppercase opacity-70">
            <th className="pb-1">Condição</th>
            <th className="pb-1 text-center">Ocorrências</th>
            <th className="pb-1 text-right">Pontos</th>
          </tr>
        </thead>
        <tbody>
          {score.breakdown.map((b) => (
            <tr
              key={b.pattern}
              className={`cursor-pointer border-t border-wood-light/25 ${activePattern === b.pattern ? "bg-gold/30" : "hover:bg-gold/15"}`}
              onClick={() => onPattern(activePattern === b.pattern ? null : b.pattern)}
              title="Clique para destacar as cartas na mão"
            >
              <td className="py-1.5">
                <Pattern pattern={b.pattern} size={18} />
                <span className="ml-2 text-xs opacity-70">× {b.pointsPerOccurrence}</span>
              </td>
              <td className="text-center font-extrabold">{b.occurrences}</td>
              <td className="text-right text-base font-black">{b.subtotal}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-wood-dark/40">
            <td className="pt-1.5 font-black">Total</td>
            <td />
            <td className="pt-1.5 text-right text-lg font-black">{score.total}</td>
          </tr>
        </tbody>
      </table>
      {score.goal === "G" && <p className="mt-2 text-xs italic">A carta G não tem valor individual: só pontuam ABCDEF e os pares AA.</p>}
      <div className="mt-3">
        <MiniHand hand={hand} highlight={activePattern ? cardsForPattern(hand, activePattern) : []} />
      </div>
    </div>
  );
}

/** Classificação com empates (1º, 1º, 3º...). */
export function ranks(ids: string[], totals: Record<string, number>) {
  const sorted = ids.slice().sort((a, b) => totals[b] - totals[a]);
  const rank: Record<string, number> = {};
  sorted.forEach((id, i) => {
    rank[id] = i > 0 && totals[id] === totals[sorted[i - 1]] ? rank[sorted[i - 1]] : i + 1;
  });
  return { sorted, rank };
}
