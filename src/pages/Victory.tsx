import { motion } from "framer-motion";
import { Crown, Home, RotateCcw, Share2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { CoinRain, TreasureChest } from "../components/animations/Effects";
import { Avatar } from "../components/players/avatars";
import { Scoreboard } from "../components/scoreboard/Scoreboard";
import { ranks } from "../components/scoreboard/ScoreParts";
import type { PlayerView } from "../game/view";
import { useController } from "../stores/controller";
import { usePlayer } from "../stores/playerStore";
import { useUI } from "../stores/uiStore";

export function Victory({ view }: { view: PlayerView }) {
  const [open, setOpen] = useState(false);
  const [showScores, setShowScores] = useState(false);
  const { playAgain, leave, mode, isHost } = useController();
  const online = mode === "online";
  const ui = useUI();
  const reduced = usePlayer((s) => s.settings.reducedMotion);
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 400);
    return () => clearTimeout(t);
  }, []);

  const winners = view.winners ?? [];
  const byId = Object.fromEntries(view.players.map((p) => [p.id, p]));
  const iWon = winners.includes(view.me);
  const { sorted, rank } = ranks(view.players.map((p) => p.id), view.totals);
  const title =
    winners.length > 1 ? (iWon ? "Tesouro dividido — e uma parte é sua!" : "Tesouro dividido!") : iWon ? "O tesouro é seu!" : `O tesouro é de ${byId[winners[0]]?.name}!`;

  const share = async () => {
    const lines = sorted.map((id) => `${rank[id]}º ${byId[id].name}: ${view.totals[id]} pts`);
    const text = `PIRATAS — ${title}\n${lines.join("\n")}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "PIRATAS", text });
        return;
      }
    } catch {
      /* cai para copiar */
    }
    try {
      await navigator.clipboard.writeText(text);
      ui.notify("Resultado copiado. É só colar onde quiser!");
    } catch {
      ui.notify("Não foi possível copiar neste navegador.");
    }
  };

  return (
    <div className="wood-table felt-vignette safe app-h relative overflow-y-auto">
      {!reduced && <CoinRain />}
      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 py-6 text-center">
        <TreasureChest open={open} size={Math.min(220, window.innerWidth * 0.5)} />
        <motion.h1
          className="mt-2 font-pirate text-5xl leading-none gold-text sm:text-6xl"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.6, type: "spring" }}
        >
          {title}
        </motion.h1>
        <div className="mt-4 flex flex-wrap justify-center gap-4">
          {winners.map((id) => (
            <motion.div key={id} className="flex flex-col items-center" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 }}>
              <div className="relative">
                <Crown className="absolute -top-6 left-1/2 -translate-x-1/2 text-gold drop-shadow" size={34} />
                <Avatar id={byId[id].avatar} color={byId[id].color} size={110} />
              </div>
              <div className="mt-1 text-xl font-black text-cream">{byId[id].name}</div>
              <div className="text-3xl font-black text-gold">{view.totals[id]} pontos</div>
            </motion.div>
          ))}
        </div>

        <div className="parchment mt-6 w-full rounded-2xl p-3 text-left">
          <h2 className="font-serif text-2xl">Classificação final</h2>
          <table className="mt-2 w-full">
            <thead>
              <tr className="text-xs font-black uppercase opacity-70">
                <th className="text-left">Jogador</th>
                {view.history.map((r) => (
                  <th key={r.round} className="text-center">
                    R{r.round}
                  </th>
                ))}
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((id) => (
                <tr key={id} className={`border-t border-wood-light/30 ${winners.includes(id) ? "bg-gold/25" : ""}`}>
                  <td className="py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-7 font-pirate text-xl">{rank[id]}º</span>
                      <Avatar id={byId[id].avatar} color={byId[id].color} size={30} />
                      <span className="truncate font-extrabold">{byId[id].name}</span>
                    </div>
                  </td>
                  {view.history.map((r) => (
                    <td key={r.round} className="text-center font-bold">
                      {r.scores.find((s) => s.playerId === id)?.roundTotal}
                    </td>
                  ))}
                  <td className="text-right text-xl font-black text-pirate-red">{view.totals[id]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="mt-2 text-sm font-bold underline" onClick={() => setShowScores(true)}>
            Ver detalhamento de cada rodada
          </button>
        </div>

        <div className="mt-5 grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
          {online ? (
            isHost ? (
              <button className="btn btn-gold col-span-2" onClick={playAgain}>
                <RotateCcw size={18} /> Revanche com a mesma sala
              </button>
            ) : (
              <div className="col-span-2 grid place-items-center rounded-xl bg-ink/60 px-2 py-2 text-sm font-bold text-cream" role="status">
                Aguardando o anfitrião chamar a revanche…
              </div>
            )
          ) : (
            <>
              <button className="btn btn-gold" onClick={playAgain}>
                <RotateCcw size={18} /> Jogar novamente
              </button>
              <button
                className="btn"
                onClick={() => {
                  leave();
                  ui.go("home");
                  ui.set({ showLocalSetup: true });
                }}
              >
                <Users size={18} /> Voltar à sala
              </button>
            </>
          )}
          <button className="btn" onClick={share}>
            <Share2 size={18} /> Compartilhar
          </button>
          <button
            className="btn"
            onClick={() => {
              leave();
              ui.go("home");
            }}
          >
            <Home size={18} /> Menu principal
          </button>
        </div>
      </div>
      <Scoreboard view={view} open={showScores} onClose={() => setShowScores(false)} />
    </div>
  );
}
