'use client';
import { useEffect, type ReactNode } from 'react';
import { replayEarlyInput } from '@/lib/earlyInput';
import { useProgress } from '@/store/progress';
import { useHydrated, useLang, useSettings } from '@/store/settings';

/** Reads saved data, then keeps the page's language, theme and accessibility settings in step. */
export function Providers({ children }: { children: ReactNode }) {
  const s = useSettings();
  const ready = useHydrated((h) => h.ready);
  useEffect(() => {
    void useSettings.persist.rehydrate(); void useProgress.persist.rehydrate();
    useHydrated.setState({ ready: true });
    replayEarlyInput();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const h = document.documentElement;
    h.lang = s.lang; h.dataset.theme = s.theme; h.dataset.contrast = s.highContrast ? 'high' : 'normal'; h.dataset.motion = s.motion;
    h.style.setProperty('--text-scale', String(s.textScale));
  }, [ready, s.lang, s.theme, s.highContrast, s.motion, s.textScale]);
  return <>{children}<Toasts /></>;
}

function Toasts() {
  const { l, x } = useLang();
  const toast = useProgress((p) => p.toasts[0]); const dismiss = useProgress((p) => p.dismissToast);
  useEffect(() => { if (!toast) return; const t = setTimeout(dismiss, 5200); return () => clearTimeout(t); }, [toast, dismiss]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-16 z-[60] lg:top-1 flex justify-center px-4">
      {toast && <div className="pointer-events-auto flex items-center gap-4 rounded-md border border-line bg-raised px-4 py-1.5 shadow-2xl"><div><p className="text-sm text-muted">{x('Achievement earned', 'Pencapaian diperoleh')}</p><p className="font-semibold">{l(toast.title)}</p></div><button type="button" className="btn btn-sm" onClick={dismiss}>{x('Dismiss', 'Tutup')}</button></div>}
    </div>
  );
}
