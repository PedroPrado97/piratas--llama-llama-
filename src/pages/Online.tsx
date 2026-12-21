import { ArrowLeft, Globe, Lock, LogIn, PlusCircle, RefreshCw, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { DEFAULT_ROOM_SETTINGS, type RoomSettings } from "../online/protocol";
import { useOnline } from "../stores/onlineStore";
import { usePlayer } from "../stores/playerStore";
import { useUI, type OnlineTab } from "../stores/uiStore";

const TABS: { id: OnlineTab; label: string; icon: React.ReactNode }[] = [
  { id: "list", label: "Salas abertas", icon: <Globe size={16} /> },
  { id: "create", label: "Criar sala", icon: <PlusCircle size={16} /> },
  { id: "join", label: "Entrar com código", icon: <LogIn size={16} /> },
];

const field = "mt-1 w-full rounded-xl border-2 border-wood bg-cream px-3 py-2.5 text-base font-bold outline-none focus:border-gold";

export function Online() {
  const ui = useUI();
  const profile = usePlayer((s) => s.profile);
  const online = useOnline();
  const tab = ui.onlineTab;

  useEffect(() => {
    if (online.error) {
      ui.notify(online.error);
      online.clearError();
    }
  }, [online.error]); // eslint-disable-line react-hooks/exhaustive-deps

  const enterLobby = (ok: boolean) => {
    if (ok) {
      ui.set({ mode: "online", pendingCode: "" });
      ui.go("lobby");
    }
  };

  if (!profile) return null;
  return (
    <div className="wood-table felt-vignette safe app-h overflow-y-auto">
      <div className="mx-auto max-w-xl px-4 py-5">
        <button className="btn" onClick={() => ui.go("home")}>
          <ArrowLeft size={18} /> Voltar
        </button>
        <h1 className="mt-4 font-pirate text-6xl leading-none gold-text">Jogar online</h1>
        <p className="mt-1 font-serif text-lg text-parchment">Monte uma mesa com amigos. Os lugares vazios podem ser ocupados por piratas virtuais.</p>

        <div className="mt-4 grid grid-cols-3 gap-2" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`btn !min-h-[44px] !px-1 text-xs sm:text-sm ${tab === t.id ? "btn-gold" : "btn-ghost"}`}
              onClick={() => ui.set({ onlineTab: t.id })}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        <div className="parchment mt-3 rounded-2xl p-4 shadow-2xl">
          {tab === "list" && <RoomList onJoin={async (code) => enterLobby(await online.joinRoom(code, profile))} />}
          {tab === "create" && <CreateRoom onCreate={async (name, priv, st) => enterLobby(await online.createRoom(profile, name, priv, st))} defaultName={`Mesa de ${profile.name}`} />}
          {tab === "join" && <JoinRoom initial={ui.pendingCode} onJoin={async (code) => enterLobby(await online.joinRoom(code, profile))} />}
        </div>
      </div>
    </div>
  );
}

function RoomList({ onJoin }: { onJoin: (code: string) => void }) {
  const rooms = useOnline((s) => s.rooms);
  const list = useOnline((s) => s.listRooms);
  const busy = useOnline((s) => s.busy);
  const [loading, setLoading] = useState(false);
  const reload = async () => {
    setLoading(true);
    await list();
    setLoading(false);
  };
  useEffect(() => {
    void reload();
    const id = setInterval(() => void list(), 6000);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black">Salas públicas esperando piratas</h2>
        <button className="icon-btn" onClick={reload} aria-label="Atualizar lista" disabled={loading}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </div>
      {rooms === null ? (
        <p className="mt-3 text-sm font-bold">Procurando salas…</p>
      ) : rooms.length === 0 ? (
        <p className="mt-3 text-sm">
          Nenhuma sala pública aberta agora. Que tal <b>criar a sua</b> e chamar os amigos?
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {rooms.map((r) => (
            <li key={r.code} className="flex items-center gap-2 rounded-xl bg-cream/70 p-2">
              <div className="min-w-0 flex-1">
                <div className="truncate font-extrabold">{r.name}</div>
                <div className="text-xs">
                  Anfitrião: {r.host} · <Users size={12} className="inline" /> {r.players}/4
                </div>
              </div>
              <button className="btn btn-gold !min-h-[40px]" disabled={busy} onClick={() => onJoin(r.code)}>
                Entrar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CreateRoom({ onCreate, defaultName }: { onCreate: (name: string, isPrivate: boolean, s: RoomSettings) => void; defaultName: string }) {
  const busy = useOnline((s) => s.busy);
  const [name, setName] = useState(defaultName);
  const [isPrivate, setPrivate] = useState(true);
  const [st, setSt] = useState<RoomSettings>(DEFAULT_ROOM_SETTINGS);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onCreate(name, isPrivate, st);
      }}
    >
      <label className="block">
        <span className="text-sm font-extrabold">Nome da sala</span>
        <input className={field} value={name} maxLength={32} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className={`btn !min-h-[44px] text-sm ${isPrivate ? "btn-gold" : "btn-ghost"}`} onClick={() => setPrivate(true)} aria-pressed={isPrivate}>
          <Lock size={16} /> Privada
        </button>
        <button type="button" className={`btn !min-h-[44px] text-sm ${!isPrivate ? "btn-gold" : "btn-ghost"}`} onClick={() => setPrivate(false)} aria-pressed={!isPrivate}>
          <Globe size={16} /> Pública
        </button>
      </div>
      <p className="mt-1 text-xs">{isPrivate ? "Só entra quem tiver o código ou o link." : "Aparece na lista de salas abertas para qualquer pessoa."}</p>

      <label className="mt-3 flex items-center gap-2 text-sm font-bold">
        <input type="checkbox" className="h-5 w-5 accent-[#8a1820]" checked={st.timeLimit} onChange={(e) => setSt({ ...st, timeLimit: e.target.checked })} />
        Tempo limite para cada escolha
      </label>
      {st.timeLimit && (
        <div className="mt-1 ml-7 flex gap-1">
          {[30, 60, 90].map((n) => (
            <button key={n} type="button" className={`btn !min-h-[36px] !px-3 text-xs ${st.timeLimitSec === n ? "btn-gold" : "btn-ghost"}`} onClick={() => setSt({ ...st, timeLimitSec: n })}>
              {n}s
            </button>
          ))}
        </div>
      )}
      {st.timeLimit && <p className="mt-1 ml-7 text-xs">Se o tempo acabar, um pirata virtual escolhe por você.</p>}
      <label className="mt-3 flex items-center gap-2 text-sm font-bold">
        <input type="checkbox" className="h-5 w-5 accent-[#8a1820]" checked={st.botTakeover} onChange={(e) => setSt({ ...st, botTakeover: e.target.checked })} />
        Bot assume quem cair da internet (após 60s)
      </label>

      <button type="submit" className="btn btn-gold mt-4 w-full text-lg" disabled={busy || name.trim().length < 2}>
        <PlusCircle size={20} /> {busy ? "Criando…" : "Criar sala"}
      </button>
    </form>
  );
}

function JoinRoom({ initial, onJoin }: { initial: string; onJoin: (code: string) => void }) {
  const busy = useOnline((s) => s.busy);
  const [code, setCode] = useState(initial);
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (clean.length === 6) onJoin(clean);
      }}
    >
      <label className="block">
        <span className="text-sm font-extrabold">Código da sala (6 letras)</span>
        <input
          id="codigo-sala"
          className={`${field} text-center font-mono text-3xl tracking-[.3em] uppercase`}
          value={clean}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ABC123"
          autoComplete="off"
          autoCapitalize="characters"
          inputMode="text"
          autoFocus
        />
      </label>
      <button type="submit" className="btn btn-gold mt-4 w-full text-lg" disabled={busy || clean.length !== 6}>
        <LogIn size={20} /> {busy ? "Entrando…" : "Entrar na sala"}
      </button>
    </form>
  );
}
