import { Bot, Check, Copy, Crown, Globe, Link2, Lock, LogOut, MessageCircle, Play, UserX, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar } from "../components/players/avatars";
import type { BotDifficulty } from "../game/types";
import type { SeatPublic } from "../online/protocol";
import { useOnline } from "../stores/onlineStore";
import { useUI } from "../stores/uiStore";

const DIFFS: { id: BotDifficulty; label: string }[] = [
  { id: "facil", label: "Fácil" },
  { id: "medio", label: "Médio" },
  { id: "dificil", label: "Difícil" },
];
const DIFF_LABEL: Record<BotDifficulty, string> = { facil: "fácil", medio: "médio", dificil: "difícil" };

export function inviteLink(code: string) {
  return `${location.origin}${location.pathname}?sala=${code}`;
}

export function Lobby() {
  const ui = useUI();
  const online = useOnline();
  const room = online.room;

  useEffect(() => {
    if (online.error) {
      ui.notify(online.error);
      online.clearError();
    }
  }, [online.error]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!room) {
    return (
      <div className="wood-table felt-vignette safe app-h grid place-items-center text-cream">
        <p className="font-bold">Conectando à sala…</p>
      </div>
    );
  }

  const me = room.mySeat;
  const isHost = !!room.seats[me]?.isHost;
  const link = inviteLink(room.code);
  const notReady = room.seats.filter((s, i) => s && !s.isBot && !s.ready && i !== me);
  const empty = room.seats.filter((s) => !s).length;
  const startHint = empty ? `Faltam ${empty} lugar${empty > 1 ? "es" : ""}: chame amigos ou adicione bots.` : notReady.length ? `Esperando ficar pronto: ${notReady.map((s) => s!.name).join(", ")}.` : "";

  const copy = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      ui.notify(msg);
    } catch {
      ui.notify("Não deu para copiar neste navegador.");
    }
  };

  const leave = () => {
    online.leave();
    ui.set({ mode: "local" });
    ui.go("home");
  };

  return (
    <div className="wood-table felt-vignette safe app-h overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <button className="btn" onClick={leave}>
            <LogOut size={18} /> Sair da sala
          </button>
          {online.offline && <span className="rounded-full bg-[#541525] px-3 py-1 text-xs font-bold text-cream">Reconectando…</span>}
        </div>

        <div className="mt-3 text-center">
          <div className="font-serif text-parchment/80 italic">{room.isPrivate ? "Sala privada" : "Sala pública"}</div>
          <h1 className="font-pirate text-5xl leading-none gold-text">{room.name}</h1>
        </div>

        {/* código e convite */}
        <div className="parchment mx-auto mt-3 max-w-md rounded-2xl p-3 text-center shadow-2xl">
          <div className="text-xs font-extrabold tracking-wide">CÓDIGO DA SALA</div>
          <div className="font-mono text-4xl font-black tracking-[.25em]" data-testid="room-code">
            {room.code}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button className="btn btn-ghost !min-h-[40px] !px-1 text-xs !text-cream" onClick={() => copy(room.code, "Código copiado!")}>
              <Copy size={14} /> Código
            </button>
            <button className="btn btn-ghost !min-h-[40px] !px-1 text-xs !text-cream" onClick={() => copy(link, "Link de convite copiado!")}>
              <Link2 size={14} /> Link
            </button>
            <a
              className="btn !min-h-[40px] !px-1 text-xs"
              style={{ background: "linear-gradient(180deg,#2bb35a,#1a7a3b)" }}
              href={`https://wa.me/?text=${encodeURIComponent(`Bora jogar PIRATAS comigo? Entre na minha mesa: ${link}`)}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={14} /> WhatsApp
            </a>
          </div>
        </div>

        {/* lugares */}
        <div className="mx-auto mt-4 grid max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
          {room.seats.map((s, i) => (
            <SeatCard key={i} seat={s} index={i} mine={i === me} isHost={isHost} />
          ))}
        </div>

        {/* ações */}
        <div className="mx-auto mt-4 flex max-w-md flex-col gap-2">
          {isHost ? (
            <>
              <button className="btn btn-gold w-full text-lg" disabled={online.busy || !!startHint} onClick={() => void online.start()}>
                <Play size={20} /> Começar partida
              </button>
              {startHint && <p className="text-center text-sm font-bold text-parchment">{startHint}</p>}
              <HostSettings />
            </>
          ) : (
            <>
              <button
                className={`btn w-full text-lg ${room.seats[me]?.ready ? "" : "btn-gold"}`}
                disabled={online.busy}
                onClick={() => void online.setReady(!room.seats[me]?.ready)}
              >
                {room.seats[me]?.ready ? (
                  <>
                    <X size={20} /> Não estou pronto
                  </>
                ) : (
                  <>
                    <Check size={20} /> Estou pronto!
                  </>
                )}
              </button>
              <p className="text-center text-sm font-bold text-parchment">O anfitrião começa a partida quando todos estiverem prontos.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SeatCard({ seat, index, mine, isHost }: { seat: SeatPublic | null; index: number; mine: boolean; isHost: boolean }) {
  const online = useOnline();
  const [picking, setPicking] = useState(false);
  if (!seat) {
    return (
      <div className="flex min-h-[84px] flex-col justify-center gap-2 rounded-2xl border-2 border-dashed border-gold/40 bg-ink/40 p-2 text-cream">
        <div className="text-center text-sm font-bold text-parchment/80">Lugar {index + 1} · vazio</div>
        <div className="flex flex-wrap justify-center gap-1.5">
          {isHost &&
            (picking ? (
              DIFFS.map((d) => (
                <button
                  key={d.id}
                  className="btn !min-h-[36px] !px-2 text-xs"
                  disabled={online.busy}
                  onClick={async () => {
                    await online.addBot(index, d.id);
                    setPicking(false);
                  }}
                >
                  <Bot size={14} /> {d.label}
                </button>
              ))
            ) : (
              <button className="btn !min-h-[36px] !px-2 text-xs" onClick={() => setPicking(true)}>
                <Bot size={14} /> Adicionar bot
              </button>
            ))}
          <button className="btn btn-ghost !min-h-[36px] !px-2 text-xs" disabled={online.busy} onClick={() => void online.setSeat(index)}>
            Sentar aqui
          </button>
        </div>
      </div>
    );
  }
  return (
    <div
      className={`relative flex min-h-[84px] items-center gap-3 rounded-2xl p-2 text-cream ${mine ? "ring-2 ring-gold" : ""}`}
      style={{ background: "rgba(33,23,19,.8)", border: "2px solid rgba(233,180,76,.35)" }}
    >
      <div className="relative">
        <Avatar id={seat.avatar} color={seat.color} size={56} />
        {seat.isHost && <Crown size={18} className="absolute -top-2 -left-1 rotate-[-20deg] text-gold" aria-label="Anfitrião" />}
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-center gap-1 truncate font-extrabold">
          <span className="truncate">{seat.name}</span>
          {mine && <span className="text-xs text-gold">(você)</span>}
        </div>
        <div className="mt-0.5 text-xs text-parchment/85">
          {seat.isBot ? (
            <span className="inline-flex items-center gap-1">
              <Bot size={12} /> Pirata virtual {DIFF_LABEL[seat.botDifficulty ?? "medio"]}
            </span>
          ) : !seat.connected ? (
            <span className="text-[#ffb0a0]">Sem conexão…</span>
          ) : seat.isHost ? (
            "Anfitrião"
          ) : seat.ready ? (
            <span className="text-[#9fe0b0]">Pronto!</span>
          ) : (
            "Ainda se preparando"
          )}
        </div>
      </div>
      {isHost && !mine && (
        <button
          className="icon-btn"
          disabled={online.busy}
          onClick={() => void (seat.isBot ? online.removeBot(index) : online.kick(index))}
          aria-label={seat.isBot ? "Remover bot" : `Remover ${seat.name} da sala`}
          title={seat.isBot ? "Remover bot" : "Remover da sala"}
        >
          {seat.isBot ? <X size={16} /> : <UserX size={16} />}
        </button>
      )}
      {!seat.isBot && !seat.isHost && seat.ready && (
        <span className="absolute -right-1 -bottom-1 grid h-6 w-6 place-items-center rounded-full bg-[#17594F] text-cream">
          <Check size={14} strokeWidth={3} />
        </span>
      )}
    </div>
  );
}

function HostSettings() {
  const online = useOnline();
  const room = online.room!;
  const st = room.settings;
  return (
    <details className="rounded-2xl bg-ink/60 p-3 text-cream">
      <summary className="cursor-pointer font-extrabold">Ajustes da sala</summary>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button className={`btn !min-h-[40px] text-sm ${room.isPrivate ? "btn-gold" : "btn-ghost"}`} onClick={() => void online.updateRoom(st, undefined, true)}>
          <Lock size={14} /> Privada
        </button>
        <button className={`btn !min-h-[40px] text-sm ${!room.isPrivate ? "btn-gold" : "btn-ghost"}`} onClick={() => void online.updateRoom(st, undefined, false)}>
          <Globe size={14} /> Pública
        </button>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm font-bold">
        <input type="checkbox" className="h-5 w-5" checked={st.timeLimit} onChange={(e) => void online.updateRoom({ ...st, timeLimit: e.target.checked })} />
        Tempo limite por escolha
      </label>
      {st.timeLimit && (
        <div className="mt-1 ml-7 flex gap-1">
          {[30, 60, 90].map((n) => (
            <button key={n} className={`btn !min-h-[34px] !px-3 text-xs ${st.timeLimitSec === n ? "btn-gold" : "btn-ghost"}`} onClick={() => void online.updateRoom({ ...st, timeLimitSec: n })}>
              {n}s
            </button>
          ))}
        </div>
      )}
      <label className="mt-2 flex items-center gap-2 text-sm font-bold">
        <input type="checkbox" className="h-5 w-5" checked={st.botTakeover} onChange={(e) => void online.updateRoom({ ...st, botTakeover: e.target.checked })} />
        Bot assume quem cair da internet
      </label>
    </details>
  );
}
