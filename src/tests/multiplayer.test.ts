import { describe, expect, it } from "vitest";
import { seededRng } from "../game/random";
import { PASS_SEQUENCE } from "../game/types";
import type { Response, RoomSnapshot } from "../online/protocol";
import { handle, memoryStore } from "../online/server";

const P = (name: string) => ({ name, avatar: "capitao", color: "#E9B44C" });
const room = (r: Response) => {
  if (!r.ok) throw new Error(r.error);
  return r.room as RoomSnapshot;
};

async function setup(seed = 1) {
  const store = memoryStore();
  const rng = seededRng(seed);
  let now = 1_000_000;
  const a = await handle({ action: "create", profile: P("Ana"), name: "Mesa", isPrivate: true, settings: { timeLimit: false, timeLimitSec: 60, botTakeover: true } }, store, now, rng);
  const code = room(a).code;
  expect(code).toMatch(/^[A-Z2-9]{6}$/);
  const b = await handle({ action: "join", code, profile: P("Beto") }, store, now, rng);
  const ta = (a as { token: string }).token;
  const tb = (b as { token: string }).token;
  return { store, rng, code, ta, tb, now: () => now, tick: (ms: number) => (now += ms) };
}

describe("multiplayer: sala", () => {
  it("cria sala com código de 6 caracteres e segundo jogador entra no assento livre", async () => {
    const { store, code, tb, now, rng } = await setup();
    const s = room(await handle({ action: "state", code, token: tb }, store, now(), rng));
    expect(s.mySeat).toBe(1);
    expect(s.seats[0]?.isHost).toBe(true);
    expect(s.seats.filter(Boolean)).toHaveLength(2);
  });

  it("só o anfitrião administra; partida exige 4 posições e todos prontos", async () => {
    const { store, code, ta, tb, now, rng } = await setup();
    const r1 = await handle({ action: "add_bot", code, token: tb, seat: 2, difficulty: "facil" }, store, now(), rng);
    expect(r1.ok).toBe(false);
    await handle({ action: "add_bot", code, token: ta, seat: 2, difficulty: "facil" }, store, now(), rng);
    const r2 = await handle({ action: "start", code, token: ta }, store, now(), rng);
    expect(r2.ok === false && r2.error).toMatch(/quatro posições/);
    await handle({ action: "add_bot", code, token: ta, seat: 3, difficulty: "medio" }, store, now(), rng);
    const r3 = await handle({ action: "start", code, token: ta }, store, now(), rng);
    expect(r3.ok === false && r3.error).toMatch(/Beto/);
    await handle({ action: "ready", code, token: tb, ready: true }, store, now(), rng);
    const r4 = await handle({ action: "start", code, token: ta }, store, now(), rng);
    expect(room(r4).status).toBe("playing");
  });

  it("anfitrião pode expulsar e remover bot", async () => {
    const { store, code, ta, tb, now, rng } = await setup();
    await handle({ action: "kick", code, token: ta, seat: 1 }, store, now(), rng);
    const r = await handle({ action: "state", code, token: tb }, store, now(), rng);
    expect(r.ok).toBe(false);
  });

  it("gravações concorrentes com a mesma versão: só uma passa", async () => {
    const { store, code } = await setup();
    const r = (await store.get(code))!;
    const prev = r.version;
    r.version++;
    expect(await store.update(r, prev)).toBe(true);
    expect(await store.update(r, prev)).toBe(false);
  });
});

async function playFull(seed: number, dropBeto = false) {
  const ctx = await setup(seed);
  const { store, code, ta, tb, rng, tick, now } = ctx;
  await handle({ action: "add_bot", code, token: ta, seat: 2, difficulty: "dificil" }, store, now(), rng);
  await handle({ action: "add_bot", code, token: ta, seat: 3, difficulty: "medio" }, store, now(), rng);
  await handle({ action: "ready", code, token: tb, ready: true }, store, now(), rng);
  await handle({ action: "start", code, token: ta }, store, now(), rng);
  const players = [ta, tb];
  let last: RoomSnapshot | null = null;
  for (let step = 0; step < 4000; step++) {
    tick(500);
    for (const t of players) {
      if (dropBeto && t === tb && step > 5) continue; // Beto caiu
      const s = room(await handle({ action: "state", code, token: t }, store, now(), rng));
      last = s;
      const v = s.view!;
      // privacidade: nenhuma carta de outro jogador na resposta
      const full = (await store.get(code))!.match!;
      const json = JSON.stringify(s);
      // cartas que eu mesmo passei ou recebi eu já conheço; todas as outras não podem aparecer
      const known = new Set(v.myPasses.flatMap((r) => r.cards.map((c) => c.id)));
      for (const p of full.players) {
        if (p.id === `s${s.mySeat}`) continue;
        for (const c of full.hands[p.id]) if (!known.has(c.id)) expect(json).not.toContain(c.id);
      }
      if (v.phase === "SELECTING_GOALS" && !v.confirmed[v.me]) {
        await handle({ action: "goal", code, token: t, cardId: v.myHand[0].id }, store, now(), rng);
      } else if (v.phase === "SELECTING_PASS") {
        const n = PASS_SEQUENCE[v.passIndex];
        await handle({ action: "pass", code, token: t, cardIds: v.myHand.slice(0, n).map((c) => c.id) }, store, now(), rng);
      } else if (v.phase === "ROUND_RESULTS" && !s.continued.includes(s.mySeat)) {
        await handle({ action: "continue", code, token: t }, store, now(), rng);
      }
    }
    if (last?.status === "finished") break;
  }
  return { last: last!, ctx };
}

describe("multiplayer: partida completa", () => {
  it("2 humanos + 2 bots jogam até o fim, com as mãos sempre secretas", async () => {
    const { last } = await playFull(3);
    expect(last.status).toBe("finished");
    expect(last.view!.phase).toBe("GAME_OVER");
    expect(last.view!.winners!.length).toBeGreaterThanOrEqual(1);
  }, 60_000);

  it("se um jogador cai, um bot assume e a partida termina", async () => {
    const { last } = await playFull(4, true);
    expect(last.status).toBe("finished");
    expect(last.seats[1]!.connected).toBe(false);
  }, 60_000);

  it("reconexão: o mesmo código e token devolvem a mesma mão", async () => {
    const { store, code, ta, tb, rng, now, tick } = await setup(9);
    await handle({ action: "add_bot", code, token: ta, seat: 2, difficulty: "facil" }, store, now(), rng);
    await handle({ action: "add_bot", code, token: ta, seat: 3, difficulty: "facil" }, store, now(), rng);
    await handle({ action: "ready", code, token: tb, ready: true }, store, now(), rng);
    await handle({ action: "start", code, token: ta }, store, now(), rng);
    for (let i = 0; i < 10; i++) {
      tick(500);
      await handle({ action: "state", code, token: ta }, store, now(), rng);
    }
    const before = room(await handle({ action: "state", code, token: tb }, store, now(), rng));
    const again = room(await handle({ action: "join", code, token: tb, profile: P("Beto") }, store, now(), rng));
    expect(again.mySeat).toBe(1);
    expect(again.view!.myHand.map((c) => c.id)).toEqual(before.view!.myHand.map((c) => c.id));
  });
});
