import { create } from 'zustand';
import type { StateStorage } from 'zustand/middleware';

/** Set when stored data could not be read, so that the page can say so. */
export const useStorageNotice = create<{ damaged: 'restored' | 'reset' | null; blocked: boolean }>()(() => ({ damaged: null, blocked: false }));

const usable = (text: string | null): boolean => {
  if (!text) return false;
  try { const v: unknown = JSON.parse(text); return !!v && typeof v === 'object' && typeof (v as { state?: unknown }).state === 'object' && (v as { state: unknown }).state !== null; } catch { return false; }
};

/**
 * Browser storage that survives damage. Each good read refreshes a backup copy. When the main copy cannot be read, it is
 * set aside under another name and the backup takes its place, so nothing is lost without a trace.
 */
export const guarded = (keepBackup: boolean): StateStorage => ({
  getItem: (name) => {
    let text: string | null;
    try { text = localStorage.getItem(name); } catch { useStorageNotice.setState({ blocked: true }); return null; }
    if (text === null) return null;
    try {
      if (usable(text)) { if (keepBackup) localStorage.setItem(`${name}-backup`, text); return text; }
      localStorage.setItem(`${name}-damaged`, text.slice(0, 200_000)); localStorage.removeItem(name);
      const spare = keepBackup ? localStorage.getItem(`${name}-backup`) : null; const ok = usable(spare);
      if (keepBackup) useStorageNotice.setState({ damaged: ok ? 'restored' : 'reset' });
      return ok ? spare : null;
    } catch { return null; }
  },
  setItem: (name, value) => { try { localStorage.setItem(name, value); } catch { useStorageNotice.setState({ blocked: true }); } },
  removeItem: (name) => { try { localStorage.removeItem(name); } catch { /* Storage is off, so there is nothing to remove. */ } },
});
