'use client';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { L, Lang } from '@/sim/types';
import { guarded } from './storage';

export type Quality = 'low' | 'medium' | 'high' | 'ultra';
/** Rooms around the workbench. They change the look only. */
export type PlaceId = 'lab' | 'home' | 'repair';
/** Lighting of fans, memory and graphics cards. */
export type Lighting = 'off' | 'white' | 'spectrum';

interface Settings {
  lang: Lang;
  theme: 'dark' | 'light';
  /** 'auto' picks a level from the measured frame rate. */
  quality: Quality | 'auto';
  rgb: Lighting;
  place: PlaceId;
  /** Brightness of the task lamp, 0 to 1. */
  lamp: number;
  /** Speed of camera movement by hand, 0.4 to 2. */
  sensitivity: number;
  /** Master volume. The two below scale with it. */
  volume: number;
  effects: number;
  ambient: number;
  muted: boolean;
  captions: boolean;
  motion: 'system' | 'reduced' | 'full';
  textScale: number;
  highContrast: boolean;
  /** Use the 2D assembly view instead of 3D. */
  flat: boolean;
  advanced: boolean;
  ghosts: boolean;
  set: (patch: Partial<Omit<Settings, 'set'>>) => void;
}

type Values = Omit<Settings, 'set'>;
const DEFAULTS: Values = {
  lang: 'en', theme: 'dark', quality: 'auto', rgb: 'white', place: 'lab', lamp: 0.5, sensitivity: 1, volume: 0.6, effects: 1, ambient: 0.7, muted: false, captions: true, motion: 'system',
  textScale: 1, highContrast: false, flat: false, advanced: false, ghosts: true,
};
const CHOICES: { [K in keyof Values]?: readonly Values[K][] } = {
  lang: ['en', 'ms'], theme: ['dark', 'light'], quality: ['auto', 'low', 'medium', 'high', 'ultra'], rgb: ['off', 'white', 'spectrum'], place: ['lab', 'home', 'repair'], motion: ['system', 'reduced', 'full'], textScale: [0.9, 1, 1.15, 1.3],
};
/** Reads stored settings of any version. A missing or impossible value falls back to its default. */
export function readSettings(raw: unknown): Values {
  const out = { ...DEFAULTS } as Record<string, unknown>; if (!raw || typeof raw !== 'object') return DEFAULTS;
  for (const [k, d] of Object.entries(DEFAULTS)) {
    const v = (raw as Record<string, unknown>)[k]; const list = CHOICES[k as keyof Values] as readonly unknown[] | undefined;
    if (list ? list.includes(v) : typeof v === typeof d && (typeof v !== 'number' || (Number.isFinite(v) && v >= 0 && v <= 2))) out[k] = v;
  }
  return out as unknown as Values;
}

export const useSettings = create<Settings>()(
  persist(
    (set) => ({ ...DEFAULTS, set: (patch) => set(patch) }),
    { name: 'pc-academy-settings', version: 2, skipHydration: true, storage: createJSONStorage(() => guarded(false)), migrate: (raw) => readSettings(raw) as Settings, merge: (raw, now) => ({ ...now, ...(raw === undefined ? {} : readSettings(raw)) }) },
  ),
);

/** Text helpers bound to the current language. */
export function useLang() {
  const lang = useSettings((s) => s.lang);
  return {
    lang,
    /** Picks a translated value. */
    l: (v: L) => v[lang],
    /** Inline pair: English first, Bahasa Melayu second. */
    x: (en: string, ms: string) => (lang === 'ms' ? ms : en),
  };
}

export function prefersReducedMotion(): boolean {
  const m = useSettings.getState().motion;
  if (m !== 'system') return m === 'reduced';
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** True once saved settings have been read, so nothing expensive starts with the wrong preset. */
export const useHydrated = create<{ ready: boolean }>()(() => ({ ready: false }));
