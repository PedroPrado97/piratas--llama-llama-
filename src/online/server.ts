// "Juiz" da partida online. Lógica pura: recebe a sala guardada, o pedido e a hora,
// devolve a sala atualizada e a resposta. Roda na Edge Function do Supabase e nos testes.
import { BOT_NAMES, chooseGoalCard, choosePassCards } from "../game/bots";
import { advance, chooseGoal, confirmPass, createMatch, isMatchOver } from "../game/match";
import { secureRng, shuffle, type Rng } from "../game/random";
import { EngineError } from "../game/stateMachine";
import type { GamePhase, MatchState, PlayerInfo } from "../game/types";
import { getPlayerView } from "../game/view";
import {
  DEFAULT_ROOM_SETTINGS,
  type Profile,
  type Request,
  type Response,
  type RoomSettings,
  type RoomSnapshot,
  type SeatPublic,
} from "./protocol";

export interface SeatRecord {
  name: string;
  avatar: string;
  color: string;
  isBot: boolean;
  botDifficulty?: "facil" | "medio" | "dificil";
  ready: boolean;
  lastSeen: number;
  left?: boolean;
}

export interface RoomRecord {
  id: string;
  code: string;
  name: string;
  is_private: boolean;
  status: "lobby" | "playing" | "finished" | "closed";
  settings: RoomSettings & { host: number };
  seats: (SeatRecord | null)[];
  tokens: Record<string, string>; // seat -> token
  match: MatchState | null;
  timers: { phaseKey?: string; phaseAt?: number; botAt?: Record<string, number>; continued?: number[] };
  version: number;
}

export interface Store {
  get(code: string): Promise<RoomRecord | null>;
  insert(room: RoomRecord): Promise<boolean>;
  /** grava só se a versão no banco ainda for `prevVersion` (evita processar algo duas vezes) */
  update(room: RoomRecord, prevVersion: number): Promise<boolean>;
  listPublic(): Promise<RoomRecord[]>;
  notify(room: RoomRecord): Promise<void>;
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CONNECTED_MS = 15_000;
const TAKEOVER_MS = 60_000;
const LOBBY_DROP_MS = 120_000;
const RESULTS_WAIT_MS = 45_000;
const AUTO_DELAY: Partial<Record<GamePhase, number>> = {
  LOBBY: 300,
  SHUFFLING: 1100,
  DEALING: 1700,
  PLACING_GOALS: 1300,
  REVEALING_GOAL: 1400,
  PASSING_CARDS: 1500,
  SCORING: 1300,
};

export class GameError extends Error {}
const fail = (msg: string): never => {
  throw new GameError(msg);
};

export const pid = (seat: number) => `s${seat}`;
const seatOf = (id: string) => Number(id.slice(1));

function randomCode(rng: Rng) {
  let s = "";
  for (let i = 0; i < 6; i++) s += CODE_CHARS[rng.int(CODE_CHARS.length)];
  return s;
}
function randomToken(rng: Rng) {
  let s = "";
  for (let i = 0; i < 40; i++) s += "0123456789abcdef"[rng.int(16)];
  return s;
}

function cleanProfile(p: Profile): Profile {
  const name = String(p?.name ?? "").trim().slice(0, 18);
  if (name.length < 2) fail("Escolha um nome com pelo menos 2 letras.");
  return { name, avatar: String(p.avatar ?? "capitao").slice(0, 24), color: String(p.color ?? "#E9B44C").slice(0, 9) };
}

function cleanSettings(s: Partial<RoomSettings> | undefined): RoomSettings {
  const sec = Number(s?.timeLimitSec ?? DEFAULT_ROOM_SETTINGS.timeLimitSec);
  return {
    timeLimit: !!s?.timeLimit,
    timeLimitSec: [30, 45, 60, 90, 120].includes(sec) ? sec : 60,
    botTakeover: s?.botTakeover ?? true,
  };
}

function seatByToken(room: RoomRecord, token: string): number {
  const entry = Object.entries(room.tokens).find(([, t]) => t === token);
  if (!entry || !token) fail("Você não está nesta sala.");
  const seat = Number(entry![0]);
  if (!room.seats[seat] || room.seats[seat]!.isBot) fail("Você não está mais nesta sala.");
  return seat;
}

const isHuman = (s: SeatRecord | null): s is SeatRecord => !!s && !s.isBot && !s.left;

function botName(room: RoomRecord, rng: Rng) {
  const used = new Set(room.seats.filter(Boolean).map((s) => s!.name));
  return shuffle(BOT_NAMES, rng).find((n) => !used.has(n)) ?? "Pirata Misterioso";
}

function ensureHost(room: RoomRecord, now: number) {
  const host = room.seats[room.settings.host];
  const hostOk = isHuman(host) && now - host.lastSeen < TAKEOVER_MS;
  if (hostOk) return;
  const candidates = room.seats
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => isHuman(s))
    .sort((a, b) => b.s!.lastSeen - a.s!.lastSeen);
  const fresh = candidates.find(({ s }) => now - s!.lastSeen < TAKEOVER_MS) ?? candidates[0];
  if (fresh) room.settings.host = fresh.i;
}

/** Faz a partida andar: etapas automáticas, bots e jogadores ausentes. */
export function progress(room: RoomRecord, now: number, rng: Rng): boolean {
  let changed = false;

  if (room.status === "lobby") {
    room.seats.forEach((s, i) => {
      if (isHuman(s) && now - s.lastSeen > LOBBY_DROP_MS) {
        room.seats[i] = null;
        delete room.tokens[String(i)];
        changed = true;
      }
    });
    if (!room.seats.some(isHuman)) {
      room.status = "closed";
      return true;
    }
    ensureHost(room, now);
    return changed;
  }
  if (room.status !== "playing" || !room.match) return changed;
  if (!room.seats.some((s) => isHuman(s))) {
    room.status = "closed";
    return true;
  }
  ensureHost(room, now);

  for (let guard = 0; guard < 60; guard++) {
    const m: MatchState = room.match!;
    const key = `${m.round}-${m.phase}-${m.passIndex}`;
    if (room.timers.phaseKey !== key) {
      room.timers = { phaseKey: key, phaseAt: now, botAt: {}, continued: [] };
      changed = true;
    }
    const phaseAt = room.timers.phaseAt ?? now;

    if (m.phase === "GAME_OVER") {
      room.status = "finished";
      return true;
    }

    const delay = AUTO_DELAY[m.phase];
    if (delay !== undefined) {
      if (now - phaseAt >= delay) {
        room.match = advance(m, rng);
        // a próxima etapa conta a partir do fim desta, para não pular animações
        room.timers = { phaseKey: undefined, phaseAt: phaseAt + delay };
        room.timers.phaseKey = `${room.match.round}-${room.match.phase}-${room.match.passIndex}`;
        room.timers.botAt = {};
        room.timers.continued = [];
        changed = true;
        continue;
      }
      return changed;
    }

    if (m.phase === "SELECTING_GOALS" || m.phase === "SELECTING_PASS") {
      let acted = false;
      let next = m;
      for (const p of m.players) {
        const done = m.phase === "SELECTING_GOALS" ? !!next.goalChoices[p.id] : !!next.passChoices[p.id];
        if (done) continue;
        const seat = room.seats[seatOf(p.id)]!;
        const away = !seat.isBot && (seat.left || (room.settings.botTakeover && now - seat.lastSeen > TAKEOVER_MS));
        const timedOut = !seat.isBot && room.settings.timeLimit && now - phaseAt > room.settings.timeLimitSec * 1000;
        if (!seat.isBot && !away && !timedOut) continue;
        const botAt = (room.timers.botAt ??= {});
        if (botAt[p.id] === undefined) {
          botAt[p.id] = seat.isBot ? phaseAt + 1000 + rng.int(2000) : now;
          changed = true;
        }
        if (now < botAt[p.id]) continue;
        const view = getPlayerView(next, p.id);
        const diff = seat.isBot ? seat.botDifficulty ?? "medio" : "medio";
        next =
          m.phase === "SELECTING_GOALS"
            ? chooseGoal(next, p.id, chooseGoalCard(view, diff, rng))
            : confirmPass(next, p.id, choosePassCards(view, diff, rng));
        acted = true;
      }
      if (acted) {
        room.match = next;
        changed = true;
      }
      const all =
        m.phase === "SELECTING_GOALS"
          ? room.match!.players.every((p) => room.match!.goalChoices[p.id])
          : room.match!.players.every((p) => room.match!.passChoices[p.id]);
      if (all) {
        room.match = advance(room.match!, rng);
        room.timers = { phaseKey: `${room.match.round}-${room.match.phase}-${room.match.passIndex}`, phaseAt: now, botAt: {}, continued: [] };
        changed = true;
        continue;
      }
      return changed;
    }

    if (m.phase === "ROUND_RESULTS") {
      const continued = room.timers.continued ?? [];
      const waiting = room.seats
        .map((s, i) => ({ s, i }))
        .filter(({ s, i }) => isHuman(s) && now - s.lastSeen < CONNECTED_MS && !continued.includes(i));
      if (waiting.length === 0 || now - phaseAt > RESULTS_WAIT_MS) {
        room.match = advance(m, rng);
        room.timers = { phaseKey: `${room.match.round}-${room.match.phase}-${room.match.passIndex}`, phaseAt: now, botAt: {}, continued: [] };
        changed = true;
        continue;
      }
      return changed;
    }
    return changed;
  }
  return changed;
}

export function snapshot(room: RoomRecord, seat: number, now: number): RoomSnapshot {
  const m = room.match;
  const phaseAt = room.timers.phaseAt ?? now;
  const selecting = m && (m.phase === "SELECTING_GOALS" || m.phase === "SELECTING_PASS");
  const seats: (SeatPublic | null)[] = room.seats.map((s, i) =>
    s
      ? {
          seat: i,
          name: s.name,
          avatar: s.avatar,
          color: s.color,
          isBot: s.isBot,
          botDifficulty: s.botDifficulty,
          isHost: room.settings.host === i,
          ready: s.isBot ? true : s.ready,
          connected: s.isBot || (!s.left && now - s.lastSeen < CONNECTED_MS),
          left: !!s.left,
          botControlled: !s.isBot && (!!s.left || (room.settings.botTakeover && now - s.lastSeen > TAKEOVER_MS)),
        }
      : null,
  );
  const { host: _h, ...settings } = room.settings;
  return {
    id: room.id,
    code: room.code,
    name: room.name,
    isPrivate: room.is_private,
    status: room.status,
    settings,
    seats,
    mySeat: seat,
    version: room.version,
    view: m ? getPlayerView(m, pid(seat)) : null,
    deadline: selecting && room.settings.timeLimit ? phaseAt + room.settings.timeLimitSec * 1000 : null,
    serverNow: now,
    continued: room.timers.continued ?? [],
    matchOver: m ? m.phase === "GAME_OVER" || (m.phase === "ROUND_RESULTS" && isMatchOver(m)) : false,
  };
}

function requireHost(room: RoomRecord, seat: number) {
  if (room.settings.host !== seat) fail("Só o anfitrião pode fazer isso.");
}
function requireLobby(room: RoomRecord) {
  if (room.status !== "lobby") fail("A partida já começou.");
}

/** Aplica um pedido. Retorna a resposta; muta `room`. */
export function apply(room: RoomRecord, req: Request, now: number, rng: Rng): { resp: Response; seat: number; token?: string } {
  if (room.status === "closed") fail("Esta sala foi encerrada.");
  if (req.action === "join") {
    const profile = cleanProfile(req.profile);
    if (req.token) {
      const e = Object.entries(room.tokens).find(([, t]) => t === req.token);
      if (e && room.seats[Number(e[0])] && !room.seats[Number(e[0])]!.isBot) {
        const seat = Number(e[0]);
        const s = room.seats[seat]!;
        Object.assign(s, profile, { lastSeen: now, left: false });
        return { resp: { ok: true }, seat, token: req.token };
      }
    }
    if (room.status !== "lobby") fail("Essa partida já começou. Peça ao anfitrião para chamar você na próxima.");
    const free = room.seats.findIndex((s) => s === null);
    if (free < 0) fail("A sala está cheia.");
    const token = randomToken(rng);
    room.seats[free] = { ...profile, isBot: false, ready: false, lastSeen: now };
    room.tokens[String(free)] = token;
    ensureHost(room, now);
    return { resp: { ok: true }, seat: free, token };
  }

  const seat = seatByToken(room, (req as { token: string }).token);
  const me = room.seats[seat]!;
  me.lastSeen = now;
  if (me.left && req.action !== "leave") me.left = false;

  switch (req.action) {
    case "state":
      break;
    case "seat": {
      requireLobby(room);
      const to = Number(req.seat);
      if (!(to >= 0 && to < 4)) fail("Posição inválida.");
      if (room.seats[to]) fail("Essa posição já está ocupada.");
      room.seats[to] = me;
      room.seats[seat] = null;
      room.tokens[String(to)] = room.tokens[String(seat)];
      delete room.tokens[String(seat)];
      if (room.settings.host === seat) room.settings.host = to;
      return { resp: { ok: true }, seat: to };
    }
    case "ready":
      requireLobby(room);
      me.ready = !!req.ready;
      break;
    case "add_bot": {
      requireLobby(room);
      requireHost(room, seat);
      const to = Number(req.seat);
      if (!(to >= 0 && to < 4) || room.seats[to]) fail("Escolha uma posição livre.");
      const avatars = ["capitao", "capita", "marinheiro", "cartografa", "navegador", "corsaria", "cozinheiro", "papagaio", "polvo", "esqueleto", "contramestre", "cacadora"];
      const usedAv = new Set(room.seats.filter(Boolean).map((s) => s!.avatar));
      const colors = ["#E9B44C", "#A8202A", "#17594F", "#16394B", "#7B3FA0", "#D9622B", "#2F8F5B", "#C94F7C"];
      const usedCol = new Set(room.seats.filter(Boolean).map((s) => s!.color));
      room.seats[to] = {
        name: botName(room, rng),
        avatar: shuffle(avatars, rng).find((a) => !usedAv.has(a)) ?? "polvo",
        color: shuffle(colors, rng).find((c) => !usedCol.has(c)) ?? "#16394B",
        isBot: true,
        botDifficulty: ["facil", "medio", "dificil"].includes(req.difficulty) ? req.difficulty : "medio",
        ready: true,
        lastSeen: now,
      };
      break;
    }
    case "remove_bot": {
      requireLobby(room);
      requireHost(room, seat);
      if (!room.seats[req.seat]?.isBot) fail("Não há bot nessa posição.");
      room.seats[req.seat] = null;
      break;
    }
    case "kick": {
      requireLobby(room);
      requireHost(room, seat);
      if (req.seat === seat) fail("Você não pode expulsar a si mesmo.");
      if (!room.seats[req.seat]) fail("Posição vazia.");
      room.seats[req.seat] = null;
      delete room.tokens[String(req.seat)];
      break;
    }
    case "settings":
      requireLobby(room);
      requireHost(room, seat);
      room.settings = { ...cleanSettings(req.settings), host: room.settings.host };
      if (req.name) room.name = String(req.name).trim().slice(0, 32) || room.name;
      if (typeof req.isPrivate === "boolean") room.is_private = req.isPrivate;
      break;
    case "start": {
      requireLobby(room);
      requireHost(room, seat);
      if (room.seats.some((s) => !s)) fail("Ocupe as quatro posições (com jogadores ou bots) para começar.");
      const notReady = room.seats.filter((s) => s && !s.isBot && !s.ready && room.seats.indexOf(s) !== seat);
      if (notReady.length) fail(`Aguardando ficar pronto: ${notReady.map((s) => s!.name).join(", ")}.`);
      me.ready = true;
      const players: PlayerInfo[] = room.seats.map((s, i) => ({
        id: pid(i),
        name: s!.name,
        avatar: s!.avatar,
        color: s!.color,
        isBot: s!.isBot,
        botDifficulty: s!.botDifficulty,
      }));
      room.match = createMatch(players);
      room.status = "playing";
      room.timers = {};
      break;
    }
    case "goal":
      if (!room.match) fail("Nenhuma partida em andamento.");
      room.match = chooseGoal(room.match!, pid(seat), String(req.cardId));
      break;
    case "pass":
      if (!room.match) fail("Nenhuma partida em andamento.");
      room.match = confirmPass(room.match!, pid(seat), Array.isArray(req.cardIds) ? req.cardIds.map(String) : []);
      break;
    case "continue":
      if (room.match?.phase === "ROUND_RESULTS") {
        const c = (room.timers.continued ??= []);
        if (!c.includes(seat)) c.push(seat);
      }
      break;
    case "again":
      if (room.status !== "finished") fail("A partida ainda não terminou.");
      requireHost(room, seat);
      room.seats = room.seats.map((s) => (s && s.left ? null : s));
      room.seats.forEach((s) => s && !s.isBot && (s.ready = false));
      Object.keys(room.tokens).forEach((k) => !room.seats[Number(k)] && delete room.tokens[k]);
      room.match = null;
      room.timers = {};
      room.status = "lobby";
      break;
    case "leave":
      if (room.status === "lobby" || room.status === "finished") {
        room.seats[seat] = null;
        delete room.tokens[String(seat)];
      } else {
        me.left = true; // um bot assume, a partida continua
      }
      if (!room.seats.some(isHuman)) room.status = "closed";
      ensureHost(room, now);
      return { resp: { ok: true }, seat };
    default:
      fail("Ação desconhecida.");
  }
  return { resp: { ok: true }, seat };
}

/** Porta de entrada: lê, aplica com controle de versão e grava. */
export async function handle(req: Request, store: Store, now = Date.now(), rng: Rng = secureRng): Promise<Response> {
  try {
    if (req.action === "list") {
      const rooms = await store.listPublic();
      return {
        ok: true,
        rooms: rooms
          .filter((r) => r.status === "lobby" && !r.is_private && r.seats.some((s) => s === null))
          .filter((r) => r.seats.some((s) => isHuman(s) && now - s.lastSeen < CONNECTED_MS * 2))
          .map((r) => ({
            code: r.code,
            name: r.name,
            players: r.seats.filter(Boolean).length,
            humans: r.seats.filter(isHuman).length,
            host: r.seats[r.settings.host]?.name ?? "",
          })),
      };
    }

    if (req.action === "create") {
      const profile = cleanProfile(req.profile);
      for (let tries = 0; tries < 5; tries++) {
        const token = randomToken(rng);
        const room: RoomRecord = {
          id: "",
          code: randomCode(rng),
          name: String(req.name ?? "").trim().slice(0, 32) || `Mesa de ${profile.name}`,
          is_private: req.isPrivate !== false,
          status: "lobby",
          settings: { ...cleanSettings(req.settings), host: 0 },
          seats: [{ ...profile, isBot: false, ready: true, lastSeen: now }, null, null, null],
          tokens: { "0": token },
          match: null,
          timers: {},
          version: 0,
        };
        if (await store.insert(room)) {
          const saved = (await store.get(room.code))!;
          return { ok: true, token, room: snapshot(saved, 0, now) };
        }
      }
      fail("Não foi possível criar a sala. Tente de novo.");
    }

    const code = String((req as { code: string }).code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    for (let attempt = 0; attempt < 6; attempt++) {
      const room = await store.get(code);
      if (!room) fail("Sala não encontrada. Confira o código.");
      const prev = room!.version;
      const before = JSON.stringify(room);
      const { seat, token } = apply(room!, req, now, rng);
      progress(room!, now, rng);
      const after = JSON.stringify(room);
      if (after !== before) {
        // batimento de presença sozinho não precisa gravar sempre
        const onlyHeartbeat = req.action === "state" && sameExceptSeen(before, after);
        const seenOld = onlyHeartbeat && now - (JSON.parse(before).seats[seat]?.lastSeen ?? 0) < 5000;
        if (!seenOld) {
          room!.version = prev + 1;
          const ok = await store.update(room!, prev);
          if (!ok) continue; // alguém gravou antes: tenta de novo com o estado novo
          if (!onlyHeartbeat) await store.notify(room!).catch(() => {});
        }
      }
      return { ok: true, token, room: room!.status === "closed" && req.action === "leave" ? undefined : snapshot(room!, seat, now) };
    }
    fail("A mesa está muito movimentada. Tente de novo.");
  } catch (e) {
    if (e instanceof GameError || e instanceof EngineError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Erro inesperado no servidor." };
  }
  return { ok: false, error: "Erro inesperado." };
}

function sameExceptSeen(a: string, b: string) {
  const strip = (s: string) => s.replace(/"lastSeen":\d+/g, "");
  return strip(a) === strip(b);
}

/** Banco em memória (testes e desenvolvimento). */
export function memoryStore(): Store & { rooms: Map<string, RoomRecord>; notified: number } {
  const rooms = new Map<string, RoomRecord>();
  const s = {
    rooms,
    notified: 0,
    async get(code: string) {
      const r = rooms.get(code);
      return r ? JSON.parse(JSON.stringify(r)) : null;
    },
    async insert(room: RoomRecord) {
      if (rooms.has(room.code)) return false;
      rooms.set(room.code, JSON.parse(JSON.stringify({ ...room, id: `id-${room.code}` })));
      return true;
    },
    async update(room: RoomRecord, prev: number) {
      const cur = rooms.get(room.code);
      if (!cur || cur.version !== prev) return false;
      rooms.set(room.code, JSON.parse(JSON.stringify(room)));
      return true;
    },
    async listPublic() {
      return [...rooms.values()].map((r) => JSON.parse(JSON.stringify(r)));
    },
    async notify() {
      s.notified++;
    },
  };
  return s;
}
