'use client';
import { useSettings } from '@/store/settings';

/*
 * Every sound is synthesised with Web Audio, so there are no audio files to license or download.
 * Each important sound also has a caption and a visual state. Nothing depends on hearing it.
 */
type Name = 'click' | 'turn' | 'screw' | 'snap' | 'panel' | 'fan' | 'beep-long' | 'beep-short' | 'error' | 'success' | 'button';

let ctx: AudioContext | null = null;
let fanNode: { gain: GainNode; stop: () => void } | null = null;

const level = () => { const s = useSettings.getState(); return s.muted ? 0 : s.volume; };
function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function noise(ac: AudioContext, seconds: number) {
  const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * seconds), ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  return src;
}

function burst(freq: number, dur: number, vol: number, at = 0, q = 1.2) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + at;
  const src = noise(ac, dur);
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol * level(), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t);
}

function tone(freq: number, dur: number, vol: number, at = 0, type: OscillatorType = 'sine') {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + at;
  const o = ac.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol * level(), t + 0.01);
  g.gain.setValueAtTime(vol * level(), t + Math.max(0.02, dur - 0.05));
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export function play(name: Name) {
  if (level() === 0) return;
  switch (name) {
    case 'click': burst(2600, 0.04, 0.7); break;
    case 'snap': burst(1700, 0.05, 0.9); burst(3200, 0.03, 0.6, 0.05); break;
    case 'screw': for (let i = 0; i < 5; i++) burst(4200, 0.03, 0.25, i * 0.07, 6); break;
    case 'turn': for (let i = 0; i < 3; i++) burst(3900, 0.03, 0.25, i * 0.06, 6); break;
    case 'panel': burst(420, 0.28, 0.6, 0, 0.7); break;
    case 'button': burst(900, 0.05, 0.8); break;
    case 'beep-long': tone(880, 0.6, 0.25, 0, 'square'); break;
    case 'beep-short': tone(880, 0.12, 0.25, 0, 'square'); break;
    case 'error': tone(230, 0.16, 0.3); tone(180, 0.22, 0.3, 0.17); break;
    case 'success': tone(523, 0.14, 0.22); tone(659, 0.14, 0.22, 0.13); tone(784, 0.26, 0.22, 0.26); break;
    case 'fan': startFan(); break;
  }
}

export function startFan() {
  const ac = audio(); if (!ac || fanNode) return;
  const src = noise(ac, 2); src.loop = true;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ac.createGain(); g.gain.value = 0.0001;
  g.gain.linearRampToValueAtTime(0.09 * level(), ac.currentTime + 1.4);
  src.connect(f).connect(g).connect(ac.destination);
  src.start();
  fanNode = { gain: g, stop: () => { g.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.9); src.stop(ac.currentTime + 1); } };
}
export function stopFan() { fanNode?.stop(); fanNode = null; }

export function playBeepCode(code: string) {
  if (level() === 0) return;
  if (code === 'long-repeat') [0, 0.9, 1.8].forEach((t) => tone(880, 0.6, 0.25, t, 'square'));
  else { tone(880, 0.6, 0.25, 0, 'square'); [0.8, 1.05, 1.3].forEach((t) => tone(880, 0.12, 0.25, t, 'square')); }
}
