// Fonte de aleatoriedade. Por padrão usa crypto.getRandomValues (segura).
export interface Rng {
  /** Inteiro uniforme em [0, max) */
  int(max: number): number;
}

export const secureRng: Rng = {
  int(max: number) {
    if (!Number.isInteger(max) || max <= 0) throw new Error("max inválido");
    // amostragem por rejeição para evitar viés de módulo
    const limit = Math.floor(0x100000000 / max) * max;
    const buf = new Uint32Array(1);
    for (;;) {
      crypto.getRandomValues(buf);
      if (buf[0] < limit) return buf[0] % max;
    }
  },
};

/** Gerador com semente (apenas para testes e simulações reproduzíveis). */
export function seededRng(seed: number): Rng {
  let s = seed >>> 0 || 1;
  const next = () => {
    // mulberry32
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { int: (max) => Math.floor(next() * max) };
}

/** Embaralhamento Fisher-Yates (não altera o array original). */
export function shuffle<T>(items: readonly T[], rng: Rng = secureRng): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function randomId(rng: Rng = secureRng): string {
  const hex = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < 16; i++) out += hex[rng.int(16)];
  return out;
}
