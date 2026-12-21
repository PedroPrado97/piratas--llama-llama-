import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { isSpecialPattern } from "../../game/scoring";
import type { PlayerView } from "../../game/view";
import { play } from "../../services/audio";
import { CoinBurst, CountUp } from "../animations/Effects";
import { Avatar } from "../players/avatars";
import { Modal } from "../ui/Modal";
import { MiniHand, ScoreDetail, ranks } from "./ScoreParts";

export function RoundResults({ view, onContinue, reduced, matchOver, waiting }: { view: PlayerView; onContinue: () => void; reduced: boolean; matchOver: boolean; waiting?: string }) {
  const record = view.history[view.history.length - 1];
  const [open, setOpen] = useState<{ pid: string; pos: number } | null>(null);
  const [pattern, setPattern] = useState<string | null>(null);
  const [burst, setBurst] = useState(false);

  useEffect(() => {
    if (!record) return;
    const me = record.scores.find((s) => s.playerId === view.me);
    const special = me?.goalScores.some((g) => g.breakdown.some((b) => isSpecialPattern(b.pattern) && b.occurrences > 0));
    const t = setTimeout(() => {
      play("coin");
      if (special) {
        play("combo");
        setBurst(true);
      }
    }, 500);
    return () => clearTimeout(t);
  }, [record, view.me]);

  if (!record) return null;
  const { sorted, rank } = ranks(view.players.map((p) => p.id), view.totals);
  const byId = Object.fromEntries(view.players.map((p) => [p.id, p]));

  return (
    <Modal
      open
      closable={false}
      onClose={() => {}}
      wide
      title={`Fim da rodada ${record.round}`}
      footer={
        waiting ? (
          <div className="font-bold text-wood-dark" role="status">{waiting}</div>
        ) : (
          <button className="btn btn-gold" onClick={onContinue} autoFocus>
            {matchOver ? "Ver resultado final" : `Começar rodada ${record.round + 1}`}
          </button>
        )
      }
    >
      <div className="relative">
        {burst && !reduced && <CoinBurst onDone={() => setBurst(false)} />}
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-wood-dark">
          <span className="font-extrabold">Objetivos da rodada:</span>
          {record.goals
            .slice()
            .sort((a, b) => a.position - b.position)
            .map((g) => (
              <span key={g.position} className="rounded-md bg-wood-dark px-2 py-0.5 font-black text-cream">
                {g.position + 1}º {g.letter}
              </span>
            ))}
          <span className="opacity-70">· Toque numa pontuação para ver o detalhamento.</span>
        </div>
        <div className="flex flex-col gap-2">
          {sorted.map((pid, row) => {
            const p = byId[pid];
            const s = record.scores.find((x) => x.playerId === pid)!;
            const isOpen = open?.pid === pid;
            return (
              <motion.div
                key={pid}
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: row * 0.12 }}
                className={`rounded-2xl border-2 p-2 sm:p-3 ${pid === view.me ? "border-gold bg-gold/15" : "border-wood-light/30 bg-cream/40"}`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex w-full items-center gap-2 sm:w-44">
                    <span className="w-6 text-center font-pirate text-2xl text-wood">{rank[pid]}º</span>
                    <Avatar id={p.avatar} color={p.color} size={40} />
                    <span className="truncate font-extrabold text-wood-dark">{p.name}</span>
                  </div>
                  <MiniHand hand={s.hand} width={30} />
                  <div className="flex gap-1">
                    {s.goalScores.map((g, i) => {
                      const special = g.breakdown.some((b) => isSpecialPattern(b.pattern) && b.occurrences > 0);
                      const active = isOpen && open?.pos === i;
                      return (
                        <button
                          key={i}
                          onClick={() => {
                            setPattern(null);
                            setOpen(active ? null : { pid, pos: i });
                          }}
                          className={`relative grid min-w-[48px] place-items-center rounded-lg border-2 px-1.5 py-1 leading-none ${active ? "border-gold bg-wood-dark text-gold" : "border-wood/40 bg-cream text-wood-dark hover:border-gold"}`}
                          aria-label={`Objetivo ${i + 1} (${g.goal}): ${g.total} pontos. Ver detalhes`}
                        >
                          <span className="text-[10px] font-extrabold opacity-70">
                            {i + 1}º · {g.goal}
                          </span>
                          <span className="text-lg font-black">{g.total}</span>
                          {special && <Sparkles size={12} className="absolute -top-1.5 -right-1.5 text-gold drop-shadow" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="ml-auto flex items-end gap-4 text-right text-wood-dark">
                    <div>
                      <div className="text-[11px] font-extrabold uppercase opacity-70">Rodada</div>
                      <div className="text-2xl font-black">
                        +<CountUp to={s.roundTotal} reduced={reduced} />
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-extrabold uppercase opacity-70">Total</div>
                      <div className="text-3xl font-black text-pirate-red">
                        <CountUp to={s.accumulatedTotal} reduced={reduced} duration={1.3} />
                      </div>
                    </div>
                  </div>
                </div>
                {isOpen && (
                  <div className="mt-3">
                    <ScoreDetail
                      playerName={p.name}
                      score={s.goalScores[open!.pos]}
                      hand={s.hand}
                      activePattern={pattern}
                      onPattern={setPattern}
                    />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
        {matchOver && (
          <p className="mt-3 text-center font-serif text-lg text-wine">
            {Object.values(view.totals).some((t) => t >= 100) ? "Alguém chegou a 100 pontos: a partida termina aqui!" : "Quarta rodada concluída: fim da partida!"}
          </p>
        )}
      </div>
    </Modal>
  );
}
