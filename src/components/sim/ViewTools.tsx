'use client';
import { useState, type ReactNode } from 'react';
import { VIEWS } from '@/scene/layout';
import { PLACES } from '@/scene/places';
import { useLang, useSettings, type Lighting, type PlaceId } from '@/store/settings';
import { useWorkshop } from '@/store/workshop';

const Item = ({ on, onClick, disabled, children }: { on?: boolean; onClick: () => void; disabled?: boolean; children: ReactNode }) => <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className="btn btn-sm justify-start text-left">{children}</button>;
const Group = ({ title, children }: { title: string; children: ReactNode }) => <section><h2 className="px-1 pb-1 text-xs font-semibold text-muted">{title}</h2><div className="grid grid-cols-2 gap-1">{children}</div></section>;

/** Camera presets, display modes and the look of the room. */
export function ViewTools({ walk, setWalk, full, toggleFull }: { walk: boolean; setWalk: (v: boolean) => void; full: boolean; toggleFull: () => void }) {
  const s = useWorkshop(); const { x, l } = useLang(); const v = useSettings();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-0 flex-col items-end gap-1.5" onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); } }}>
      <div className="flex gap-1.5">
        <button type="button" className="btn btn-sm" onClick={() => { setWalk(false); s.look(null); }}>{x('Reset view', 'Set semula paparan')}</button>
        <button type="button" className="btn btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{x('View tools', 'Alat paparan')}</button>
      </div>
      {open && (
        <div className="scroll-thin max-h-[min(34rem,calc(100dvh-16rem))] w-72 max-w-full space-y-3 overflow-y-auto rounded-md border border-line bg-panel p-2 shadow-lg" data-testid="view-tools">
          <Group title={x('Camera', 'Kamera')}>
            {VIEWS.map((q) => <Item key={q.id} on={s.focus.view === q.id} disabled={!!q.needs && !s.build.slots[q.needs]} onClick={() => { setWalk(false); s.view(q.id); }}>{l(q.name)}{q.key && <kbd className="ml-auto text-xs font-medium opacity-60">{q.key}</kbd>}</Item>)}
          </Group>
          <Group title={x('Display', 'Paparan')}>
            <Item on={s.exploded} onClick={() => s.set({ exploded: !s.exploded })}>{x('Exploded view', 'Paparan terurai')}</Item>
            <Item on={s.xray} onClick={() => s.set({ xray: !s.xray })}>{x('X-ray', 'Sinar-X')}</Item>
            <Item on={s.isolate} onClick={() => s.set({ isolate: !s.isolate })}>{x('Isolate selection', 'Asingkan pilihan')}</Item>
            <Item on={s.airflow} onClick={() => s.set({ airflow: !s.airflow })}>{x('Show airflow', 'Tunjuk aliran udara')}</Item>
            <Item on={walk} onClick={() => setWalk(!walk)}>{x('First person', 'Orang pertama')}</Item>
            <Item on={full} onClick={toggleFull}>{x('Full screen', 'Skrin penuh')}</Item>
          </Group>
          <Group title={x('Room', 'Bilik')}>
            {(Object.keys(PLACES) as PlaceId[]).map((id) => <Item key={id} on={v.place === id} onClick={() => v.set({ place: id })}>{l(PLACES[id].name)}</Item>)}
          </Group>
          <label className="flex items-center gap-3 px-1 text-sm"><span className="shrink-0">{x('Task lamp', 'Lampu kerja')}</span><input type="range" min={0} max={1} step={0.05} value={v.lamp} onChange={(e) => v.set({ lamp: Number(e.target.value) })} className="min-w-0 flex-1 accent-[var(--accent)]" /></label>
          <label className="flex items-center gap-3 px-1 text-sm"><span className="shrink-0">{x('Part lighting', 'Lampu bahagian')}</span><select className="field min-w-0 flex-1 py-1 text-sm" value={v.rgb} onChange={(e) => v.set({ rgb: e.target.value as Lighting })}><option value="off">{x('Off', 'Tutup')}</option><option value="white">{x('White', 'Putih')}</option><option value="spectrum">{x('Colour cycle', 'Kitaran warna')}</option></select></label>
        </div>
      )}
    </div>
  );
}
