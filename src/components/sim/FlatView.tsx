'use client';
import { getPart } from '@/data/hardware';
import { availableCables, candidateSlots } from '@/sim/assembly';
import { installStateOf } from '@/sim/build';
import { getAttachment, getConnector } from '@/sim/connectors';
import { dimmSlotsOf } from '@/sim/build';
import type { CableId, InstallState, L, SlotId } from '@/sim/types';
import { useLang } from '@/store/settings';
import { useWorkshop, type Selection } from '@/store/workshop';
import { Mark } from '../ui';
import { HeldBar } from './Viewport';

export const STATE_LABEL: Record<InstallState, L> = {
  available: { en: 'Empty', ms: 'Kosong' }, selected: { en: 'Selected', ms: 'Dipilih' }, inspected: { en: 'Being inspected', ms: 'Sedang diperiksa' }, positioned: { en: 'Positioned', ms: 'Diletakkan' },
  misaligned: { en: 'Misaligned', ms: 'Tidak sejajar' }, partial: { en: 'Not secured yet', ms: 'Belum dikemaskan' }, installed: { en: 'Installed', ms: 'Dipasang' }, secured: { en: 'Secured', ms: 'Dikemaskan' },
  connected: { en: 'Connected', ms: 'Disambung' }, disconnected: { en: 'Unplugged', ms: 'Dicabut' }, incompatible: { en: 'Incompatible', ms: 'Tidak serasi' }, faulty: { en: 'Faulty', ms: 'Rosak' },
};

/** The whole workbench as text and buttons. Works without WebGL, by keyboard, and with a screen reader. */
export function FlatView({ hint }: { hint?: Selection | null }) {
  const s = useWorkshop(); const { x, l } = useLang(); const b = s.build;
  const held = s.held ? candidateSlots(b, s.held.id) : null;
  const dimms = dimmSlotsOf(b);
  const groups: { title: string; slots: SlotId[] }[] = [
    { title: x('Case', 'Casis'), slots: ['case', 'psu', 'bay1', 'bay2', 'fanFront1', 'fanFront2', 'fanRear', 'fanTop'] },
    { title: x('Motherboard', 'Papan induk'), slots: ['motherboard', 'cpu', 'cooler', ...dimms, 'pcie1', 'm2_1', 'm2_2'] },
    { title: x('Desk', 'Meja'), slots: ['monitor', 'keyboard', 'mouse'] },
  ];
  // A mission never marks a part as good or bad here. The learner selects it and reads what is visible.
  const renderSlot = (slot: SlotId) => {
    const it = b.slots[slot]; const st = installStateOf(b, slot); const on = s.selected?.slot === slot; const fits = held?.valid.includes(slot); const clash = held?.invalid.includes(slot);
    return (
      <li key={slot}>
        <button type="button" aria-pressed={on} data-slot={slot} onClick={() => { if (s.held) s.place(slot); else s.select({ slot }); }}
          className={`flex w-full items-start gap-2.5 rounded-sm border px-3 py-2 text-left text-sm ${on ? 'border-accent' : fits ? 'border-ok' : clash ? 'border-err' : hint?.slot === slot ? 'border-warn' : 'border-line'} bg-panel hover:bg-surface`}>
          <Mark tone={!it ? 'muted' : s.mode === 'mission' ? 'info' : st === 'secured' || st === 'installed' ? 'ok' : 'warn'} />
          <span className="min-w-0"><span className="block font-semibold">{l(getAttachment(slot).label)}</span><span className="block text-muted">{it ? getPart(it.id).name : ''}{it && s.mode === 'mission' ? '' : `${it ? ', ' : ''}${l(STATE_LABEL[st])}`}{fits ? x('. The held part fits here.', '. Bahagian ini muat di sini.') : ''}{clash ? x('. The held part does not fit here.', '. Bahagian ini tidak muat di sini.') : ''}</span></span>
        </button>
      </li>
    );
  };
  const cables = availableCables(b);
  const renderCable = (id: CableId) => {
    const on = (b.cables[id] ?? 'off') !== 'off';
    return <li key={id}><button type="button" aria-pressed={s.selected?.cable === id} data-cable={id} onClick={() => s.select({ cable: id })} className={`flex w-full items-start gap-2.5 rounded-sm border px-3 py-2 text-left text-sm ${s.selected?.cable === id ? 'border-accent' : hint?.cable === id ? 'border-warn' : 'border-line'} bg-panel hover:bg-surface`}><Mark tone={on ? (s.mode === 'mission' ? 'info' : b.cables[id] === 'on' ? 'ok' : 'warn') : 'muted'} /><span><span className="block font-semibold">{l(getConnector(id).name)}</span><span className="text-muted">{on ? x('Plugged in', 'Dipalam') : x('Unplugged', 'Tidak dipalam')}</span></span></button></li>;
  };
  return (
    <div className="scroll-thin h-full overflow-y-auto px-4 pb-6 pt-14" data-testid="flat-view">
      {s.held && <div className="sticky top-0 z-10 mb-4"><HeldBar inline /></div>}
      <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-4">
        {groups.map((g) => <section key={g.title}><h3 className="mb-2 text-base">{g.title}</h3><ul className="space-y-1.5">{g.slots.map(renderSlot)}</ul></section>)}
        <section><h3 className="mb-2 text-base">{x('Cables', 'Kabel')}</h3>{cables.length ? <ul className="space-y-1.5">{cables.map(renderCable)}</ul> : <p className="text-sm text-muted">{x('Cables appear here once both ends have something to plug into.', 'Kabel muncul di sini apabila kedua-dua hujung ada tempat untuk dipalam.')}</p>}</section>
      </div>
    </div>
  );
}
