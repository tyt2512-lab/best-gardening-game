// Sunpatch — audio.js
// One job: tiny synthesized sound effects. No audio files, no network.
// Every blip is a short WebAudio oscillator; if the browser refuses audio
// (headless, no gesture yet) every call quietly does nothing.

let ctx = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    muted = true;
    return null;
  }
}

function blip(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    muted = true;
  }
}

export const sfx = {
  plant() { blip(320, 0.12, 'sine', 0.12, 520); },
  water() { blip(700, 0.18, 'sine', 0.1, 260); },
  harvest() { blip(520, 0.1, 'triangle', 0.14, 780); setTimeout(() => blip(780, 0.12, 'triangle', 0.12, 1040), 70); },
  coin() { blip(880, 0.09, 'square', 0.07, 1320); },
  weed() { blip(180, 0.15, 'sawtooth', 0.08, 90); },
  error() { blip(160, 0.15, 'square', 0.07, 110); },
  day() { blip(440, 0.12, 'sine', 0.1, 660); setTimeout(() => blip(660, 0.15, 'sine', 0.1, 880), 90); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.2, 'triangle', 0.12), i * 110)); },
};
