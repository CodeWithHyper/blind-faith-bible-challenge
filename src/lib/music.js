// Optional background music: a music-box "Silent Night" (Franz Gruber, 1818, public domain),
// synthesized with Web Audio so the app still needs no audio files. Off by default.
import { audio } from './sound.js';

const EIGHTH = 0.3; // seconds per eighth note, a slow lullaby 6/8
const VOLUME = 0.07;

// [midi note, length in eighths]
const LINE_A = [[67, 3], [69, 1], [67, 2], [64, 6]];
const LINE_B = [[69, 4], [69, 2], [72, 3], [71, 1], [69, 2]];
const MELODY = [
  ...LINE_A,
  ...LINE_A,
  [74, 4], [74, 2], [71, 6],
  [72, 4], [72, 2], [67, 6],
  ...LINE_B,
  ...LINE_A,
  ...LINE_B,
  ...LINE_A,
  [74, 4], [74, 2], [77, 3], [74, 1], [71, 2],
  [72, 6], [76, 6],
  [72, 3], [67, 1], [64, 2], [67, 3], [65, 1], [62, 2],
  [60, 12],
];
// One chord root per bar of six eighths.
const C = 48;
const F = 41;
const G = 43;
const BASS = [C, C, C, C, G, G, C, C, F, C, C, C, F, C, C, C, G, G, C, C, C, G, C, C];

const EVENTS = (() => {
  const out = [];
  let t = 0;
  for (const [note, len] of MELODY) {
    out.push({ time: t * EIGHTH, freq: hz(note + 12), gain: 0.9, ring: Math.max(1.1, len * EIGHTH * 1.4) });
    t += len;
  }
  BASS.forEach((root, bar) => {
    out.push({ time: bar * 6 * EIGHTH, freq: hz(root + 12), gain: 0.45, ring: 1.8 });
    out.push({ time: (bar * 6 + 3) * EIGHTH, freq: hz(root + 19), gain: 0.28, ring: 1.4 });
  });
  return out.sort((a, b) => a.time - b.time);
})();
const LOOP = BASS.length * 6 * EIGHTH + 2.4; // a breath before it starts again

function hz(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** A music-box tine: a sine with two quieter partials that fade quickly. */
function tine(ac, dest, freq, t, ring, gain) {
  [
    [1, 1],
    [2, 0.22],
    [3, 0.06],
  ].forEach(([mult, g]) => {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain * g, t + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + ring / mult);
    osc.connect(amp).connect(dest);
    osc.start(t);
    osc.stop(t + ring / mult + 0.05);
  });
}

let master = null;
let timer = null;
let loopStart = 0;
let index = 0;
let waitingForGesture = false;

function schedule() {
  const ac = audio();
  if (!ac || !master) return;
  const horizon = ac.currentTime + 1.2;
  for (;;) {
    if (index >= EVENTS.length) {
      index = 0;
      loopStart += LOOP;
    }
    const e = EVENTS[index];
    const t = loopStart + e.time;
    if (t > horizon) break;
    if (t >= ac.currentTime - 0.05) tine(ac, master, e.freq, Math.max(t, ac.currentTime), e.ring, e.gain);
    index += 1;
  }
}

function start() {
  const ac = audio();
  if (!ac) return;
  if (ac.state === 'suspended') {
    // Browsers only allow sound after a click or key press; begin on the next one.
    if (!waitingForGesture) {
      waitingForGesture = true;
      const resume = () => {
        waitingForGesture = false;
        window.removeEventListener('pointerdown', resume);
        window.removeEventListener('keydown', resume);
        ac.resume().catch(() => {});
      };
      window.addEventListener('pointerdown', resume);
      window.addEventListener('keydown', resume);
    }
  }
  master = ac.createGain();
  master.gain.setValueAtTime(0.0001, ac.currentTime);
  master.gain.exponentialRampToValueAtTime(VOLUME, ac.currentTime + 1.5);
  master.connect(ac.destination);
  loopStart = ac.currentTime + 0.2;
  index = 0;
  schedule();
  timer = setInterval(schedule, 250);
}

function stop() {
  clearInterval(timer);
  timer = null;
  const ac = audio();
  const m = master;
  master = null;
  if (!ac || !m) return;
  m.gain.cancelScheduledValues(ac.currentTime);
  m.gain.setValueAtTime(Math.max(0.0001, m.gain.value), ac.currentTime);
  m.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.6);
  setTimeout(() => m.disconnect(), 800);
}

/** Starts or fades out the carol. Safe to call repeatedly. */
export function setMusicPlaying(on) {
  if (on && !master) start();
  else if (!on && master) stop();
}
