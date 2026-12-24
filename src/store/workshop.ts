'use client';
import { create } from 'zustand';
import { applyAction, candidateSlots, type Action, type ActionResult } from '@/sim/assembly';
import { emptyBuild, isLive } from '@/sim/build';
import { evaluateBoot } from '@/sim/boot';
import { readBuild } from '@/sim/migrate';
import type { BootDevice, BootReport, BuildConfiguration, CableId, FaultId, L, SlotId } from '@/sim/types';
import { play, playBeepCode, startFan, stopFan } from '@/lib/sound';
import { getPart } from '@/data/hardware';
import type { ViewId } from '@/scene/views';
import { useProgress } from './progress';
import { prefersReducedMotion } from './settings';

export type Mode = 'demo' | 'guided' | 'free' | 'mission' | 'challenge';
export type Tone = 'ok' | 'info' | 'warn' | 'error';
export interface Selection { slot?: SlotId; cable?: CableId }
export interface Held { id: string; turns: number }
export type Place = 'bench' | 'case';

interface WorkshopState {
  mode: Mode;
  build: BuildConfiguration;
  past: BuildConfiguration[];
  future: BuildConfiguration[];
  held: Held | null;
  selected: Selection | null;
  /** Increments to ask the camera to move, even to the same place. */
  focus: { sel: Selection | null; place?: Place; view?: ViewId; n: number };
  report: BootReport | null;
  /** Index of the event now playing, or -1. */
  step: number;
  running: boolean;
  attempt: number;
  goodBoots: number;
  biosOpen: boolean;
  /** The setup program of a USB installer, or the first run of a new system, fills the monitor. */
  osOpen: boolean;
  /** `live` marks a refusal caused by power, so the view can offer to switch it off. */
  message: { text: L; tone: Tone; n: number; live?: boolean } | null;
  caption: L | null;
  stats: { mistakes: number; unsafe: number; correct: number };
  xray: boolean;
  exploded: boolean;
  isolate: boolean;
  airflow: boolean;
  /** Notified after every action. Used by the demo, guide and missions. */
  start: (mode: Mode, build?: BuildConfiguration) => void;
  act: (a: Action) => ActionResult;
  say: (text: L, tone?: Tone) => void;
  pickUp: (id: string) => void;
  drop: () => void;
  rotate: () => void;
  place: (slot: SlotId, place?: Place) => ActionResult | null;
  select: (sel: Selection | null, move?: boolean) => void;
  look: (sel: Selection | null, place?: Place) => void;
  /** Moves the camera to a preset. */
  view: (id: ViewId) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  load: (b: BuildConfiguration) => void;
  power: (opts?: { allowNoCooler?: boolean; bootOnce?: BootDevice }) => BootReport | null;
  shutDown: () => void;
  isolatePower: () => void;
  set: (p: Partial<Pick<WorkshopState, 'xray' | 'exploded' | 'isolate' | 'airflow' | 'biosOpen' | 'osOpen'>>) => void;
}

const SAVE_KEY = 'pc-academy-build';
let timers: ReturnType<typeof setTimeout>[] = [];
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
let counter = 0;

/** Starting rotation for a freshly picked part. CPUs and memory need to be aligned by the user. */
const startTurns = (id: string) => {
  const c = getPart(id).category;
  return c === 'cpu' ? 1 : c === 'ram' ? 2 : 0;
};

export const useWorkshop = create<WorkshopState>()((set, get) => ({
  mode: 'free', build: emptyBuild(), past: [], future: [], held: null, selected: null, focus: { sel: null, n: 0 },
  report: null, step: -1, running: false, attempt: 0, goodBoots: 0, biosOpen: false, osOpen: false, message: null, caption: null,
  stats: { mistakes: 0, unsafe: 0, correct: 0 }, xray: false, exploded: false, isolate: false, airflow: false,

  start: (mode, build) => {
    clearTimers(); stopFan();
    set({
      mode, build: build ?? emptyBuild(), past: [], future: [], held: null, selected: null, focus: { sel: null, n: ++counter },
      report: null, step: -1, running: false, attempt: 0, goodBoots: 0, biosOpen: false, osOpen: false, message: null, caption: null,
      stats: { mistakes: 0, unsafe: 0, correct: 0 }, xray: false, exploded: false, isolate: false, airflow: false,
    });
  },

  act: (a) => {
    const s = get();
    const r = applyAction(s.build, a, { powered: s.running, strict: s.mode === 'guided' || s.mode === 'demo' });
    const stats = {
      mistakes: s.stats.mistakes + (r.mistake ? 1 : 0),
      unsafe: s.stats.unsafe + (r.unsafe ? 1 : 0),
      correct: s.stats.correct + (r.ok && !r.mistake ? 1 : 0),
    };
    useProgress.getState().update((p) => ({
      mistakes: p.mistakes + (r.mistake ? 1 : 0), safetyViolations: p.safetyViolations + (r.unsafe ? 1 : 0),
      correctActions: p.correctActions + (r.ok && !r.mistake ? 1 : 0),
    }));
    set({
      stats, message: { text: r.message, tone: !r.ok ? 'error' : r.code === 'warning' ? 'warn' : 'ok', n: ++counter, live: !r.ok && (r.code === 'powered' || r.code === 'live') },
      ...(r.ok ? { build: r.build, past: [...s.past.slice(-60), s.build], future: [] } : {}),
    });
    if (r.ok) {
      play(a.type === 'tighten' ? 'turn' : a.type === 'dab' ? 'click' : a.type === 'secure' ? (a.slot === 'cpu' || a.slot.startsWith('dimm') ? 'snap' : 'screw')
        : a.type === 'connect' || a.type === 'replaceCable' ? 'snap'
          : a.type === 'sidePanel' || a.type === 'mount' ? 'panel' : 'click');
    } else play('error');
    if (r.ok && s.running && (a.type === 'disconnect' && a.cable === 'ac' || a.type === 'psuSwitch' && !a.on)) get().shutDown();
    else if (r.ok && s.running && a.type !== 'installOs' && a.type !== 'bios') {
      // Display changes take effect at once. The rest of the report keeps its original result.
      const now = evaluateBoot(r.build, { attempt: s.attempt });
      if (s.report && ['os', 'no-display', 'no-boot-device'].includes(s.report.outcome) && s.step >= s.report.events.length - 1) {
        set({ report: { ...now, events: s.report.events }, goodBoots: s.goodBoots + (now.outcome === 'os' && s.report.outcome !== 'os' ? 1 : 0) });
      }
    }
    return r;
  },

  say: (text, tone = 'info') => set({ message: { text, tone, n: ++counter } }),

  pickUp: (id) => {
    const { build, mode } = get();
    const { valid } = candidateSlots(build, id);
    const cat = getPart(id).category;
    const best = valid.find((s) => s === 'dimm2') ?? valid.find((s) => s === 'dimm4') ?? valid[0];
    set({ held: { id, turns: startTurns(id) }, selected: null, focus: { sel: best ? { slot: best } : null, place: cat === 'motherboard' ? (mode === 'demo' ? 'case' : 'bench') : undefined, n: ++counter } });
    play('click');
  },
  drop: () => set({ held: null }),
  rotate: () => { const h = get().held; if (h) { set({ held: { ...h, turns: (h.turns + 1) % 4 } }); play('click'); } },
  place: (slot, place) => {
    const { held, act } = get();
    if (!held) return null;
    const r = act({ type: 'install', slot, id: held.id, turns: held.turns, place });
    if (r.ok) set({ held: null, selected: { slot } });
    return r;
  },
  select: (selected, move = true) => set((s) => ({ selected, message: null, focus: move && selected ? { sel: selected, n: ++counter } : s.focus })),
  look: (sel, place) => set({ focus: { sel, place, n: ++counter } }),
  view: (view) => set({ focus: { sel: null, view, n: ++counter } }),

  undo: () => set((s) => {
    if (!s.past.length || s.running) return {};
    return { build: s.past.at(-1)!, past: s.past.slice(0, -1), future: [s.build, ...s.future], held: null };
  }),
  redo: () => set((s) => {
    if (!s.future.length || s.running) return {};
    return { build: s.future[0], future: s.future.slice(1), past: [...s.past, s.build], held: null };
  }),
  reset: () => get().start(get().mode),
  load: (build) => { const m = get().mode; get().start(m, build); },

  power: (opts) => {
    const s = get();
    if (s.running) return null;
    clearTimers();
    play('button');
    const attempt = s.attempt + 1;
    const report = evaluateBoot(s.build, { attempt, ...opts });
    const on = !['blocked', 'no-power', 'no-start'].includes(report.outcome);
    set({ report, attempt, running: on, step: 0, held: null, biosOpen: false, osOpen: false, message: null, caption: report.events[0]?.note ?? null });
    const speed = prefersReducedMotion() ? 0.35 : 1;
    if (report.outcome === 'blocked') play('error');
    report.events.forEach((e, i) => {
      timers.push(setTimeout(() => {
        set({ step: i, caption: e.note });
        if (e.fans === 'spin') startFan(); else stopFan();
        if (e.beep) playBeepCode(e.beep);
        if (i === report.events.length - 1) {
          if (report.outcome === 'thermal-shutdown') { stopFan(); play('error'); set({ running: false }); }
          if (report.outcome === 'os') {
            play('success');
            set((x) => ({ goodBoots: x.goodBoots + 1 }));
            useProgress.getState().update((p) => ({ boots: p.boots + 1, xp: p.xp + (p.boots === 0 ? 100 : 0) }));
          } else set({ goodBoots: 0 });
        }
      }, e.at * speed));
    });
    return report;
  },

  shutDown: () => {
    clearTimers(); stopFan();
    set({ running: false, step: -1, biosOpen: false, osOpen: false, caption: { en: 'The computer is off.', ms: 'Komputer dimatikan.' } });
  },
  isolatePower: () => {
    get().shutDown();
    if (isLive(get().build)) get().act({ type: 'psuSwitch', on: false });
    get().say({ en: 'The computer is off and isolated. You can work inside.', ms: 'Komputer dimatikan dan diasingkan. Anda boleh bekerja di dalam.' }, 'ok');
  },
  set: (p) => set(p),
}));

export function saveBuild(): boolean {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(useWorkshop.getState().build)); return true; } catch { return false; }
}
/** Reads the saved build. Damaged data is ignored rather than crashing the workshop. */
export function loadSavedBuild(): BuildConfiguration | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return readBuild(JSON.parse(raw));
  } catch { return null; }
}

export const currentEvent = (s: Pick<WorkshopState, 'report' | 'step'>) => (s.report && s.step >= 0 ? s.report.events[s.step] : null);
export const isSettled = (s: Pick<WorkshopState, 'report' | 'step'>) => !!s.report && s.step >= s.report.events.length - 1;
export type { FaultId };

if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') (window as unknown as { workshop: unknown }).workshop = useWorkshop;
