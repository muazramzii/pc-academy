'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { guidedStart } from '@/sim/guide';
import type { BuildConfiguration } from '@/sim/types';

interface GuideState {
  /** Stage that is open. */
  stage: string;
  build: BuildConfiguration;
  /** Tasks finished that cannot be read from the build, as `stage/task`. */
  answered: string[];
  /** Stages the user finished. */
  done: string[];
  /** Stages prepared for the user so they could skip ahead. */
  prepared: string[];
  /** The build as it was when each stage was opened, for starting it again. */
  starts: Record<string, BuildConfiguration>;
  set: (p: Partial<Omit<GuideState, 'set' | 'clear'>>) => void;
  clear: () => void;
}

const fresh = () => ({ stage: 'prep', build: guidedStart(), answered: [], done: [], prepared: [], starts: {} });

export const useGuide = create<GuideState>()(
  persist((set) => ({ ...fresh(), set: (p) => set(p), clear: () => set(fresh()) }), { name: 'pc-academy-guide', version: 1, skipHydration: true }),
);
