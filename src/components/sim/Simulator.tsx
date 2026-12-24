'use client';
import Link from 'next/link';
import { useEffect, useState, type ReactNode, useSyncExternalStore } from 'react';
import { candidateSlots } from '@/sim/assembly';
import { observe, slotChoices } from '@/sim/observe';
import { VIEWS } from '@/scene/views';
import { useHydrated, useLang } from '@/store/settings';
import { loadSavedBuild, saveBuild, useWorkshop, type Selection } from '@/store/workshop';
import { SettingsForm } from '../SettingsForm';
import { Dialog, Tabs } from '../ui';
import { Viewport } from './Viewport';

export interface SideTab { id: string; label: string; content: ReactNode; count?: number; tone?: 'ok' | 'warn' | 'err' | 'info' | 'muted' }

export function Logo() {
  return <span className="flex items-center gap-2.5 font-bold tracking-tight"><svg viewBox="0 0 24 24" className="size-6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><rect x="8" y="8" width="8" height="8" fill="currentColor" /><path d="M7 21v2m5-2v2m5-2v2M7 1v2m5-2v2m5-2v2" stroke="currentColor" strokeWidth="2" /></svg>PC Academy</span>;
}

/** Frame shared by every simulator mode: header, parts, 3D view, details and tools. */
export function Simulator({ mode, progress, left, tabs, tab, onTab, exit, hint, heat, tray, toolbar = true, storage = false, leftLabel }: {
  mode: string; progress?: { value: number; label: string }; left?: ReactNode; tabs: SideTab[]; tab: string; onTab: (id: string) => void; exit: string;
  hint?: Selection | null; heat?: { cpu: number; gpu: number }; tray?: string[]; toolbar?: boolean; storage?: boolean; leftLabel?: string;
}) {
  const { x } = useLang(); const s = useWorkshop(); const ready = useHydrated((h) => h.ready);
  const [settings, setSettings] = useState(false); const [keys, setKeys] = useState(false); const [l, setL] = useState(true); const [r, setR] = useState(true); const [sheet, setSheet] = useState<'left' | 'right'>('right'); const [size, setSize] = useState<Size>('half'); const held = s.held?.id;
  const save = () => s.say(saveBuild() ? { en: 'Build saved in this browser.', ms: 'Binaan disimpan dalam pelayar ini.' } : { en: 'This browser blocked saving. Check its storage settings.', ms: 'Pelayar ini menyekat penyimpanan. Semak tetapan storannya.' }, 'info');
  const load = () => { const b = loadSavedBuild(); if (b) { s.load(b); s.say({ en: 'Saved build restored.', ms: 'Binaan tersimpan dipulihkan.' }); } else s.say({ en: 'There is no saved build in this browser yet.', ms: 'Belum ada binaan tersimpan dalam pelayar ini.' }, 'warn'); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input,select,textarea,dialog')) return;
      const st = useWorkshop.getState(); const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) st.redo(); else st.undo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); st.redo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === 'r' && st.held) st.rotate();
      else if (k === 'escape') { if (st.held) st.drop(); else st.select(null, false); }
      else if (k === 'enter' && st.held && !el.closest('button,a,[role=button]')) { const { valid, invalid } = candidateSlots(st.build, st.held.id); const best = valid.find((v) => v === 'dimm2') ?? valid.find((v) => v === 'dimm4') ?? valid[0] ?? invalid[0]; if (best) st.place(best); }
      else if (k === 'delete' && st.selected?.slot) st.act({ type: 'remove', slot: st.selected.slot });
      else if (k === 'p') { if (st.running) st.shutDown(); else st.power(); }
      else if (k === 'f' && st.selected) st.look(st.selected);
      else if (VIEWS.some((v) => v.key === k)) st.view(VIEWS.find((v) => v.key === k)!.id);
      else if (k === '0') st.look(null);
      else if (k === '?') setKeys(true);
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);

  const wide = useWide();
  useEffect(() => { setSheet('right'); }, [s.focus.n]);
  // The view gets the room while a part is being placed, and the sheet comes back afterwards.
  useEffect(() => { setSize(held ? 'low' : 'half'); }, [held]);
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  const Panel = <><Tabs label={x('Details', 'Butiran')} tabs={tabs} value={current.id} onChange={onTab} /><div role="tabpanel" className="scroll-thin min-h-0 flex-1 overflow-y-auto">{current.content}</div></>;
  return (
    <div className="relative flex h-dvh flex-col overflow-hidden" data-ready={ready}>
      <header className="flex h-14 shrink-0 items-center gap-3 max-lg:landscape:h-11 border-b border-line bg-panel px-3 md:px-4">
        <Link href="/" className="rounded-sm" aria-label={x('PC Academy home', 'Laman utama PC Academy')}><Logo /></Link>
        <h1 className="hidden border-l border-line pl-3 text-sm font-semibold tracking-normal text-muted sm:block">{mode}</h1>
        {progress && <div className="ml-2 hidden items-center gap-3 lg:flex"><div role="progressbar" aria-label={progress.label} aria-valuenow={Math.round(progress.value * 100)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-32 overflow-hidden rounded-full bg-raised"><div className="h-full bg-accent transition-[width]" style={{ width: `${progress.value * 100}%` }} /></div><span className="text-sm text-muted">{progress.label}</span></div>}
        <div className="ml-auto flex items-center gap-1.5">
          {storage && <><button type="button" className="btn btn-sm" onClick={save}>{x('Save', 'Simpan')}</button><button type="button" className="btn btn-sm hidden md:inline-flex" onClick={load}>{x('Load', 'Muat')}</button></>}
          <button type="button" className="btn btn-sm hidden md:inline-flex" onClick={() => setKeys(true)}>{x('Shortcuts', 'Pintasan')}</button>
          <button type="button" className="btn btn-sm" onClick={() => setSettings(true)}>{x('Settings', 'Tetapan')}</button>
          <Link className="btn btn-sm" href={exit}>{x('Exit', 'Keluar')}</Link>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 max-lg:portrait:flex-col">
        {wide && left && l && <aside aria-label={leftLabel ?? x('Parts', 'Bahagian')} className="hidden w-64 shrink-0 flex-col border-r border-line bg-panel lg:flex">{left}</aside>}
        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <Viewport hint={hint} heat={heat} tray={tray} className="min-h-0 flex-1" />
          {left && <button type="button" onClick={() => setL(!l)} aria-expanded={l} aria-label={l ? x('Hide the parts panel', 'Sembunyi panel bahagian') : x('Show the parts panel', 'Tunjuk panel bahagian')} className="absolute left-0 top-1/2 z-20 hidden h-14 w-5 -translate-y-1/2 place-items-center rounded-r-sm bg-surface hover:bg-raised lg:grid"><Chevron flip={!l} /></button>}
          <button type="button" onClick={() => setR(!r)} aria-expanded={r} aria-label={r ? x('Hide the details panel', 'Sembunyi panel butiran') : x('Show the details panel', 'Tunjuk panel butiran')} className="absolute right-0 top-1/2 z-20 hidden h-14 w-5 -translate-y-1/2 place-items-center rounded-l-sm bg-surface hover:bg-raised lg:grid"><Chevron flip={r} /></button>
          {toolbar && <Toolbar onInspect={() => onTab(tabs.some((t) => t.id === 'part') ? 'part' : current.id)} />}
        </main>
        {wide && r && <aside aria-label={x('Details', 'Butiran')} className="hidden w-[22.5rem] shrink-0 flex-col border-l border-line bg-panel lg:flex" data-testid="side">{Panel}</aside>}
        {!wide && <section aria-label={x('Details and parts', 'Butiran dan bahagian')} data-testid="sheet" data-size={size} className={`flex min-h-0 shrink-0 flex-col border-line bg-panel transition-[height,width] duration-200 portrait:border-t landscape:border-l lg:hidden ${SIZE[size]}`}>
          <div className="flex shrink-0 gap-1 p-2 landscape:flex-wrap">
            <button type="button" aria-pressed={size !== 'low' && sheet === 'right'} className="btn btn-sm flex-1" onClick={() => { setSheet('right'); if (size === 'low') setSize('half'); }}>{x('Details', 'Butiran')}</button>
            {left && <button type="button" aria-pressed={size !== 'low' && sheet === 'left'} className="btn btn-sm flex-1" onClick={() => { setSheet('left'); if (size === 'low') setSize('half'); }}>{leftLabel ?? x('Parts', 'Bahagian')}</button>}
            <button type="button" className="btn btn-sm btn-quiet px-3" disabled={size === 'tall'} aria-label={x('Make this panel larger', 'Besarkan panel ini')} onClick={() => setSize(size === 'low' ? 'half' : 'tall')}><Chevron turn="rotate-90 landscape:rotate-0" /></button>
            <button type="button" className="btn btn-sm btn-quiet px-3" disabled={size === 'low'} aria-label={x('Make this panel smaller', 'Kecilkan panel ini')} onClick={() => setSize(size === 'tall' ? 'half' : 'low')}><Chevron turn="-rotate-90 landscape:rotate-180" /></button>
          </div>
          {size !== 'low' && (left && sheet === 'left' ? <div className="flex min-h-0 flex-1 flex-col">{left}</div> : Panel)}
        </section>}
      </div>
      <Dialog open={settings} onClose={() => setSettings(false)} title={x('Settings', 'Tetapan')}><SettingsForm /></Dialog>
      <Dialog open={keys} onClose={() => setKeys(false)} title={x('Keyboard shortcuts', 'Pintasan papan kekunci')}>
        <dl className="divide-y divide-line">{[['R', x('Rotate the held part', 'Putar bahagian yang dipegang')], ['Enter', x('Install the held part in the best free position', 'Pasang bahagian pada kedudukan terbaik')], ['Esc', x('Put the part back, or clear the selection', 'Letak semula bahagian, atau kosongkan pilihan')], ['Delete', x('Remove the selected part', 'Tanggalkan bahagian yang dipilih')], ['P', x('Power on or off', 'Hidupkan atau matikan')], ['1 – 6', x('Look from the glass side, front, rear, cable side, top or corner', 'Lihat dari sisi kaca, hadapan, belakang, sisi kabel, atas atau sudut')], ['F', x('Move the camera to the selection', 'Gerakkan kamera ke pilihan')], ['0', x('Reset the camera', 'Set semula kamera')], ['Ctrl Z', x('Undo', 'Buat asal')], ['Ctrl Y', x('Redo', 'Buat semula')]].map(([k, v]) => <div key={k} className="flex items-center justify-between py-2.5"><dt><kbd className="rounded-sm bg-surface px-2 py-1 font-sans text-sm font-semibold">{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
      </Dialog>
    </div>
  );
}

type Size = 'low' | 'half' | 'tall';
/** Below the view in portrait, beside it in landscape. */
const SIZE: Record<Size, string> = { low: 'landscape:w-36', half: 'portrait:h-[42dvh] landscape:w-[21rem]', tall: 'portrait:h-[72dvh] landscape:w-[60%]' };

const LG = '(min-width: 64rem)';
const useWide = () => useSyncExternalStore((f) => { const m = matchMedia(LG); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia(LG).matches, () => true);

const Chevron = ({ flip, turn = '' }: { flip?: boolean; turn?: string }) => <svg viewBox="0 0 12 12" className={`size-3 ${flip ? 'rotate-180' : ''} ${turn}`} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8 2 4 6l4 4" /></svg>;

/** Tools act on the current selection or on the part in hand. */
export function Toolbar({ onInspect }: { onInspect: () => void }) {
  const s = useWorkshop(); const { x } = useLang(); const b = s.build; const sel = s.selected; const it = sel?.slot && b.slots[sel.slot];
  const cable = sel?.cable; const on = cable && (b.cables[cable] ?? 'off') !== 'off';
  const primary = sel?.slot ? slotChoices(b, sel.slot).find((c) => c.primary) : undefined;
  const none = x('Select an installed part first.', 'Pilih bahagian yang telah dipasang dahulu.'); const hold = x('Pick up a part first.', 'Ambil satu bahagian dahulu.'); const wire = x('Select a cable or connector first.', 'Pilih kabel atau penyambung dahulu.'); const busy = x('Shut the computer down first.', 'Matikan komputer dahulu.');
  /** `why` explains a tool that cannot be used now. */
  const T = [
    { id: 'select', name: x('Select', 'Pilih'), on: !s.held, run: () => { s.drop(); s.select(null, false); } },
    { id: 'move', name: x('Move', 'Alih'), why: !it ? none : s.running ? busy : '', on: !!s.held, run: () => { const id = it!.id; const r = s.act({ type: 'remove', slot: sel!.slot! }); if (r.ok) s.pickUp(id); } },
    { id: 'rotate', name: x('Rotate', 'Putar'), why: s.held ? '' : hold, run: s.rotate },
    { id: 'install', name: x('Install', 'Pasang'), why: s.held || primary ? '' : hold, run: () => { if (s.held) { const { valid, invalid } = candidateSlots(b, s.held.id); const best = valid.find((v) => v === 'dimm2') ?? valid.find((v) => v === 'dimm4') ?? valid[0] ?? invalid[0]; if (best) s.place(best); } else if (primary) s.act(primary.action); } },
    { id: 'remove', name: x('Remove', 'Tanggal'), why: it ? '' : none, run: () => s.act({ type: 'remove', slot: sel!.slot! }) },
    { id: 'connect', name: x('Connect', 'Sambung'), why: !cable ? wire : on ? x('This cable is already connected.', 'Kabel ini sudah disambung.') : '', run: () => { s.act({ type: 'connect', cable: cable! }); } },
    { id: 'disconnect', name: x('Disconnect', 'Cabut'), why: !cable ? wire : !on ? x('This cable is not connected.', 'Kabel ini belum disambung.') : '', run: () => s.act({ type: 'disconnect', cable: cable! }) },
    { id: 'inspect', name: x('Inspect', 'Periksa'), why: sel ? '' : x('Select a part or a cable first.', 'Pilih bahagian atau kabel dahulu.'), run: () => { s.look(sel); s.say(observe(b, sel!)); onInspect(); } },
    { id: 'undo', name: x('Undo', 'Buat asal'), why: s.running ? busy : s.past.length ? '' : x('There is nothing to undo yet.', 'Belum ada tindakan untuk dibuat asal.'), run: s.undo },
    { id: 'redo', name: x('Redo', 'Semula'), why: s.running ? busy : s.future.length ? '' : x('There is nothing to redo.', 'Tiada tindakan untuk dibuat semula.'), run: s.redo },
  ];
  return (
    <div role="toolbar" aria-label={x('Tools', 'Alat')} className="flex shrink-0 items-center gap-2 border-t border-line bg-panel px-2 py-2">
      {/* The tools scroll on a narrow screen. The power button always stays in view. */}
      <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">{T.map((t) => <button key={t.id} type="button" data-tool={t.id} aria-disabled={!!t.why} title={t.why || undefined} aria-pressed={t.on || undefined} onClick={() => { if (t.why) s.say({ en: t.why, ms: t.why }); else t.run(); }} className={`btn btn-sm btn-quiet shrink-0 px-2.5 ${t.why ? 'opacity-45' : ''}`}>{t.name}</button>)}</div>
      <PowerButton />
    </div>
  );
}

export function PowerButton({ className = '', wide }: { className?: string; wide?: boolean }) {
  const s = useWorkshop(); const { x } = useLang();
  return <button type="button" data-tool="power" onClick={() => (s.running ? s.shutDown() : s.power())} className={`btn shrink-0 ${s.running ? '' : 'btn-primary'} ${wide ? 'w-full' : 'btn-sm'} ${className}`}><svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M8 1.8v5.4M4.4 4.1a5.4 5.4 0 1 0 7.2 0" /></svg>{s.running ? x('Shut down', 'Matikan') : x('Power on', 'Hidupkan')}</button>;
}
