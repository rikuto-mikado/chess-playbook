/**
 * Synthesized board sounds (Web Audio API, no audio assets).
 *
 * Each move type has its own timbre so the ear can follow a line without looking:
 * a dry wooden tap for quiet moves, a heavier double knock for captures, a double tap
 * for castling, a rising arpeggio for promotion and a bright two-tone ping for check.
 */
export type SoundKind = "move" | "capture" | "check" | "castle" | "promote" | "success" | "error";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext | null {
  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noiseBuffer(ac: AudioContext): AudioBuffer {
  if (noise && noise.sampleRate === ac.sampleRate) return noise;
  const len = Math.floor(ac.sampleRate * 0.25);
  noise = ac.createBuffer(1, len, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

/** Percussive "piece on wood" knock: band-passed noise click + short pitched body. */
function knock(ac: AudioContext, at: number, { pitch, body, decay, gain }: { pitch: number; body: number; decay: number; gain: number }) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac);
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = pitch;
  bp.Q.value = 1.4;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(gain, at);
  ng.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  src.connect(bp).connect(ng).connect(ac.destination);
  src.start(at);
  src.stop(at + decay + 0.02);

  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(body, at);
  osc.frequency.exponentialRampToValueAtTime(body * 0.6, at + decay);
  const og = ac.createGain();
  og.gain.setValueAtTime(gain * 0.9, at);
  og.gain.exponentialRampToValueAtTime(0.0001, at + decay * 1.2);
  osc.connect(og).connect(ac.destination);
  osc.start(at);
  osc.stop(at + decay * 1.2 + 0.02);
}

function tone(ac: AudioContext, at: number, freq: number, dur: number, type: OscillatorType, gain: number, endFreq?: number) {
  const osc = ac.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, at + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  let node: AudioNode = osc;
  if (type === "sawtooth" || type === "square") {
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    node = osc.connect(lp);
  }
  node.connect(g).connect(ac.destination);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

export function playSound(kind: SoundKind): void {
  try {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + 0.005;
    switch (kind) {
      case "move":
        knock(ac, t, { pitch: 1800, body: 420, decay: 0.05, gain: 0.22 });
        break;
      case "capture":
        knock(ac, t, { pitch: 1100, body: 240, decay: 0.08, gain: 0.32 });
        knock(ac, t + 0.045, { pitch: 1500, body: 330, decay: 0.06, gain: 0.2 });
        break;
      case "castle":
        knock(ac, t, { pitch: 1700, body: 400, decay: 0.05, gain: 0.2 });
        knock(ac, t + 0.11, { pitch: 1900, body: 460, decay: 0.05, gain: 0.2 });
        break;
      case "check":
        knock(ac, t, { pitch: 1600, body: 380, decay: 0.05, gain: 0.18 });
        tone(ac, t + 0.02, 880, 0.12, "triangle", 0.09);
        tone(ac, t + 0.11, 1175, 0.16, "triangle", 0.08);
        break;
      case "promote":
        knock(ac, t, { pitch: 1700, body: 420, decay: 0.05, gain: 0.18 });
        [523, 659, 784, 1047].forEach((f, i) => tone(ac, t + 0.04 + i * 0.06, f, 0.14, "triangle", 0.07));
        break;
      case "success":
        [660, 880, 1320].forEach((f, i) => tone(ac, t + i * 0.08, f, 0.22, "sine", 0.09));
        break;
      case "error":
        tone(ac, t, 180, 0.2, "sawtooth", 0.1, 120);
        break;
    }
  } catch {
    /* audio unavailable */
  }
}

/** Pick the sound for a SAN move. Check wins over everything, then promotion, castling, capture. */
export function soundForSan(san: string): SoundKind {
  const s = san.replace(/[!?]+$/, "");
  if (/[+#]$/.test(s)) return "check";
  if (s.includes("=")) return "promote";
  if (s.startsWith("O-O")) return "castle";
  if (s.includes("x")) return "capture";
  return "move";
}
