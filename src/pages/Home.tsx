import { motion } from "framer-motion";
import { BookOpen, Globe, Layers, LogIn, Music, Music2, Play, PlusCircle, Settings, Swords, Volume2, VolumeX } from "lucide-react";
import { useMemo } from "react";
import { Avatar } from "../components/players/avatars";
import { CardFace } from "../components/cards/Card";
import { useGame } from "../stores/gameStore";
import { useOnline } from "../stores/onlineStore";
import { usePlayer } from "../stores/playerStore";
import { useUI } from "../stores/uiStore";

function Candle({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`pointer-events-none absolute ${className}`} style={style} aria-hidden>
      <div
        className="absolute -inset-24 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(255,190,90,.35), transparent 60%)", animation: "flicker 2.6s ease-in-out infinite" }}
      />
      <div className="relative mx-auto h-5 w-3 rounded-full" style={{ background: "radial-gradient(circle at 50% 70%, #fff6c8, #ffb347 55%, transparent 70%)", animation: "flicker 1.3s ease-in-out infinite" }} />
      <div className="mx-auto h-16 w-7 rounded-t-md" style={{ background: "linear-gradient(90deg,#e9d6b0,#fff2d6 40%,#cdb38a)" }} />
      <div className="mx-auto h-2 w-14 rounded-full bg-[#2a1d18]" />
    </div>
  );
}

export function Home() {
  const ui = useUI();
  const profile = usePlayer((s) => s.profile);
  const settings = usePlayer((s) => s.settings);
  const updateSettings = usePlayer((s) => s.updateSettings);
  const match = useGame((s) => s.match);
  const reduced = settings.reducedMotion;
  const dust = useMemo(() => Array.from({ length: 18 }, () => ({ x: Math.random() * 100, d: Math.random() * 10, t: 9 + Math.random() * 8 })), []);
  const inProgress = match && match.phase !== "GAME_OVER";
  const onlineRoom = useOnline((s) => s.room);
  const goOnline = (tab: "list" | "create" | "join") => {
    if (!profile) return ui.set({ showProfile: true });
    ui.set({ onlineTab: tab });
    ui.go("online");
  };

  return (
    <div className={`wood-table felt-vignette safe app-h relative overflow-hidden ${reduced ? "reduced" : ""}`}>
      {/* ambientação */}
      <Candle className="bottom-10 left-[6%] hidden sm:block" />
      <Candle className="right-[7%] bottom-16 hidden sm:block" style={{ transform: "scale(.8)" }} />
      {dust.map((p, i) => (
        <span
          key={i}
          aria-hidden
          className="pointer-events-none absolute bottom-0 h-1 w-1 rounded-full bg-[#ffe3a8]"
          style={{ left: `${p.x}%`, animation: `drift ${p.t}s linear ${p.d}s infinite`, opacity: 0 }}
        />
      ))}
      <div className="pointer-events-none absolute top-[18%] left-[-30px] hidden rotate-[-14deg] opacity-90 md:block" aria-hidden>
        <CardFace letter="F" width={130} />
      </div>
      <div className="pointer-events-none absolute right-[-20px] bottom-[10%] hidden rotate-[12deg] opacity-90 md:block" aria-hidden>
        <CardFace letter="C" width={140} />
      </div>

      {/* canto superior direito */}
      <div className="absolute top-3 right-3 z-20 flex gap-2" style={{ marginTop: "env(safe-area-inset-top)" }}>
        <button className="icon-btn" onClick={() => updateSettings({ sfx: !settings.sfx })} aria-label={settings.sfx ? "Desligar efeitos" : "Ligar efeitos"}>
          {settings.sfx ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button className="icon-btn" onClick={() => updateSettings({ music: !settings.music })} aria-label={settings.music ? "Desligar música" : "Ligar música"}>
          {settings.music ? <Music size={18} /> : <Music2 size={18} className="opacity-50" />}
        </button>
        <button className="icon-btn" onClick={() => ui.set({ showSettings: true })} aria-label="Configurações">
          <Settings size={18} />
        </button>
        <button className="grid h-11 w-11 place-items-center rounded-full" onClick={() => ui.set({ showProfile: true })} aria-label="Perfil do jogador">
          {profile ? <Avatar id={profile.avatar} color={profile.color} size={44} /> : null}
        </button>
      </div>

      <div className="relative z-10 mx-auto flex h-full max-w-md flex-col items-center justify-center overflow-y-auto px-5 py-16">
        <motion.div initial={reduced ? false : { y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-center">
          <div className="font-serif text-lg tracking-wide text-parchment/80 italic">Uma disputa de tesouros na taverna</div>
          <h1 className="font-pirate leading-[.9] gold-text" style={{ fontSize: "clamp(72px, 18vw, 132px)" }}>
            PIRATAS
          </h1>
          {profile && <div className="mt-1 text-parchment/80">Ahoy, <b className="text-cream">{profile.name}</b>!</div>}
        </motion.div>

        <div className="mt-6 flex w-full flex-col gap-2.5">
          {inProgress && (
            <button className="btn btn-gold w-full text-lg" onClick={() => { ui.set({ mode: "local" }); ui.go("game"); }}>
              <Play size={20} /> Continuar partida (rodada {Math.max(1, match.round)})
            </button>
          )}
          <button className={`btn w-full text-lg ${inProgress ? "" : "btn-gold"}`} onClick={() => ui.set({ showLocalSetup: true })}>
            <Swords size={20} /> Jogar contra o computador
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button className="btn" onClick={() => ui.go("rules")}>
              <BookOpen size={18} /> Como jogar
            </button>
            <button className="btn" onClick={() => ui.go("cards")}>
              <Layers size={18} /> Conhecer as cartas
            </button>
          </div>
          <button className="btn" onClick={() => ui.set({ showSettings: true })}>
            <Settings size={18} /> Configurações
          </button>

          <div className="mt-3 rounded-2xl border border-gold/25 bg-ink/50 p-3">
            <div className="mb-2 text-center text-xs font-extrabold tracking-wide text-gold/90">Multiplayer online · jogue com amigos</div>
            {onlineRoom && (
              <button
                className="btn btn-gold mb-2 w-full"
                onClick={() => {
                  ui.set({ mode: "online" });
                  ui.go(onlineRoom.status === "lobby" ? "lobby" : "game");
                }}
              >
                <Play size={18} /> Voltar para a sala {onlineRoom.code}
              </button>
            )}
            <div className="grid grid-cols-3 gap-2">
              {[
                { icon: <Globe size={16} />, label: "Jogar online", tab: "list" as const },
                { icon: <PlusCircle size={16} />, label: "Criar sala", tab: "create" as const },
                { icon: <LogIn size={16} />, label: "Entrar em sala", tab: "join" as const },
              ].map((b) => (
                <button key={b.label} className="btn btn-ghost !min-h-[44px] !px-1 text-xs" onClick={() => goOnline(b.tab)}>
                  {b.icon}
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
