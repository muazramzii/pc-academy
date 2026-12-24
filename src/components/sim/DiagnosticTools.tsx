'use client';
import { useState } from 'react';
import { getPart } from '@/data/hardware';
import { WORKLOAD_LABEL } from '@/data/workloads';
import { asNote, TOOLS, type Tool } from '@/sim/diagnostics';
import { connectors, getAttachment } from '@/sim/connectors';
import { observe } from '@/sim/observe';
import type { L, SlotId, ThermalState, WorkloadId } from '@/sim/types';
import { useLang } from '@/store/settings';
import { isSettled, useWorkshop, type Selection } from '@/store/workshop';

interface Props { thermal: ThermalState; onNote: (key: string, name: string, text: L) => void; load?: { run: (id: WorkloadId) => void; busy: boolean; ready: boolean; status: React.ReactNode } }

/** Virtual instruments. They read the simulated computer as it is now and leave the conclusion to the user. */
export function DiagnosticTools({ thermal, onNote, load }: Props) {
  const { x, l } = useLang(); const s = useWorkshop(); const b = s.build; const [open, setOpen] = useState<Tool['id'] | null>(null); const [look, setLook] = useState('');
  const tool = TOOLS.find((q) => q.id === open); const state = { b, report: s.report, settled: isSettled(s), running: s.running, thermal }; const out = tool?.read(state);
  const parts = (Object.keys(b.slots) as SlotId[]).filter((q) => b.slots[q]); const cables = connectors.filter((c) => c.id in b.cables || c.inCase);
  const sel: Selection | null = look ? (look.startsWith('c:') ? { cable: look.slice(2) as Selection['cable'] } : { slot: look.slice(2) as SlotId }) : null;
  const inspect = (v: string) => {
    setLook(v); if (!v) return; const q: Selection = v.startsWith('c:') ? { cable: v.slice(2) as Selection['cable'] } : { slot: v.slice(2) as SlotId };
    s.look(q); const name = q.cable ? l(connectors.find((c) => c.id === q.cable)!.name) : getPart(b.slots[q.slot!]!.id).name; onNote(q.cable ?? q.slot!, name, observe(b, q));
  };
  return (
    <div className="space-y-6 p-4" data-testid="tools">
      <p className="text-sm text-muted">{x('Each tool reads the computer as it is now. Compare the reading with the normal value, and decide what it means.', 'Setiap alat membaca keadaan komputer sekarang. Bandingkan bacaan dengan nilai biasa dan tentukan maksudnya.')}</p>
      <section><h3 className="text-base">{x('Look closely', 'Periksa dari dekat')}</h3>
        <div className="mt-2 grid gap-2">{([['tool-part', x('Part', 'Bahagian'), parts.map((q) => ({ v: `s:${q}`, n: `${l(getAttachment(q).label)}: ${getPart(b.slots[q]!.id).name}` }))], ['tool-cable', x('Connector', 'Penyambung'), cables.map((c) => ({ v: `c:${c.id}`, n: l(c.name) }))]] as [string, string, { v: string; n: string }[]][]).map(([id, name, list]) => (
          <div key={id}><label htmlFor={id} className="text-sm font-semibold">{name}</label><select id={id} className="field mt-1" value={list.some((q) => q.v === look) ? look : ''} onChange={(e) => inspect(e.target.value)}><option value="">{x('Choose one to inspect', 'Pilih satu untuk diperiksa')}</option>{list.map((q) => <option key={q.v} value={q.v}>{q.n}</option>)}</select></div>
        ))}</div>
        {sel && <p className="mt-2 text-sm" role="status" data-testid="inspected">{l(observe(b, sel))}</p>}
      </section>
      <section><h3 className="text-base">{x('Measure', 'Ukur')}</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">{TOOLS.map((q) => <button key={q.id} type="button" className="btn btn-sm" data-tool-id={q.id} aria-pressed={open === q.id} onClick={() => { setOpen(q.id); const r = q.read(state); if (Array.isArray(r)) onNote(`tool-${q.id}`, l(q.name), asNote(r)); }}>{l(q.name)}</button>)}</div>
        {tool && out && <div className="mt-3 rounded-md bg-surface p-3" data-testid="reading" aria-live="polite">
          <p className="text-sm font-semibold">{l(tool.name)}</p><p className="text-xs text-muted">{l(tool.about)}</p>
          {Array.isArray(out) ? <dl className="mt-2 divide-y divide-line text-sm">{out.map((r, i) => <div key={i} className="py-2"><div className={r.v.en.length > 26 ? '' : 'flex justify-between gap-3'}><dt className="text-muted">{l(r.k)}</dt><dd className="font-semibold tabular-nums">{l(r.v)}</dd></div>{r.normal && <p className="text-xs text-muted">{x('Normal:', 'Biasa:')} {l(r.normal)}</p>}</div>)}</dl> : <p className="mt-2 text-sm">{l(out)}</p>}
        </div>}
      </section>
      {load && <section><h3 className="text-base">{x('Stress the computer', 'Beri tekanan kepada komputer')}</h3>
        <p className="mt-1 text-sm text-muted">{load.ready ? x('Four simulated minutes at full load.', 'Empat minit simulasi pada beban penuh.') : x('Start the computer to the desktop first.', 'Hidupkan komputer hingga ke desktop dahulu.')}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{(['cpuStress', 'gpuStress'] as const).map((id) => <button key={id} type="button" className="btn btn-sm" data-stress={id} disabled={!load.ready || load.busy || (id === 'gpuStress' && !b.slots.pcie1)} onClick={() => load.run(id)}>{l(WORKLOAD_LABEL[id])}</button>)}</div>
        {load.status}
      </section>}
    </div>
  );
}
