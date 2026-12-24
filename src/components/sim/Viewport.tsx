'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { getPart } from '@/data/hardware';
import { candidateSlots } from '@/sim/assembly';
import { getAttachment, getConnector } from '@/sim/connectors';
import { useHydrated, useLang, useSettings } from '@/store/settings';
import { currentEvent, isSettled, useWorkshop, type Selection } from '@/store/workshop';
import { Mark, Segmented } from '../ui';
import { BiosScreen } from './Bios';
import { FlatView } from './FlatView';

const Scene = dynamic(() => import('./SceneMount'), { ssr: false });

const LED_NAME = { CPU: 'CPU', DRAM: 'DRAM', VGA: 'VGA', BOOT: 'BOOT' } as const;

const View = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) => <button type="button" aria-pressed={on} onClick={onClick} className="btn btn-sm justify-start">{children}</button>;

export function Viewport({ hint, heat, tray, className = '' }: { hint?: Selection | null; heat?: { cpu: number; gpu: number }; tray?: string[]; className?: string }) {
  const s = useWorkshop(); const { x, l } = useLang();
  const flat = useSettings((v) => v.flat); const setSettings = useSettings((v) => v.set); const captions = useSettings((v) => v.captions);
  const ready = useHydrated((h) => h.ready);
  const host = useRef<HTMLDivElement>(null); const [walk, setWalk] = useState(false); const [full, setFull] = useState(false); const [tools, setTools] = useState(false);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  const ev = currentEvent(s); const sel = s.selected;
  const selName = sel?.cable ? l(getConnector(sel.cable).name) : sel?.slot ? (s.build.slots[sel.slot] ? getPart(s.build.slots[sel.slot]!.id).name : l(getAttachment(sel.slot).label)) : null;
  const tone = { ok: 'ok', info: 'info', warn: 'warn', error: 'err' } as const;
  return (
    <div ref={host} className={`relative isolate flex min-h-0 flex-col overflow-hidden bg-bg ${className}`}>
      <div className="relative min-h-0 flex-1">
        {!ready ? <p className="grid h-full place-items-center text-sm text-muted" role="status">{x('Preparing the workbench', 'Menyediakan meja kerja')}</p>
          : flat ? <FlatView hint={hint} /> : <Scene hint={hint} heat={heat} walk={walk} tray={tray} />}
        {s.biosOpen && <BiosScreen onClose={() => s.set({ biosOpen: false })} />}

        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between gap-3">
          <div className="pointer-events-auto"><Segmented small label={x('View', 'Paparan')} value={flat ? '2d' : '3d'} onChange={(v) => setSettings({ flat: v === '2d' })} options={[{ value: '3d', label: '3D' }, { value: '2d', label: x('2D list', 'Senarai 2D') }]} /></div>
          {!flat && (
            <div className="pointer-events-auto flex flex-col items-end gap-1.5">
              <div className="flex gap-1.5">
                <button type="button" className="btn btn-sm" onClick={() => { setWalk(false); s.look(null); }}>{x('Reset view', 'Set semula paparan')}</button>
                <button type="button" className="btn btn-sm" aria-expanded={tools} onClick={() => setTools(!tools)}>{x('View tools', 'Alat paparan')}</button>
              </div>
              {tools && (
                <div className="flex w-44 flex-col gap-1 rounded-md border border-line bg-panel p-1.5">
                  <View on={s.exploded} onClick={() => s.set({ exploded: !s.exploded })}>{x('Exploded view', 'Paparan terurai')}</View>
                  <View on={s.xray} onClick={() => s.set({ xray: !s.xray })}>{x('X-ray', 'Sinar-X')}</View>
                  <View on={s.isolate} onClick={() => s.set({ isolate: !s.isolate })}>{x('Isolate selection', 'Asingkan pilihan')}</View>
                  <View on={s.airflow} onClick={() => s.set({ airflow: !s.airflow })}>{x('Show airflow', 'Tunjuk aliran udara')}</View>
                  <View on={walk} onClick={() => setWalk(!walk)}>{x('First person', 'Orang pertama')}</View>
                  <View on={full} onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void host.current?.requestFullscreen(); }}>{x('Full screen', 'Skrin penuh')}</View>
                </div>
              )}
            </div>
          )}
        </div>
        {walk && !flat && <p className="pointer-events-none absolute inset-x-0 top-14 z-20 text-center text-sm text-muted">{x('Drag to look. W A S D to move, Q and E for height.', 'Seret untuk melihat. W A S D untuk bergerak, Q dan E untuk ketinggian.')}</p>}
        {s.held && !flat && <HeldBar />}
      </div>

      <div className="z-20 flex min-h-12 items-start gap-3 border-t border-line bg-panel px-4 py-2.5 text-sm">
        <div className="flex min-w-0 flex-1 gap-2.5" aria-live="polite" role="status" data-testid="message">
          {s.message ? <><Mark tone={tone[s.message.tone]} /><p>{l(s.message.text)}{s.message.live && <button type="button" className="btn btn-sm ml-3" data-act="power-off" onClick={s.isolatePower}>{x('Switch it off', 'Matikan')}</button>}</p></> : <p className="text-muted">{selName ?? (flat ? x('Select a part, a cable or an empty position to see what you can do with it.', 'Pilih bahagian, kabel atau kedudukan kosong untuk melihat apa yang boleh dibuat.') : x('Drag to orbit, right-drag to pan, scroll to zoom. Select a part to inspect it.', 'Seret untuk memutar, seret kanan untuk menggeser, skrol untuk zum. Pilih bahagian untuk memeriksanya.'))}</p>}
        </div>
        {captions && s.caption && (s.running || s.report) && (
          <div className="hidden max-w-[45%] shrink-0 border-l border-line pl-3 sm:block" aria-live="polite" data-testid="caption">
            <p>{l(s.caption)}{ev?.beep ? ` ${ev.beep === 'long-repeat' ? x('Beeps: long, repeating.', 'Bip: panjang, berulang.') : x('Beeps: one long, three short.', 'Bip: satu panjang, tiga pendek.')}` : ''}</p>
            <p className="text-muted">
              {ev?.led ? x(`Debug light: ${LED_NAME[ev.led]}${ev.code ? `, code ${ev.code}` : ''}. `, `Lampu nyahpepijat: ${LED_NAME[ev.led]}${ev.code ? `, kod ${ev.code}` : ''}. `) : ''}
              {s.running ? (ev?.fans === 'spin' ? x('Fans running.', 'Kipas berpusing.') : ev?.fans === 'twitch' ? x('Fans twitched, then stopped.', 'Kipas bergerak seketika, lalu berhenti.') : x('Fans still.', 'Kipas tidak bergerak.')) : isSettled(s) ? x('Computer off.', 'Komputer mati.') : ''}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** Buttons for the part in hand. The same actions work by dragging and by keyboard. */
export function HeldBar({ inline }: { inline?: boolean }) {
  const s = useWorkshop(); const { x, l } = useLang();
  if (!s.held) return null;
  const { valid, invalid } = candidateSlots(s.build, s.held.id); const p = getPart(s.held.id);
  const deg = s.held.turns * 90;
  const onBench = p.category === 'motherboard';
  return (
    <div className={inline ? '' : 'pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center'} data-testid="held">
      <div className="pointer-events-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-md border border-line bg-panel p-2 pl-4">
        <p className="mr-2 text-sm"><span className="font-semibold">{p.name}</span> <span className="text-muted">{deg ? x(`turned ${deg}°`, `dipusing ${deg}°`) : x('not turned', 'tidak dipusing')}</span></p>
        <button type="button" className="btn btn-sm" onClick={s.rotate}>{x('Rotate', 'Putar')} <kbd className="text-xs font-medium opacity-70">R</kbd></button>
        {onBench ? <>
          {s.mode !== 'demo' && <button type="button" className="btn btn-sm btn-primary" onClick={() => s.place('motherboard', 'bench')}>{x('Place on the bench', 'Letak di atas meja')}</button>}
          {s.build.slots.case && <button type="button" className={`btn btn-sm ${s.mode === 'demo' ? 'btn-primary' : ''}`} onClick={() => s.place('motherboard', 'case')}>{x('Install in the case', 'Pasang dalam casis')}</button>}
        </> : valid.slice(0, 4).map((slot, i) => <button key={slot} type="button" className={`btn btn-sm ${i === (p.category === 'ram' ? Math.max(0, valid.findIndex((v) => v === 'dimm2' || v === 'dimm4')) : 0) ? 'btn-primary' : ''}`} onClick={() => s.place(slot)}>{x('Install in', 'Pasang di')} {l(getAttachment(slot).label)}</button>)}
        {!onBench && !valid.length && <button type="button" className="btn btn-sm" onClick={() => { const slot = invalid[0] ?? null; if (slot) s.place(slot); else s.say({ en: 'There is no free place for this part yet. Install what it attaches to first, or remove the part that is in its place.', ms: 'Belum ada tempat kosong untuk bahagian ini. Pasang tempat sambungannya dahulu, atau tanggalkan bahagian di tempatnya.' }, 'warn'); }}>{x('Why can’t it be installed?', 'Mengapa tidak boleh dipasang?')}</button>}
        <button type="button" className="btn btn-sm btn-quiet" onClick={s.drop}>{x('Put it back', 'Letak semula')}</button>
      </div>
    </div>
  );
}
