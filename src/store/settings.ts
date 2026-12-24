'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { L, Lang } from '@/sim/types';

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
  volume: number;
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

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      lang: 'en', theme: 'dark', quality: 'auto', rgb: 'white', place: 'lab', lamp: 0.5, sensitivity: 1, volume: 0.6, muted: false, captions: true, motion: 'system',
      textScale: 1, highContrast: false, flat: false, advanced: false, ghosts: true,
      set: (patch) => set(patch),
    }),
    { name: 'pc-academy-settings', version: 1, skipHydration: true },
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
