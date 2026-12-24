'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { stages } from '@/data/stages';
import { guidedStart } from '@/sim/guide';
import { readBuild } from '@/sim/migrate';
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
  persist((set) => ({ ...fresh(), set: (p) => set(p), clear: () => set(fresh()) }), {
    name: 'pc-academy-guide', version: 2, skipHydration: true,
    // Version 1 builds lack newer fields. Reading each build again fills them in and drops anything damaged.
    migrate: (old) => old as GuideState,
    merge: (saved, now) => {
      const s = (saved ?? {}) as Partial<GuideState>; const ids = stages.map((q) => q.id); const list = (v: unknown) => (Array.isArray(v) ? v.filter((q): q is string => typeof q === 'string') : []);
      const starts = Object.fromEntries(Object.entries(s.starts ?? {}).flatMap(([k, v]) => { const b = readBuild(v); return b && ids.includes(k) ? [[k, b]] : []; }));
      return { ...now, stage: ids.includes(s.stage ?? '') ? s.stage! : now.stage, build: readBuild(s.build) ?? now.build, answered: list(s.answered), done: list(s.done).filter((q) => ids.includes(q)), prepared: list(s.prepared).filter((q) => ids.includes(q)), starts };
    },
  }),
);
