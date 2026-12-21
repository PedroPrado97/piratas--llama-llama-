import { Bot } from "lucide-react";
import { useState } from "react";
import type { BotDifficulty } from "../../game/types";
import { useGame } from "../../stores/gameStore";
import { usePlayer } from "../../stores/playerStore";
import { useUI } from "../../stores/uiStore";
import { Avatar } from "../players/avatars";
import { Modal } from "../ui/Modal";

const OPTS: { id: BotDifficulty; label: string; hint: string }[] = [
  { id: "facil", label: "Fácil", hint: "Joga quase no improviso." },
  { id: "medio", label: "Médio", hint: "Guarda o que pontua e mira combinações." },
  { id: "dificil", label: "Difícil", hint: "Simula cenários e evita ajudar o vizinho." },
];

export function LocalSetupModal() {
  const open = useUI((s) => s.showLocalSetup);
  const set = useUI((s) => s.set);
  const go = useUI((s) => s.go);
  const profile = usePlayer((s) => s.profile);
  const def = usePlayer((s) => s.settings.botDifficulty);
  const updateSettings = usePlayer((s) => s.updateSettings);
  const start = useGame((s) => s.startLocalMatch);
  const [diffs, setDiffs] = useState<BotDifficulty[]>([def, def, def]);

  if (!profile) return null;
  return (
    <Modal
      open={open}
      onClose={() => set({ showLocalSetup: false })}
      title="Partida contra o computador"
      footer={
        <button
          className="btn btn-gold"
          onClick={() => {
            updateSettings({ botDifficulty: diffs[0] });
            start(profile, diffs);
            set({ mode: "local" });
            set({ showLocalSetup: false });
            go("game");
          }}
        >
          Iniciar partida
        </button>
      }
    >
      <div className="text-wood-dark">
        <p>Você joga contra três piratas virtuais. Todos seguem exatamente as mesmas regras e não espiam suas cartas.</p>
        <div className="mt-3 flex items-center gap-3 rounded-xl bg-cream/70 p-2">
          <Avatar id={profile.avatar} color={profile.color} size={44} />
          <div className="font-extrabold">{profile.name} (você)</div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="mt-2 rounded-xl bg-cream/50 p-2">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Bot size={18} /> Pirata virtual {i + 1}
            </div>
            <div className="mt-1 grid grid-cols-3 gap-1">
              {OPTS.map((o) => (
                <button
                  key={o.id}
                  title={o.hint}
                  aria-pressed={diffs[i] === o.id}
                  className={`btn !min-h-[40px] !px-2 !py-1 text-sm ${diffs[i] === o.id ? "btn-gold" : ""}`}
                  onClick={() => setDiffs((d) => d.map((x, j) => (j === i ? o.id : x)))}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="mt-3 flex gap-2 text-sm">
          <span className="font-bold">Todos:</span>
          {OPTS.map((o) => (
            <button key={o.id} className="underline" onClick={() => setDiffs([o.id, o.id, o.id])}>
              {o.label.toLowerCase()}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
