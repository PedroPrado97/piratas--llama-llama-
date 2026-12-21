import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownAZ, BookOpen, Eraser, LogOut, Trophy, Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DealOverlay, PassOverlay, ShuffleOverlay } from "../components/animations/TableOverlays";
import { CardFace } from "../components/cards/Card";
import { Hand } from "../components/cards/Hand";
import { HelpModal } from "../components/modals/HelpModal";
import { OpponentSeat } from "../components/players/OpponentSeat";
import { Avatar } from "../components/players/avatars";
import { RoundResults } from "../components/scoreboard/RoundResults";
import { Scoreboard } from "../components/scoreboard/Scoreboard";
import { GoalsRow } from "../components/table/GoalsRow";
import { Modal } from "../components/ui/Modal";
import { CARD_NAMES } from "../game/deck";
import type { Letter } from "../game/types";
import { useViewport } from "../hooks/useViewport";
import { play } from "../services/audio";
import { useController } from "../stores/controller";
import { usePlayer } from "../stores/playerStore";
import { useUI } from "../stores/uiStore";
import { Victory } from "./Victory";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ORDINAL = ["1º", "2º", "3º", "4º"];

export function Game() {
  const ctl = useController();
  const { view, submitGoal, submitPass, continueAfterResults, error, clearError, setSpeed, room, matchOver } = ctl;
  const now = useNow(room?.deadline ? 500 : 0) + ctl.serverOffset;
  const settings = usePlayer((s) => s.settings);
  const updateSettings = usePlayer((s) => s.updateSettings);
  const ui = useUI();
  const vp = useViewport();
  const reduced = settings.reducedMotion;

  const [selected, setSelected] = useState<string[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [fresh, setFresh] = useState<string[]>([]);
  const [shake, setShake] = useState(0);
  const [confirmExit, setConfirmExit] = useState(false);

  useEffect(() => setSpeed(reduced ? 0.45 : 1), [reduced, setSpeed]);

  useEffect(() => {
    if (error) {
      ui.notify(error);
      clearError();
    }
  }, [error, clearError, ui]);

  const handKey = view?.myHand.map((c) => c.id).join(",") ?? "";
  useEffect(() => {
    if (!view) return;
    const ids = view.myHand.map((c) => c.id);
    setOrder((prev) => {
      const kept = prev.filter((id) => ids.includes(id));
      return [...kept, ...ids.filter((id) => !kept.includes(id))];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handKey]);

  const phaseKey = `${view?.round}-${view?.phase}-${view?.passIndex}`;
  useEffect(() => {
    setSelected([]);
    if (view?.phase === "PASSING_CARDS" && view.myLastReceived.length) setFresh(view.myLastReceived);
    if (view?.phase === "WAITING_PLAYERS" || view?.phase === "SHUFFLING" || view?.phase === "SCORING") setFresh([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseKey]);

  const seats = useMemo(() => {
    if (!view) return null;
    const meIdx = view.players.findIndex((p) => p.id === view.me);
    const at = (k: number) => view.players[(meIdx + k) % 4];
    return { left: at(1), top: at(2), right: at(3) };
  }, [view]);

  if (!view || !seats) return null;
  if (view.phase === "GAME_OVER") return <Victory view={view} />;

  // ───── tamanhos responsivos ─────
  const portrait = vp.portrait;
  const handW = portrait ? clamp(vp.w / 5, 58, 118) : clamp(Math.min(vp.w / 10.5, vp.h * 0.14), 52, 140);
  const goalW = portrait ? clamp(Math.min((vp.w - 48) / 4.5, vp.h * 0.13), 48, 112) : clamp(Math.min(vp.w * 0.085, vp.h * 0.15), 46, 128);
  const backW = clamp(Math.min(vp.w, vp.h) * 0.032, 16, 34);
  const scrollable = portrait && 7 * handW * 0.82 > vp.w - 16;

  // ───── seleção ─────
  const phase = view.phase;
  const goalConfirmed = view.confirmed[view.me] && phase === "SELECTING_GOALS";
  const choosingGoal = phase === "SELECTING_GOALS" && !goalConfirmed;
  const choosingPass = phase === "SELECTING_PASS";
  const required = choosingGoal ? 1 : choosingPass ? view.requiredPass : 0;
  const locked =
    phase === "SELECTING_GOALS" && goalConfirmed && view.myGoal ? [view.myGoal.id] : phase === "WAITING_PLAYERS" ? view.myPassChoice ?? [] : [];

  const toggle = (id: string) => {
    if (!required) return;
    if (selected.includes(id)) {
      setSelected(selected.filter((x) => x !== id));
      play("select");
      return;
    }
    if (required === 1) {
      setSelected([id]);
      play("select");
      return;
    }
    if (selected.length >= required) {
      setShake((s) => s + 1);
      ui.notify(`Você só pode passar ${required} cartas nesta etapa.`);
      return;
    }
    setSelected([...selected, id]);
    play("select");
  };

  const confirm = () => {
    if (selected.length !== required) return;
    if (choosingGoal) submitGoal(selected[0]);
    else if (choosingPass) submitPass(selected);
    setSelected([]);
  };

  const pending = view.players.filter((p) => !view.confirmed[p.id]).map((p) => (p.id === view.me ? "você" : p.name));
  const revealedGoal = view.goals.find((g) => g.position === view.passIndex)?.letter as Letter | undefined;

  let message: string;
  switch (phase) {
    case "LOBBY":
    case "SHUFFLING":
      message = `Rodada ${Math.max(1, view.round)} de 4 · Embaralhando as 32 cartas…`;
      break;
    case "DEALING":
      message = "Distribuindo oito cartas para cada pirata…";
      break;
    case "SELECTING_GOALS":
      message = goalConfirmed
        ? `Objetivo escolhido. Aguardando: ${pending.join(", ")}…`
        : "Escolha uma carta para definir seu objetivo secreto.";
      break;
    case "PLACING_GOALS":
      message = view.round === 1 ? "Todos confirmaram. Embaralhando os objetivos em segredo…" : "Todos confirmaram. Objetivos posicionados pela classificação…";
      break;
    case "REVEALING_GOAL":
      message = `Revelando o ${ORDINAL[view.passIndex]} objetivo${revealedGoal ? `: ${revealedGoal} — ${CARD_NAMES[revealedGoal]}` : ""}!`;
      break;
    case "SELECTING_PASS":
      message =
        selected.length === 0
          ? `Selecione ${view.requiredPass} carta${view.requiredPass > 1 ? "s" : ""} para passar à esquerda (${seats.left.name}).`
          : `${selected.length} de ${view.requiredPass} carta${view.requiredPass > 1 ? "s" : ""} selecionada${view.requiredPass > 1 ? "s" : ""}.`;
      break;
    case "WAITING_PLAYERS":
      message = `Aguardando os outros jogadores… (${pending.join(", ")})`;
      break;
    case "PASSING_CARDS":
      message = `Todos confirmaram. ${view.passIndex < 3 ? "Passando as cartas e revelando o próximo objetivo…" : "Últimas cartas passando…"}`;
      break;
    case "SCORING":
      message = "Contando os tesouros…";
      break;
    default:
      message = "";
  }

  const statusOf = (pid: string): "thinking" | "confirmed" | "idle" =>
    phase === "SELECTING_GOALS" || phase === "SELECTING_PASS" || phase === "WAITING_PLAYERS"
      ? view.confirmed[pid]
        ? "confirmed"
        : "thinking"
      : "idle";
  const leader = Math.max(...Object.values(view.totals));
  const isLeader = (pid: string) => leader > 0 && view.totals[pid] === leader;
  const activeLetters = view.goals.filter((g) => g.revealed && g.letter).map((g) => g.letter!) as Letter[];

  // ───── extras do modo online ─────
  const seatOf = (pid: string) => (room ? room.seats[Number(pid.slice(1))] : null);
  const tagOf = (pid: string): string | undefined => {
    const s = seatOf(pid);
    if (!s || s.isBot) return undefined;
    if (s.left) return "Saiu · bot no lugar";
    if (s.botControlled) return "Bot no controle";
    if (!s.connected) return "Sem conexão";
    return undefined;
  };
  const secondsLeft = room?.deadline ? Math.max(0, Math.ceil((room.deadline - now) / 1000)) : null;
  const myTurnToDecide = choosingGoal || choosingPass;
  if (secondsLeft !== null && myTurnToDecide) message = `${message} · ${secondsLeft}s`;
  const resultsWaiting =
    room && room.continued.includes(room.mySeat)
      ? `Aguardando: ${view.players
          .filter((p, i) => !room.continued.includes(i) && room.seats[i] && !room.seats[i]!.isBot && !room.seats[i]!.left && room.seats[i]!.connected)
          .map((p) => p.name)
          .join(", ") || "os outros"}…`
      : undefined;

  const seat = (side: "left" | "top" | "right") => {
    const p = seats[side];
    return (
      <OpponentSeat
        player={p}
        score={view.totals[p.id]}
        cardCount={view.handCounts[p.id]}
        status={statusOf(p.id)}
        side={side}
        compact={portrait}
        leader={isLeader(p.id)}
        cardWidth={backW}
        tag={tagOf(p.id)}
      />
    );
  };

  const topBar = (
    <div className="flex items-center justify-between gap-2 px-2 pt-2">
      <div className="flex items-center gap-2">
        <button className="icon-btn" onClick={() => setConfirmExit(true)} aria-label="Sair da partida">
          <LogOut size={18} />
        </button>
        <div className="rounded-full bg-ink/70 px-3 py-1.5 text-sm font-extrabold text-parchment">
          Rodada <span className="text-gold">{Math.max(1, view.round)}</span>/4
        </div>
      </div>
      {!portrait && <div className="flex-1" />}
      <div className="flex items-center gap-2">
        <button className="icon-btn" onClick={() => ui.set({ showScoreboard: true })} aria-label="Ver pontuação">
          <Trophy size={18} />
        </button>
        <button className="icon-btn" onClick={() => ui.set({ showHelp: true })} aria-label="Consultar ajuda">
          <BookOpen size={18} />
        </button>
        <button className="icon-btn" onClick={() => updateSettings({ sfx: !settings.sfx })} aria-label={settings.sfx ? "Desligar som" : "Ligar som"}>
          {settings.sfx ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      </div>
    </div>
  );

  const myInfo = (
    <div className="flex items-center gap-2">
      <Avatar id={view.players.find((p) => p.id === view.me)!.avatar} color={view.players.find((p) => p.id === view.me)!.color} size={portrait ? 34 : 42} />
      <div className="leading-tight">
        <div className="text-xs font-bold text-parchment/80">Você</div>
        <div className="text-xl font-black text-gold">{view.totals[view.me]}</div>
      </div>
      {view.myGoal && phase !== "SELECTING_GOALS" && (
        <button
          className="ml-1 flex items-center gap-1.5 rounded-lg bg-ink/60 px-1.5 py-1"
          onClick={() => ui.set({ zoom: { kind: "card", letter: view.myGoal!.letter } })}
          title="Seu objetivo secreto (só você vê)"
        >
          <CardFace letter={view.myGoal.letter} width={portrait ? 22 : 28} />
          <span className="text-left text-[11px] leading-tight font-bold text-parchment/90">
            Seu
            <br />
            objetivo
          </span>
        </button>
      )}
    </div>
  );

  const panel = (
    <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-2">
      {myInfo}
      <motion.div
        key={message}
        initial={reduced ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0, x: shake ? [0, -6, 6, -3, 0] : 0 }}
        className="order-last w-full rounded-xl bg-ink/75 px-3 py-2 text-center text-[15px] font-bold text-cream sm:order-none sm:w-auto sm:flex-1"
        style={{ border: "1px solid rgba(233,180,76,.35)" }}
        aria-live="polite"
      >
        {message}
      </motion.div>
      <div className="flex items-center gap-2">
        <button className="icon-btn" onClick={() => setOrder((o) => [...o].sort((a, b) => (view.myHand.find((c) => c.id === a)!.letter > view.myHand.find((c) => c.id === b)!.letter ? 1 : -1)))} aria-label="Ordenar por letra" title="Ordenar por letra">
          <ArrowDownAZ size={18} />
        </button>
        {required > 0 && (
          <>
            <button className="icon-btn" onClick={() => setSelected([])} disabled={!selected.length} aria-label="Limpar seleção" title="Limpar seleção">
              <Eraser size={18} />
            </button>
            <button className="btn btn-gold" disabled={selected.length !== required} onClick={confirm}>
              {choosingGoal ? "Confirmar objetivo" : `Confirmar passagem (${selected.length}/${required})`}
            </button>
          </>
        )}
      </div>
    </div>
  );

  const hand = (
    <Hand
      cards={view.myHand}
      order={order}
      onReorder={setOrder}
      selected={selected}
      onToggle={toggle}
      onZoom={(c) => ui.set({ zoom: { kind: "card", letter: c.letter } })}
      cardWidth={handW}
      selectable={required > 0}
      locked={locked}
      fresh={fresh}
      dealing={phase === "DEALING"}
      scrollable={scrollable}
      reduced={reduced}
      exitTo={phase === "PLACING_GOALS" || phase === "SELECTING_GOALS" ? "center" : "left"}
    />
  );

  const goals = (
    <div className="flex flex-col items-center gap-2">
      <GoalsRow view={view} width={goalW} reduced={reduced} onZoom={(src, alt) => ui.set({ zoom: { kind: "image", src, alt } })} />
    </div>
  );

  return (
    <div className={`wood-table felt-vignette safe app-h relative flex flex-col overflow-hidden ${reduced ? "reduced" : ""}`}>
      {topBar}
      {ctl.offline && (
        <div className="mx-auto mt-1 rounded-full bg-[#541525] px-3 py-1 text-xs font-bold text-cream" role="status">
          Reconectando ao servidor…
        </div>
      )}
      {portrait ? (
        <>
          <div className="mt-1 flex items-start justify-around gap-1 px-1">
            {seat("left")}
            {seat("top")}
            {seat("right")}
          </div>
          <div className="grid min-h-0 flex-1 place-items-center px-1">{goals}</div>
        </>
      ) : (
        <div className="grid min-h-0 flex-1" style={{ gridTemplateColumns: "minmax(0,auto) minmax(0,1fr) minmax(0,auto)", gridTemplateRows: "auto minmax(0,1fr)" }}>
          <div />
          <div className="flex justify-center" style={{ marginTop: vp.h < 640 ? -44 : -8 }}>
            {seat("top")}
          </div>
          <div />
          <div className="flex items-center pl-2">{seat("left")}</div>
          <div className="grid place-items-center">{goals}</div>
          <div className="flex items-center pr-2">{seat("right")}</div>
        </div>
      )}
      <div className="relative z-10 pt-1">{panel}</div>
      <div className="relative z-10" style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}>
        {hand}
      </div>

      {!reduced && (
        <AnimatePresence>
          {phase === "SHUFFLING" && <ShuffleOverlay key="sh" width={goalW} />}
          {phase === "DEALING" && <DealOverlay key="dl" width={backW * 1.6} />}
          {phase === "PASSING_CARDS" && <PassOverlay key={`ps-${view.passIndex}`} width={backW * 1.6} count={view.requiredPass} />}
        </AnimatePresence>
      )}

      {phase === "ROUND_RESULTS" && <RoundResults view={view} reduced={reduced} matchOver={matchOver} onContinue={continueAfterResults} waiting={resultsWaiting} />}
      <Scoreboard view={view} open={ui.showScoreboard} onClose={() => ui.set({ showScoreboard: false })} />
      <HelpModal open={ui.showHelp} onClose={() => ui.set({ showHelp: false })} active={activeLetters} />
      <ExitDialog open={confirmExit} onClose={() => setConfirmExit(false)} online={ctl.mode === "online"} leave={ctl.leave} />
    </div>
  );
}

function ExitDialog({ open, onClose, online, leave }: { open: boolean; onClose: () => void; online: boolean; leave: () => void }) {
  const go = useUI((s) => s.go);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={online ? "Sair da mesa online?" : "Deixar a mesa?"}
      footer={
        <>
          <button
            className="btn btn-red"
            onClick={() => {
              leave();
              onClose();
              go("home");
            }}
          >
            {online ? "Sair da sala" : "Abandonar partida"}
          </button>
          <button
            className="btn"
            onClick={() => {
              onClose();
              go("home");
            }}
          >
            Voltar ao menu
          </button>
          <button className="btn btn-gold" onClick={onClose}>
            Continuar jogando
          </button>
        </>
      }
    >
      <p className="text-wood-dark">
        {online
          ? "Se voltar ao menu, você continua na sala e pode voltar quando quiser. Se sair da sala, um pirata virtual assume o seu lugar até o fim."
          : "Se voltar ao menu, a partida fica guardada neste aparelho e você pode continuar depois. Abandonar apaga a partida."}
      </p>
    </Modal>
  );
}

/** Relógio que atualiza a cada `ms` (0 = parado). */
function useNow(ms: number) {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => {
    if (!ms) return;
    const id = setInterval(() => setT(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return ms ? t : Date.now();
}
