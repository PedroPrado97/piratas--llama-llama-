import { Crown } from "lucide-react";
import { useState } from "react";
import type { PlayerView } from "../../game/view";
import { Avatar } from "../players/avatars";
import { Modal } from "../ui/Modal";
import { ScoreDetail, ranks } from "./ScoreParts";

export function Scoreboard({ view, open, onClose }: { view: PlayerView; open: boolean; onClose: () => void }) {
  const [sel, setSel] = useState<{ pid: string; round: number; pos: number } | null>(null);
  const [pattern, setPattern] = useState<string | null>(null);
  const { sorted, rank } = ranks(view.players.map((p) => p.id), view.totals);
  const byId = Object.fromEntries(view.players.map((p) => [p.id, p]));
  const leaderTotal = Math.max(...Object.values(view.totals));
  const selRecord = sel ? view.history.find((r) => r.round === sel.round) : null;
  const selScore = selRecord?.scores.find((s) => s.playerId === sel?.pid);

  return (
    <Modal open={open} onClose={onClose} title="Placar" wide>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-wood-dark">
          <thead>
            <tr className="text-left text-xs font-black uppercase opacity-70">
              <th className="p-2">Jogador</th>
              {[1, 2, 3, 4].map((r) => (
                <th key={r} className="p-2 text-center">
                  R{r}
                </th>
              ))}
              <th className="p-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((pid) => {
              const p = byId[pid];
              const isLeader = view.totals[pid] === leaderTotal && leaderTotal > 0;
              return (
                <tr key={pid} className={`border-t border-wood-light/30 ${pid === view.me ? "bg-gold/15" : ""}`}>
                  <td className="p-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 font-pirate text-xl">{rank[pid]}º</span>
                      <Avatar id={p.avatar} color={p.color} size={32} />
                      <span className="truncate font-extrabold">{p.name}</span>
                      {isLeader && <Crown size={16} className="text-gold" aria-label="Líder" />}
                    </div>
                  </td>
                  {[1, 2, 3, 4].map((r) => {
                    const rec = view.history.find((h) => h.round === r);
                    const s = rec?.scores.find((x) => x.playerId === pid);
                    return (
                      <td key={r} className="p-1 text-center">
                        {s ? (
                          <button
                            className={`min-w-[44px] rounded-md px-2 py-1 font-black hover:bg-gold/30 ${sel?.pid === pid && sel.round === r ? "bg-gold/40" : ""}`}
                            onClick={() => {
                              setPattern(null);
                              setSel(sel?.pid === pid && sel.round === r ? null : { pid, round: r, pos: 0 });
                            }}
                            aria-label={`Rodada ${r}: ${s.roundTotal} pontos. Ver detalhes`}
                          >
                            {s.roundTotal}
                          </button>
                        ) : (
                          <span className="opacity-40">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="p-2 text-right text-xl font-black text-pirate-red">{view.totals[pid]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {view.history.length === 0 && <p className="mt-3 text-center font-serif italic text-wood">Nenhuma rodada encerrada ainda.</p>}
      {sel && selScore && selRecord && (
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap gap-1">
            {selScore.goalScores.map((g, i) => (
              <button
                key={i}
                className={`rounded-md border-2 px-2 py-1 text-sm font-black ${sel.pos === i ? "border-gold bg-wood-dark text-gold" : "border-wood/40 text-wood-dark"}`}
                onClick={() => {
                  setPattern(null);
                  setSel({ ...sel, pos: i });
                }}
              >
                {i + 1}º objetivo · {g.goal} · {g.total}
              </button>
            ))}
          </div>
          <ScoreDetail
            playerName={`${byId[sel.pid].name} (rodada ${sel.round})`}
            score={selScore.goalScores[sel.pos]}
            hand={selScore.hand}
            activePattern={pattern}
            onPattern={setPattern}
          />
        </div>
      )}
    </Modal>
  );
}
