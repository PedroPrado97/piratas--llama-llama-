import { usePlayer, type Settings } from "../../stores/playerStore";
import { useUI } from "../../stores/uiStore";
import { Modal } from "../ui/Modal";

function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 border-b border-wood-light/25 py-3">
      <span>
        <span className="block font-extrabold">{label}</span>
        {hint && <span className="block text-sm opacity-75">{hint}</span>}
      </span>
      <button
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className="relative h-8 w-14 flex-none rounded-full border-2 border-wood-dark transition"
        style={{ background: on ? "#17594F" : "#a58c6f" }}
      >
        <span className="absolute top-0.5 h-6 w-6 rounded-full bg-cream shadow transition-all" style={{ left: on ? 26 : 2 }} />
      </button>
    </label>
  );
}

export function SettingsModal() {
  const open = useUI((s) => s.showSettings);
  const set = useUI((s) => s.set);
  const notify = useUI((s) => s.notify);
  const { settings, updateSettings } = usePlayer();
  const diffs: { id: Settings["botDifficulty"]; label: string }[] = [
    { id: "facil", label: "Fácil" },
    { id: "medio", label: "Médio" },
    { id: "dificil", label: "Difícil" },
  ];
  return (
    <Modal open={open} onClose={() => set({ showSettings: false })} title="Configurações">
      <div className="text-wood-dark">
        <Toggle label="Efeitos sonoros" on={settings.sfx} onChange={(v) => updateSettings({ sfx: v })} />
        <Toggle label="Música ambiente" hint="Melodia marítima instrumental, bem baixinha." on={settings.music} onChange={(v) => updateSettings({ music: v })} />
        <Toggle
          label="Reduzir animações"
          hint="Menos movimento e etapas mais rápidas."
          on={settings.reducedMotion}
          onChange={(v) => updateSettings({ reducedMotion: v })}
        />
        <div className="py-3">
          <div className="font-extrabold">Dificuldade padrão dos bots</div>
          <div className="mt-2 flex gap-2">
            {diffs.map((d) => (
              <button
                key={d.id}
                className={`btn flex-1 ${settings.botDifficulty === d.id ? "btn-gold" : ""}`}
                onClick={() => updateSettings({ botDifficulty: d.id })}
                aria-pressed={settings.botDifficulty === d.id}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
        <button
          className="btn btn-red mt-2 w-full"
          onClick={() => {
            try {
              ["piratas.profile", "piratas.settings", "piratas.match"].forEach((k) => localStorage.removeItem(k));
            } catch {
              /* ignora */
            }
            notify("Dados apagados. Recarregando…");
            setTimeout(() => location.reload(), 900);
          }}
        >
          Apagar meus dados deste aparelho
        </button>
      </div>
    </Modal>
  );
}
