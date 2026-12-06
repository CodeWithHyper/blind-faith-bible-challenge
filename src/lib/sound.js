// Small synthesized sound effects (Web Audio), so the app needs no audio files.

let ctx = null;

export function audio() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** Call from a click handler so browsers allow sound later on. */
export function unlockAudio() {
  audio();
}

function tone({ freq, duration, type = 'sine', gain = 0.18, delay = 0, endFreq }) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  amp.gain.setValueAtTime(gain, t + Math.max(0.02, duration - 0.06));
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export const sounds = {
  /** Short tick for the final ten seconds. */
  tick() {
    tone({ freq: 1046, duration: 0.07, gain: 0.12 });
  },
  /** Two-note chime when 30 seconds remain. */
  warning() {
    tone({ freq: 784, duration: 0.18, gain: 0.16 });
    tone({ freq: 784, duration: 0.18, gain: 0.16, delay: 0.24 });
  },
  /** Time's up. */
  buzzer() {
    tone({ freq: 150, duration: 1.1, type: 'square', gain: 0.09 });
    tone({ freq: 155, duration: 1.1, type: 'sawtooth', gain: 0.05 });
  },
  /** Winner fanfare. */
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, duration: 0.22, gain: 0.14, delay: i * 0.12, type: 'triangle' }));
  },
};
