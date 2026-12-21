// Efeitos e música originais, sintetizados com a Web Audio API (sem arquivos externos).
export type Sfx =
  | "shuffle" | "deal" | "select" | "confirm" | "flip" | "pass"
  | "coin" | "combo" | "roundEnd" | "win" | "click";

let ctx: AudioContext | null = null;
let sfxGain: GainNode | null = null;
let musicGain: GainNode | null = null;
let sfxOn = true;
let musicOn = true;
let musicTimer: number | null = null;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.5;
    sfxGain.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.09;
    musicGain.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Os navegadores só liberam áudio após um gesto do usuário. */
export function unlockAudio() {
  const c = ensure();
  if (c && c.state === "suspended") c.resume().catch(() => {});
  if (musicOn) startMusic();
}

export function setSfxEnabled(on: boolean) {
  sfxOn = on;
}
export function setMusicEnabled(on: boolean) {
  musicOn = on;
  if (on) {
    if (ctx) startMusic();
  } else stopMusic();
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode, glide?: number) {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(dest);
  o.start(start);
  o.stop(start + dur + 0.05);
}

function noise(start: number, dur: number, vol: number, freq = 2000) {
  const c = ctx!;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = 0.8;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(sfxGain!);
  src.start(start);
}

export function play(name: Sfx) {
  if (!sfxOn) return;
  const c = ensure();
  if (!c || c.state !== "running" || !sfxGain) return;
  const t = c.currentTime;
  const out = sfxGain;
  switch (name) {
    case "click":
      tone(600, t, 0.05, "triangle", 0.15, out);
      break;
    case "select":
      tone(880, t, 0.06, "triangle", 0.2, out, 1100);
      break;
    case "confirm":
      tone(523, t, 0.12, "triangle", 0.25, out);
      tone(784, t + 0.09, 0.2, "triangle", 0.25, out);
      break;
    case "shuffle":
      for (let i = 0; i < 7; i++) noise(t + i * 0.07, 0.06, 0.5, 2500 + Math.random() * 1500);
      break;
    case "deal":
      for (let i = 0; i < 8; i++) noise(t + i * 0.09, 0.05, 0.35, 3500);
      break;
    case "flip":
      noise(t, 0.12, 0.5, 1800);
      tone(180, t + 0.08, 0.15, "sine", 0.3, out, 120);
      break;
    case "pass":
      noise(t, 0.18, 0.45, 1200);
      noise(t + 0.12, 0.18, 0.35, 1600);
      break;
    case "coin":
      [0, 0.08, 0.16].forEach((d, i) => {
        tone(1760 + i * 220, t + d, 0.25, "sine", 0.18, out);
        tone(2640 + i * 330, t + d, 0.15, "sine", 0.08, out);
      });
      break;
    case "combo":
      [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.07, 0.3, "triangle", 0.22, out));
      break;
    case "roundEnd":
      [392, 523, 659].forEach((f, i) => tone(f, t + i * 0.14, 0.4, "triangle", 0.25, out));
      break;
    case "win":
      [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.15, 0.35, "square", 0.08, out));
      [523, 659, 784, 1047].forEach((f) => tone(f, t + 1.05, 1.2, "triangle", 0.12, out));
      break;
  }
}

// Melodia original em ré menor, estilo cantiga de marinheiro, bem discreta.
const MELODY = [62, 65, 69, 67, 65, 64, 62, 0, 60, 64, 67, 65, 64, 62, 61, 0, 62, 65, 69, 72, 70, 69, 67, 0, 65, 64, 62, 61, 62, 0, 0, 0];
const BASS = [38, 38, 36, 36, 34, 34, 33, 33];
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

function startMusic() {
  const c = ensure();
  if (!c || !musicGain || musicTimer !== null) return;
  let step = 0;
  const beat = 0.36;
  let next = c.currentTime + 0.1;
  const tick = () => {
    if (!ctx || !musicGain) return;
    while (next < ctx.currentTime + 0.5) {
      const n = MELODY[step % MELODY.length];
      if (n) tone(midi(n), next, beat * 0.9, "triangle", 0.5, musicGain);
      if (step % 4 === 0) tone(midi(BASS[(step / 4) % BASS.length]), next, beat * 3.8, "sine", 0.6, musicGain);
      step++;
      next += beat;
    }
  };
  musicTimer = window.setInterval(tick, 120);
}

function stopMusic() {
  if (musicTimer !== null) clearInterval(musicTimer);
  musicTimer = null;
}
