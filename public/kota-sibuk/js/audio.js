// Synthesised sound effects, siren/engine loops, background music and Indonesian narration.
import { G } from './core.js';

let ac = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;

export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = 0.0; musicBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applySettings();
  }
  if (ac.state === 'suspended') ac.resume();
}
export function applySettings() {
  if (!master) return;
  master.gain.value = G.save.sound ? 1 : 0;
  if (G.save.music) startMusic(); else stopMusic();
}

function env(g, t, a, peak, d, end = 0.0001) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(end, t + a + d);
}
function osc(type, f0, f1, dur, vol = 0.3, delay = 0, bus = sfxBus) {
  if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, 0.01, vol, dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, filterType, freq, delay = 0, q = 1) {
  if (!ac) return null;
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true;
  f.type = filterType; f.frequency.value = freq; f.Q.value = q;
  env(g, t, 0.02, vol, dur);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + dur + 0.05);
  return f;
}
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];

export function sfx(name, n = 0) {
  if (!ac) return;
  switch (name) {
    case 'tap': osc('sine', 520, 880, 0.12, 0.25); break;
    case 'pop': osc('sine', 380, 1300, 0.14, 0.3); break;
    case 'dig': noise(0.35, 0.5, 'lowpass', 500); osc('sine', 120, 60, 0.25, 0.4); break;
    case 'dump': noise(0.8, 0.45, 'lowpass', 900); break;
    case 'thud': osc('sine', 160, 50, 0.3, 0.6); noise(0.15, 0.3, 'lowpass', 300); break;
    case 'sizzle': noise(0.45, 0.25, 'highpass', 3000); break;
    case 'steam': noise(0.7, 0.3, 'bandpass', 1800, 0, 0.6); break;
    case 'honk': osc('square', 392, 392, 0.32, 0.12); osc('square', 494, 494, 0.32, 0.1); break;
    case 'honk2': osc('square', 330, 330, 0.18, 0.12); osc('square', 330, 330, 0.18, 0.12, 0.24); break;
    case 'count': osc('triangle', NOTES[n % NOTES.length], NOTES[n % NOTES.length], 0.35, 0.35); break;
    case 'win': [0, 2, 4, 5, 7].forEach((k, i) => osc('triangle', NOTES[k], NOTES[k], 0.3, 0.3, i * 0.11)); break;
    case 'star': [7, 8, 9].forEach((k, i) => osc('sine', NOTES[k], NOTES[k] * 1.01, 0.25, 0.2, i * 0.07)); break;
    case 'meow': {
      const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(900, t + 0.18); o.frequency.linearRampToValueAtTime(560, t + 0.55);
      f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1800, t + 0.2); f.frequency.linearRampToValueAtTime(1000, t + 0.55); f.Q.value = 4;
      env(g, t, 0.05, 0.35, 0.55); o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.7);
      break;
    }
    case 'quack': for (let i = 0; i < 2; i++) { const f = noise(0.12, 0.25, 'bandpass', 1100, i * 0.16, 3); osc('square', 280, 220, 0.12, 0.08, i * 0.16); void f; } break;
    case 'whistle': {
      const t = ac.currentTime, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = 2300; l.frequency.value = 28; lg.gain.value = 160;
      l.connect(lg); lg.connect(o.frequency); env(g, t, 0.02, 0.18, 0.45);
      o.connect(g); g.connect(sfxBus); o.start(t); l.start(t); o.stop(t + 0.5); l.stop(t + 0.5);
      break;
    }
    case 'bonk': osc('sine', 260, 90, 0.25, 0.45); break;
    case 'boing': osc('sine', 200, 700, 0.22, 0.3); break;
    case 'whoosh': noise(0.5, 0.3, 'bandpass', 900, 0, 0.8); break;
    case 'ladder': for (let i = 0; i < 5; i++) osc('square', 800 + i * 60, 800 + i * 60, 0.04, 0.05, i * 0.09); break;
    default: break;
  }
}

/** Looping siren. kind: 'fire' (nee-naw), 'ambulance' (hi-lo), 'police' (wail). Returns a stop function. */
export function siren(kind = 'fire', vol = 0.09) {
  if (!ac) return () => {};
  const t = ac.currentTime, o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
  o.type = kind === 'police' ? 'sawtooth' : 'triangle';
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
  if (kind === 'police') { o.frequency.value = 900; lfo.type = 'sine'; lfo.frequency.value = 0.9; lg.gain.value = 350; }
  else if (kind === 'ambulance') { o.frequency.value = 800; lfo.type = 'square'; lfo.frequency.value = 1.6; lg.gain.value = 140; }
  else { o.frequency.value = 760; lfo.type = 'square'; lfo.frequency.value = 1.1; lg.gain.value = 170; }
  lfo.connect(lg); lg.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.2);
  o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); lfo.start(t);
  return () => {
    const e = ac.currentTime;
    g.gain.cancelScheduledValues(e); g.gain.setValueAtTime(g.gain.value, e); g.gain.exponentialRampToValueAtTime(0.0001, e + 0.25);
    o.stop(e + 0.3); lfo.stop(e + 0.3);
  };
}

/** Engine rumble; returns {set(rpm 0..1), stop()} */
export function engine(vol = 0.07) {
  if (!ac) return { set() {}, stop() {} };
  const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
  o.type = 'sawtooth'; o.frequency.value = 55; f.type = 'lowpass'; f.frequency.value = 380;
  l.frequency.value = 9; lg.gain.value = 6; l.connect(lg); lg.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.3);
  o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); l.start(t);
  return {
    set(r) { const e = ac.currentTime; o.frequency.setTargetAtTime(50 + r * 50, e, 0.2); l.frequency.setTargetAtTime(8 + r * 10, e, 0.2); },
    stop() { const e = ac.currentTime; g.gain.setTargetAtTime(0.0001, e, 0.1); o.stop(e + 0.5); l.stop(e + 0.5); },
  };
}

/** Continuous water spray noise; returns stop(). */
export function spray() {
  if (!ac) return () => {};
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.5;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.08);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t);
  return () => { const e = ac.currentTime; g.gain.setTargetAtTime(0.0001, e, 0.06); s.stop(e + 0.4); };
}

// ---------- music ----------
let musicTimer = null, nextNote = 0, stepIdx = 0;
const MEL = [0, 2, 4, 2, 5, 4, 2, -1, 4, 5, 7, 5, 4, 2, 0, -1, 0, 2, 4, 5, 7, 9, 7, -1, 5, 4, 2, 4, 2, 0, 0, -1];
const BASS = [130.81, 130.81, 174.61, 196.0];
export function startMusic() {
  if (!ac || musicTimer) return;
  musicBus.gain.setTargetAtTime(0.11, ac.currentTime, 0.5);
  nextNote = ac.currentTime + 0.1; stepIdx = 0;
  const spb = 60 / 112 / 2;
  musicTimer = setInterval(() => {
    while (nextNote < ac.currentTime + 0.25) {
      const m = MEL[stepIdx % MEL.length];
      if (m >= 0) osc('triangle', NOTES[m], NOTES[m], spb * 0.9, 0.16, nextNote - ac.currentTime, musicBus);
      if (stepIdx % 4 === 0) { const b = BASS[Math.floor(stepIdx / 8) % BASS.length]; osc('sine', b, b, spb * 3, 0.25, nextNote - ac.currentTime, musicBus); }
      nextNote += spb; stepIdx++;
    }
  }, 60);
}
export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (musicBus) musicBus.gain.setTargetAtTime(0, ac.currentTime, 0.2);
}

// ---------- narration ----------
let voice = null;
function pickVoice() {
  const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  voice = vs.find((v) => /^id(-|_|$)/i.test(v.lang)) || vs.find((v) => /indones/i.test(v.name)) || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export function speak(text, lang = 'id-ID') {
  G.caption = { text, t: G.t };
  if (!G.save.sound || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = 0.92; u.pitch = 1.15;
    if (lang.startsWith('id') && voice) u.voice = voice;
    if (musicBus && G.save.music) {
      musicBus.gain.setTargetAtTime(0.04, ac.currentTime, 0.1);
      u.onend = () => { if (musicBus && G.save.music) musicBus.gain.setTargetAtTime(0.11, ac.currentTime, 0.4); };
    }
    speechSynthesis.speak(u);
  } catch (_) { /* speech is optional */ }
}
