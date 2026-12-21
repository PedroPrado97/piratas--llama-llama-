// Edge Function "piratas": o servidor da partida online.
// O navegador envia intenções ({ action, ... }); aqui validamos, aplicamos as regras e gravamos.
// Código-fonte. A versão publicada é o pacote gerado por `npm run build:server` (bundle.js).
import { handle, type RoomRecord, type Store } from "../../../src/online/server.ts";
import type { Request } from "../../../src/online/protocol.ts";

declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (r: Request_) => Promise<Response_> | Response_): void };
type Request_ = globalThis.Request;
type Response_ = globalThis.Response;

const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  (() => {
    try {
      return Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"))[0] as string;
    } catch {
      return "";
    }
  })();

const headers = (extra: Record<string, string> = {}) => ({
  apikey: KEY,
  ...(KEY.startsWith("eyJ") ? { Authorization: `Bearer ${KEY}` } : {}),
  "Content-Type": "application/json",
  ...extra,
});
const T = `${URL_}/rest/v1/piratas_rooms`;
const COLS = "id,code,name,is_private,status,settings,seats,tokens,match,timers,version";

const store: Store = {
  async get(code) {
    const r = await fetch(`${T}?code=eq.${encodeURIComponent(code)}&select=${COLS}`, { headers: headers() });
    if (!r.ok) throw new Error(`get ${r.status}`);
    const rows = (await r.json()) as RoomRecord[];
    return rows[0] ?? null;
  },
  async insert(room) {
    const { id: _id, ...row } = room;
    const r = await fetch(T, { method: "POST", headers: headers({ Prefer: "return=minimal" }), body: JSON.stringify(row) });
    if (r.status === 409) return false;
    if (!r.ok) throw new Error(`insert ${r.status} ${await r.text()}`);
    return true;
  },
  async update(room, prev) {
    const { id: _id, code: _code, ...row } = room;
    const r = await fetch(`${T}?code=eq.${encodeURIComponent(room.code)}&version=eq.${prev}`, {
      method: "PATCH",
      headers: headers({ Prefer: "return=representation" }),
      body: JSON.stringify({ ...row, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) throw new Error(`update ${r.status} ${await r.text()}`);
    const rows = (await r.json()) as unknown[];
    return rows.length === 1;
  },
  async listPublic() {
    const r = await fetch(`${T}?status=eq.lobby&is_private=eq.false&order=updated_at.desc&limit=30&select=${COLS}`, { headers: headers() });
    if (!r.ok) throw new Error(`list ${r.status}`);
    return (await r.json()) as RoomRecord[];
  },
  async notify(room) {
    await fetch(`${URL_}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ messages: [{ topic: `piratas-${room.id}`, event: "update", payload: { v: room.version }, private: false }] }),
    });
  },
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return new Response("Use POST", { status: 405, headers: CORS });
  let body: Request;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "Pedido inválido." }), { status: 400, headers: { ...CORS, "Content-Type": "application/json" } });
  }
  const result = await handle(body, store);
  return new Response(JSON.stringify(result), { headers: { ...CORS, "Content-Type": "application/json" } });
});
