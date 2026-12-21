import { motion } from "framer-motion";
import { RotateCw } from "lucide-react";
import { useState } from "react";
import { CARD_DISTRIBUTION, CARD_NAMES, CARD_VALUES, EXTRA_IMAGES } from "../../game/deck";
import { SCORE_RULES } from "../../game/scoring";
import { LETTERS, type Letter } from "../../game/types";
import { CardImage } from "../cards/Card";
import { Pattern } from "../scoreboard/ScoreParts";
import { Modal } from "../ui/Modal";

export function HelpModal({ open, onClose, active = [] }: { open: boolean; onClose: () => void; active?: Letter[] }) {
  const [back, setBack] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Ajuda" wide>
      <div className="grid gap-5 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-3">
          <div style={{ perspective: 1400, width: "min(300px, 70vw)" }}>
            <motion.div
              animate={{ rotateY: back ? 180 : 0 }}
              transition={{ duration: 0.6 }}
              style={{ transformStyle: "preserve-3d", position: "relative", aspectRatio: "840/1232" }}
            >
              <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden" }}>
                <CardImage src={EXTRA_IMAGES.helpFront} alt="Carta de ajuda: objetivos A, B e C" width="100%" />
              </div>
              <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
                <CardImage src={EXTRA_IMAGES.helpBack} alt="Carta de ajuda: objetivos D, E, F e G" width="100%" />
              </div>
            </motion.div>
          </div>
          <button className="btn" onClick={() => setBack((b) => !b)}>
            <RotateCw size={18} /> Virar carta ({back ? "ver A a C" : "ver D a G"})
          </button>
        </div>
        <div className="text-wood-dark">
          <h3 className="font-serif text-2xl">Carta na mão × carta de objetivo</h3>
          <p className="mt-1">
            As cartas da sua <b>mão</b> só valem pontos quando o <b>objetivo</b> correspondente está revelado na mesa. Ter um F na mão não dá
            6 pontos sozinho: é preciso que um objetivo F esteja ativo. Cada objetivo revelado conta separadamente, inclusive os repetidos.
          </p>
          <h3 className="mt-4 font-serif text-2xl">Todas as combinações</h3>
          <table className="mt-1 w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-black uppercase opacity-70">
                <th className="py-1">Objetivo</th>
                <th>Condição na mão</th>
                <th className="text-right">Pontos</th>
              </tr>
            </thead>
            <tbody>
              {LETTERS.map((l) =>
                SCORE_RULES[l].map((r, i) => (
                  <tr key={l + r.pattern} className={`border-t border-wood-light/25 ${active.includes(l) ? "bg-gold/25" : ""}`}>
                    <td className="py-1 font-extrabold">
                      {i === 0 && (
                        <>
                          {l} <span className="font-normal italic opacity-75">{CARD_NAMES[l]}</span>
                          {active.includes(l) && <span className="ml-1 rounded bg-wood-dark px-1 text-[10px] text-gold">ATIVO</span>}
                        </>
                      )}
                    </td>
                    <td>
                      <Pattern pattern={r.pattern} size={17} />
                    </td>
                    <td className="text-right font-black">{r.points}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
          <p className="mt-2 text-sm italic">A carta G não tem valor individual. Os 7 pontos são do par AA quando o objetivo G está ativo.</p>
          <h3 className="mt-4 font-serif text-2xl">Quantidade de cada carta</h3>
          <div className="mt-1 flex flex-wrap gap-2 text-sm">
            {LETTERS.map((l) => (
              <span key={l} className="rounded-lg bg-cream px-2 py-1 font-bold shadow-sm">
                {l} × {CARD_DISTRIBUTION[l]} <span className="opacity-60">(vale {CARD_VALUES[l]})</span>
              </span>
            ))}
          </div>
          <h3 className="mt-4 font-serif text-2xl">Exemplos</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            <li>Mão A B C D E F G com objetivo A: 1 (um A) + 50 (ABCDEFG) = 51.</li>
            <li>Mão A A B B C C D com objetivos A, B, B, D: 2 + 19 + 19 + 4 = 44.</li>
            <li>Mão A A A A A A B com objetivo G: três pares AA = 21.</li>
            <li>Uma carta pode valer em condições diferentes, mas não duas vezes na mesma condição.</li>
          </ul>
        </div>
      </div>
    </Modal>
  );
}
