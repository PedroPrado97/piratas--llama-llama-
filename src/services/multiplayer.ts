// Conversa com o servidor do jogo online: pedidos (fetch) + aviso instantâneo (Realtime).
import { RealtimeClient, type RealtimeChannel } from "@supabase/realtime-js";
import { FUNCTION_URL, SUPABASE_KEY, SUPABASE_URL } from "../online/config";
import type { Request, Response } from "../online/protocol";

export class NetError extends Error {}

export async function callServer(req: Request, timeoutMs = 12000): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      body: JSON.stringify(req),
      signal: ctrl.signal,
    });
    const data = (await r.json().catch(() => null)) as Response | null;
    if (!data) throw new NetError("Resposta inválida do servidor.");
    return data;
  } catch (e) {
    if (e instanceof NetError) throw e;
    throw new NetError("Sem conexão com o servidor. Verifique sua internet.");
  } finally {
    clearTimeout(t);
  }
}

let client: RealtimeClient | null = null;

/** Escuta avisos de "a sala mudou". Devolve uma função para parar de escutar. */
export function subscribeRoom(roomId: string, onUpdate: () => void): () => void {
  try {
    if (!client) {
      client = new RealtimeClient(`${SUPABASE_URL.replace(/^http/, "ws")}/realtime/v1`, { params: { apikey: SUPABASE_KEY } });
    }
    const ch: RealtimeChannel = client.channel(`piratas-${roomId}`, { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "update" }, () => onUpdate());
    ch.subscribe();
    return () => {
      client?.removeChannel(ch).catch(() => {});
    };
  } catch {
    return () => {}; // sem tempo real: a consulta periódica cobre
  }
}
