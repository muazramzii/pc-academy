'use client';
import { useEffect, useState } from 'react';
import { BOOT_STATE, EXPERIMENTS, NORMAL_PATH } from '@/data/bootStates';
import { faults } from '@/data/faults';
import { findPart, getPart } from '@/data/hardware';
import { readyBuild, type ReadyOptions } from '@/sim/build';
import { injectFault } from '@/sim/inject';
import type { BootState, FaultId } from '@/sim/types';
import { useHydrated, useLang } from '@/store/settings';
import { isSettled, useWorkshop } from '@/store/workshop';
import { DiagnosisPanel, SelectionPanel, useOutcomeLabel } from './sim/Panels';
import { PowerButton, Simulator } from './sim/Simulator';
import { Mark } from './ui';

const sata = { bay1: 'ssd-500' };
const BOARDS: { id: string; opts: Partial<ReadyOptions> }[] = [
  { id: 'aurora-b650', opts: {} },
  { id: 'aurora-b450m', opts: { cpu: 'kestrel-7-580x', ram: 'ddr4-16-3600' } },
  { id: 'summit-b760', opts: { cpu: 'meridian-i5-136k', ram: 'ddr4-16-3600' } },
  { id: 'summit-z790', opts: { cpu: 'meridian-i5-136k', cooler: 'breeze-aio-240' } },
  { id: 'summit-h610m', opts: { cpu: 'meridian-i3-121f', ram: 'ddr4-8-3200', cooler: 'breeze-stock-lga' } },
  { id: 'nova-z890', opts: { cpu: 'meridian-u5-245' } },
];

function buildFor(board: string, fault: FaultId | null) {
  const o = BOARDS.find((b) => b.id === board)!; const drives = fault === 'sata-data' || fault === 'sata-power' ? { storage: sata } : {};
  const b = readyBuild({ motherboard: board, ...o.opts, ...drives });
  return fault ? injectFault(b, fault) : b;
}

/** The same fault on different motherboards, one start-up state at a time. */
export function BiosLab() {
  const { x, l } = useLang(); const s = useWorkshop(); const ready = useHydrated((h) => h.ready); const label = useOutcomeLabel();
  const [board, setBoard] = useState('aurora-b650'); const [fault, setFault] = useState<FaultId | null>(null); const [tab, setTab] = useState('start');
  // Lessons link to one fault with ?fault=.
  useEffect(() => { const f = new URLSearchParams(location.search).get('fault') as FaultId | null; if (f && EXPERIMENTS.some((g) => g.ids.includes(f))) setFault(f); }, []);
  useEffect(() => { if (ready) useWorkshop.getState().start('free', buildFor(board, fault)); setTab('start'); }, [ready, board, fault]);
  useEffect(() => { if (s.selected) setTab('part'); }, [s.selected]);
  useEffect(() => { if (s.attempt > 0) setTab('start'); }, [s.attempt]);

  const mb = findPart(board, 'motherboard')!; const cpu = getPart(BOARDS.find((b) => b.id === board)!.opts.cpu ?? 'kestrel-5-760').id; const fw = (mb.firmwareFor[cpu] ?? 1) > 2;
  const r = s.report; const seen = r ? r.events.slice(0, s.step + 1) : []; const settled = isSettled(s);
  const debug = { leds: x('Four debug lights', 'Empat lampu nyahpepijat'), 'leds+code': x('Debug lights and a two-digit code', 'Lampu nyahpepijat dan kod dua digit'), none: x('No debug lights', 'Tiada lampu nyahpepijat') }[mb.profile.debug];
  const fansNote = { spin: x('Fans keep spinning when the CPU fails', 'Kipas terus berpusing apabila CPU gagal'), twitch: x('Fans twitch and stop when the CPU fails', 'Kipas bergerak seketika lalu berhenti apabila CPU gagal'), off: x('Fans stay still when the CPU fails', 'Kipas tidak bergerak apabila CPU gagal') }[mb.profile.fansOnCpuFail];
  // What happened, in order, then the steps that were never reached.
  const track = [...new Set([...seen.map((e) => e.state), ...NORMAL_PATH])];

  const left = (
    <div className="scroll-thin min-h-0 flex-1 space-y-5 overflow-y-auto p-3">
      <div><label className="block text-sm font-semibold" htmlFor="board">{x('Motherboard', 'Papan induk')}</label>
        <select id="board" className="field mt-1.5" value={board} onChange={(e) => { if (!fw || fault === 'cpu-firmware') setFault(null); setBoard(e.target.value); }}>{BOARDS.map((b) => <option key={b.id} value={b.id}>{getPart(b.id).name}</option>)}</select>
        <ul className="mt-2 space-y-0.5 text-xs text-muted"><li>{debug}</li><li>{mb.profile.speaker ? x('Has a beep speaker', 'Ada pembesar suara bip') : x('No beep speaker', 'Tiada pembesar suara bip')}</li><li>{fansNote}</li></ul></div>
      <fieldset><legend className="text-sm font-semibold">{x('What is wrong?', 'Apa yang rosak?')}</legend>
        <Radio on={!fault} onClick={() => setFault(null)} id="none" label={x('Nothing, a working computer', 'Tiada, komputer berfungsi')} />
        {EXPERIMENTS.map((g) => <div key={g.group.en} className="mt-3"><p className="text-xs text-muted">{l(g.group)}</p>{g.ids.filter((id) => id !== 'cpu-firmware' || fw).map((id) => <Radio key={id} id={id} on={fault === id} onClick={() => setFault(id)} label={l(faults[id].title)} />)}</div>)}
      </fieldset>
    </div>
  );
  const Step = ({ state }: { state: BootState }) => {
    const e = seen.findLast((q) => q.state === state); const now = seen.at(-1)?.state === state && s.running && !settled; const info = BOOT_STATE[state];
    return <li className="flex gap-2.5 py-1.5" data-state={state} data-status={e ? (e.ok ? 'ok' : 'fail') : 'waiting'} aria-current={now ? 'step' : undefined}><Mark tone={e ? (e.ok ? 'ok' : 'err') : 'muted'} /><div className="min-w-0"><p className={`font-semibold ${e ? '' : 'text-muted'}`}>{l(info.name)}</p><p className="text-sm text-muted">{e ? l(e.note) : l(info.about)}</p>{e && (e.led || e.code || e.beep) && <p className="mt-0.5 text-sm">{[e.led && x(`${e.led} light on`, `Lampu ${e.led} menyala`), e.code && x(`code ${e.code}`, `kod ${e.code}`), e.beep && (e.beep === 'long-repeat' ? x('long repeating beeps', 'bip panjang berulang') : x('one long and three short beeps', 'satu bip panjang dan tiga pendek'))].filter(Boolean).join(', ')}</p>}</div></li>;
  };
  const start = (
    <div className="space-y-4 p-4" data-testid="boot-track" data-outcome={settled ? r?.outcome : undefined}>
      <div><h2 className="text-2xl">{settled && r ? label(r.outcome) : x('Start-up sequence', 'Urutan permulaan')}</h2><p className="mt-2 text-sm text-muted">{fault ? l(faults[fault].title) : x('Working computer', 'Komputer berfungsi')}, {mb.name}</p></div>
      {!s.running && <PowerButton wide />}
      <ol className="divide-y divide-line border-y border-line">{track.map((q) => <Step key={q} state={q} />)}</ol>
      {s.running && settled && r!.biosAccessible && !s.biosOpen && <button type="button" className="btn btn-primary w-full" data-testid="enter-bios" onClick={() => s.set({ biosOpen: true })}>{x('Enter the BIOS', 'Masuk ke BIOS')}</button>}
      {settled && r && !r.biosAccessible && <p className="text-sm text-muted">{x('This start stopped before the BIOS became available.', 'Permulaan ini terhenti sebelum BIOS tersedia.')}</p>}
    </div>
  );
  return (
    <Simulator mode={x('BIOS and boot simulator', 'Simulator BIOS dan but')} exit="/" left={left} leftLabel={x('Experiment', 'Eksperimen')} tab={tab} onTab={setTab}
      tabs={[{ id: 'start', label: x('Start-up', 'Permulaan'), content: start }, { id: 'why', label: x('Explanation', 'Penerangan'), content: <DiagnosisPanel /> }, { id: 'part', label: x('Selection', 'Pilihan'), content: <SelectionPanel /> }]} />
  );
}

const Radio = ({ on, onClick, label, id }: { on: boolean; onClick: () => void; label: string; id: string }) => (
  <label className={`mt-0.5 flex cursor-pointer items-start gap-2.5 rounded-sm px-2 py-1.5 text-sm ${on ? 'bg-surface font-semibold' : 'hover:bg-surface'}`}><input type="radio" name="fault" value={id} checked={on} onChange={onClick} className="mt-1 accent-[var(--accent)]" />{label}</label>
);
