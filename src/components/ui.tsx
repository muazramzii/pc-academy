'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { CompatStatus } from '@/sim/types';
import { useLang } from '@/store/settings';

type Tone = 'ok' | 'warn' | 'err' | 'info' | 'muted';
const TONE: Record<Tone, string> = { ok: 'text-ok', warn: 'text-warn', err: 'text-err', info: 'text-accent', muted: 'text-muted' };

/** Status marks differ in shape as well as colour. */
export function Mark({ tone, className = '' }: { tone: Tone; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`mt-[0.2em] size-4 shrink-0 ${TONE[tone]} ${className}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {tone === 'ok' && <><circle cx="8" cy="8" r="6.6" /><path d="M5.2 8.2 7.2 10.2 10.9 6" /></>}
      {tone === 'warn' && <><path d="M8 1.8 14.8 14H1.2Z" /><path d="M8 6.4v3.4M8 12v.01" /></>}
      {tone === 'err' && <><path d="M5.2 1.4h5.6l3.8 3.8v5.6l-3.8 3.8H5.2l-3.8-3.8V5.2Z" /><path d="m5.9 5.9 4.2 4.2m0-4.2-4.2 4.2" /></>}
      {tone === 'info' && <><rect x="1.6" y="1.6" width="12.8" height="12.8" rx="2" /><path d="M8 7.4v3.8M8 4.8v.01" /></>}
      {tone === 'muted' && <circle cx="8" cy="8" r="6.6" strokeDasharray="2.6 2.6" />}
    </svg>
  );
}

export const compatTone: Record<CompatStatus, Tone> = { ok: 'ok', warning: 'warn', firmware: 'warn', info: 'muted', unverified: 'info', incompatible: 'err' };
export function useCompatLabel() {
  const { x } = useLang();
  return (s: CompatStatus) => ({
    ok: x('Compatible', 'Serasi'), warning: x('Compatible with a warning', 'Serasi dengan amaran'), firmware: x('Needs a firmware update', 'Perlu kemas kini perisian tegar'),
    unverified: x('Unverified', 'Belum disahkan'),
    info: x('Needs more information', 'Perlu maklumat lanjut'), incompatible: x('Incompatible', 'Tidak serasi'),
  }[s]);
}

export function Segmented<T extends string>({ value, onChange, options, label, small }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; disabled?: boolean }[]; label: string; small?: boolean }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-0.5 rounded-md bg-surface p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" disabled={o.disabled} aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className={`rounded-sm font-semibold transition-colors disabled:opacity-40 ${small ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'} ${o.value === value ? 'bg-text text-bg' : 'text-muted hover:text-text'}`}>{o.label}</button>
      ))}
    </div>
  );
}

export function Tabs({ tabs, value, onChange, label }: { tabs: { id: string; label: string; count?: number; tone?: Tone }[]; value: string; onChange: (id: string) => void; label: string }) {
  const id = useId();
  return (
    <div role="tablist" aria-label={label} className="flex shrink-0 gap-1 overflow-x-auto overflow-y-hidden border-b border-line px-3" onKeyDown={(e) => {
      const i = tabs.findIndex((t) => t.id === value); const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; onChange(n.id); document.getElementById(`${id}-${n.id}`)?.focus(); }
    }}>
      {tabs.map((t) => (
        <button key={t.id} id={`${id}-${t.id}`} role="tab" type="button" aria-selected={t.id === value} tabIndex={t.id === value ? 0 : -1} onClick={() => onChange(t.id)}
          className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-2 py-2.5 text-sm font-semibold ${t.id === value ? 'border-text text-text' : 'border-transparent text-muted hover:text-text'}`}>
          {t.label}{t.count ? <span className={`tabular-nums ${TONE[t.tone ?? 'muted']}`}>{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Meter({ value, max = 100, tone = 'info', label, text }: { value: number; max?: number; tone?: Tone; label: string; text?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const bg = { ok: 'bg-ok', warn: 'bg-warn', err: 'bg-err', info: 'bg-accent', muted: 'bg-muted' }[tone];
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm"><span>{label}</span><span className="font-semibold tabular-nums">{text ?? `${Math.round(pct)}%`}</span></div>
      <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max} aria-valuetext={text} className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised"><div className={`h-full rounded-full transition-[width] duration-300 ${bg}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { x } = useLang();
  const id = useId();
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-labelledby={id}
      className={`m-auto max-h-[88dvh] w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-line bg-panel p-0 text-text backdrop:bg-black/60 ${wide ? 'max-w-4xl' : 'max-w-xl'}`}>
      {open && (
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3"><h2 id={id} className="text-lg">{title}</h2><button type="button" className="btn btn-sm" onClick={onClose}>{x('Close', 'Tutup')}</button></div>
          <div className="scroll-thin overflow-y-auto p-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}

export function PageHead({ title, children, aside }: { title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="wrap flex flex-wrap items-end justify-between gap-6 pb-8 pt-12 md:pt-16">
      <div className="max-w-2xl"><h1 className="text-4xl md:text-5xl">{title}</h1>{children && <div className="mt-4 text-lg text-muted">{children}</div>}</div>
      {aside}
    </header>
  );
}

export const Toggle = ({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) => (
  <label className="flex items-start justify-between gap-6 py-3"><span><span className="font-semibold">{label}</span>{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
    <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-6 w-11 shrink-0 appearance-none rounded-full bg-raised transition-colors before:block before:size-5 before:translate-x-0.5 before:translate-y-0.5 before:rounded-full before:bg-text before:transition-transform checked:bg-accent checked:before:translate-x-[1.35rem] checked:before:bg-on-accent" /></label>
);
