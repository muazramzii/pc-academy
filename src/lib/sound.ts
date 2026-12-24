'use client';
import { useSettings } from '@/store/settings';
import type { Sound } from '@/sim/sounds';

/*
 * Every sound is synthesised here with Web Audio, so there are no audio files to download, license or credit.
 * The audio context is created by the first sound, and the first sound always follows a click or a key press.
 * Each sound accompanies a message, a caption or a visible change. Nothing depends on hearing it.
 */
interface Desk { ac: AudioContext; effects: GainNode; ambient: GainNode }
let desk: Desk | null = null;
let fan: { gain: GainNode; tone: BiquadFilterNode; src: AudioBufferSourceNode; hum: OscillatorNode } | null = null;
let fanAt = 0;

const levels = () => { const s = useSettings.getState(); const m = s.muted ? 0 : s.volume; return { effects: m * s.effects, ambient: m * s.ambient }; };

function open(): Desk | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  if (!desk) {
    const ac = new AudioContext(); const bus = () => { const g = ac.createGain(); g.connect(ac.destination); return g; };
    desk = { ac, effects: bus(), ambient: bus() };
    const v = levels(); desk.effects.gain.value = v.effects; desk.ambient.gain.value = v.ambient;
    useSettings.subscribe(() => { const n = levels(); desk!.effects.gain.setTargetAtTime(n.effects, ac.currentTime, 0.04); desk!.ambient.gain.setTargetAtTime(n.ambient, ac.currentTime, 0.08); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) void ac.suspend(); else void ac.resume(); });
  }
  if (desk.ac.state === 'suspended' && !document.hidden) void desk.ac.resume();
  return desk;
}

let grain: AudioBuffer | null = null;
function noise(ac: AudioContext) {
  if (!grain) { grain = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = grain.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ac.createBufferSource(); src.buffer = grain; return src;
}

/** A short knock of filtered noise: plastic, metal or fabric, depending on its pitch and sharpness. */
function knock(d: Desk, freq: number, dur: number, vol: number, at = 0, q = 1.2, to = freq) {
  const t = d.ac.currentTime + at; const src = noise(d.ac); const f = d.ac.createBiquadFilter(); const g = d.ac.createGain();
  f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(d.effects); src.start(t, Math.random()); src.stop(t + dur + 0.02);
}
function tone(d: Desk, freq: number, dur: number, vol: number, at = 0, type: OscillatorType = 'sine', to = freq) {
  const t = d.ac.currentTime + at; const o = d.ac.createOscillator(); const g = d.ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur / 4)); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(d.effects); o.start(t); o.stop(t + dur + 0.02);
}
/** The body of a heavier part: a low, quickly falling note. */
const thud = (d: Desk, freq: number, vol: number, at = 0) => tone(d, freq, 0.09, vol, at, 'sine', freq * 0.55);

const PLAY: Record<Sound, (d: Desk) => void> = {
  select: (d) => knock(d, 2400, 0.025, 0.35),
  pick: (d) => knock(d, 900, 0.09, 0.3, 0, 0.8, 1500),
  place: (d) => { knock(d, 1300, 0.05, 0.6); thud(d, 160, 0.3); },
  lift: (d) => knock(d, 700, 0.12, 0.35, 0, 0.8, 1700),
  latch: (d) => { knock(d, 1800, 0.07, 0.35, 0, 5, 900); knock(d, 2600, 0.035, 0.8, 0.09, 2); thud(d, 210, 0.25, 0.09); },
  ram: (d) => { knock(d, 1500, 0.035, 0.8, 0, 2); knock(d, 2900, 0.03, 0.75, 0.075, 2.5); },
  gpu: (d) => { knock(d, 600, 0.16, 0.45, 0, 0.7, 1200); thud(d, 120, 0.45, 0.12); },
  pcie: (d) => { knock(d, 2100, 0.04, 0.9, 0, 3); thud(d, 180, 0.3); },
  screw: (d) => { for (let i = 0; i < 4; i++) knock(d, 3600 + i * 120, 0.03, 0.22, i * 0.075, 7); },
  tight: (d) => { for (let i = 0; i < 3; i++) knock(d, 3900, 0.03, 0.22, i * 0.075, 7); knock(d, 1100, 0.07, 0.55, 0.24, 3); },
  plug: (d) => { knock(d, 800, 0.06, 0.35, 0, 1, 1400); knock(d, 2300, 0.03, 0.8, 0.07, 2.5); },
  unplug: (d) => { knock(d, 2300, 0.03, 0.6, 0, 2.5); knock(d, 1400, 0.08, 0.35, 0.03, 1, 700); },
  cable: (d) => { knock(d, 1000, 0.14, 0.2, 0, 0.6, 2200); knock(d, 1800, 0.08, 0.15, 0.1, 0.8, 1100); },
  panel: (d) => { knock(d, 420, 0.24, 0.5, 0, 0.7, 700); thud(d, 95, 0.4, 0.2); },
  soft: (d) => knock(d, 500, 0.16, 0.22, 0, 0.6, 900),
  switch: (d) => { knock(d, 1500, 0.03, 0.9, 0, 1.6); thud(d, 240, 0.3); },
  power: (d) => { knock(d, 900, 0.04, 0.8); thud(d, 300, 0.25); knock(d, 1300, 0.03, 0.5, 0.11); },
  warn: (d) => { tone(d, 440, 0.12, 0.16, 0, 'triangle'); tone(d, 440, 0.12, 0.16, 0.18, 'triangle'); },
  error: (d) => { tone(d, 230, 0.14, 0.22, 0, 'triangle'); tone(d, 175, 0.2, 0.22, 0.15, 'triangle'); },
  complete: (d) => { tone(d, 523, 0.13, 0.16); tone(d, 659, 0.13, 0.16, 0.12); tone(d, 784, 0.28, 0.16, 0.24); },
};

export function play(name: Sound) { if (levels().effects === 0) return; const d = open(); if (d) PLAY[name](d); }

/** Fans run up when the computer starts and follow the simulated speed, 0 to 1, from then on. */
export function startFan(speed = 0.55) {
  const d = open(); if (!d || fan) return; const t = d.ac.currentTime;
  const src = noise(d.ac); src.loop = true; const f = d.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 120;
  const g = d.ac.createGain(); g.gain.value = 0.0001; const hum = d.ac.createOscillator(); hum.type = 'triangle'; hum.frequency.value = 40; const hg = d.ac.createGain(); hg.gain.value = 0.18;
  src.connect(f).connect(g); hum.connect(hg).connect(g); g.connect(d.ambient); src.start(t); hum.start(t);
  fan = { gain: g, tone: f, src, hum }; fanAt = -1; setFan(speed, 0.6);
}
export function setFan(speed: number, glide = 0.8) {
  if (!fan || !desk || Math.abs(speed - fanAt) < 0.02) return; const t = desk.ac.currentTime; const v = Math.min(1, Math.max(0.1, speed)); fanAt = speed;
  fan.gain.gain.setTargetAtTime(0.03 + 0.12 * v, t, glide); fan.tone.frequency.setTargetAtTime(180 + 620 * v, t, glide); fan.hum.frequency.setTargetAtTime(45 + 90 * v, t, glide);
}
export function stopFan() {
  if (!fan || !desk) return; const t = desk.ac.currentTime; const f = fan; fan = null;
  f.gain.gain.cancelScheduledValues(t); f.gain.gain.setTargetAtTime(0.0001, t, 0.45); f.tone.frequency.setTargetAtTime(90, t, 0.4); f.hum.frequency.setTargetAtTime(20, t, 0.4); f.src.stop(t + 2.4); f.hum.stop(t + 2.4);
}

/** The board speaker. A caption always says what the pattern means. */
export function playBeepCode(code: string) {
  if (levels().effects === 0) return; const d = open(); if (!d) return; const beep = (at: number, dur: number) => tone(d, 880, dur, 0.13, at, 'square');
  if (code === 'long-repeat') [0, 0.9, 1.8].forEach((t) => beep(t, 0.6)); else { beep(0, 0.6); [0.8, 1.05, 1.3].forEach((t) => beep(t, 0.12)); }
}
