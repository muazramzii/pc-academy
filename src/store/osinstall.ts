'use client';
import { create } from 'zustand';
import { osReduce, osStart, type Disk, type OsAction, type OsPath, type OsState } from '@/sim/osinstall';

interface OsStore {
  state: OsState | null;
  begin: (path: OsPath, disks: Disk[], fixed?: boolean) => void;
  send: (a: OsAction) => void;
  clear: () => void;
}

/** The setup program that runs on the simulated monitor. */
export const useOs = create<OsStore>()((set) => ({
  state: null,
  begin: (path, disks, fixed) => set({ state: osStart(path, disks, fixed) }),
  send: (a) => set((s) => (s.state ? { state: osReduce(s.state, a) } : {})),
  clear: () => set({ state: null }),
}));
