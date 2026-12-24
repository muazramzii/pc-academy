'use client';
import Image from 'next/image';
import { useState } from 'react';
import { byCategory } from '@/data/hardware';
import { candidateSlots, availableCables } from '@/sim/assembly';
import { getConnector } from '@/sim/connectors';
import type { Category, HardwareComponent, L } from '@/sim/types';
import { useLang, useSettings } from '@/store/settings';
import { useWorkshop } from '@/store/workshop';
import { Mark } from '../ui';

export const CATEGORY_LABEL: Record<Category | 'cables', L> = {
  case: { en: 'Case', ms: 'Casis' }, motherboard: { en: 'Motherboard', ms: 'Papan induk' }, cpu: { en: 'CPU', ms: 'CPU' }, cooler: { en: 'Cooling', ms: 'Penyejukan' }, ram: { en: 'Memory', ms: 'Memori' },
  storage: { en: 'Storage', ms: 'Storan' }, psu: { en: 'Power supply', ms: 'Bekalan kuasa' }, gpu: { en: 'Graphics', ms: 'Grafik' }, fan: { en: 'Case fans', ms: 'Kipas casis' }, cables: { en: 'Cables', ms: 'Kabel' }, peripheral: { en: 'Peripherals', ms: 'Peranti' },
};

/** A small picture drawn from the 3D model. The name beside it says the same, so it has no text of its own. */
export function PartThumb({ id, className = '' }: { id: string; className?: string }) {
  const theme = useSettings((s) => s.theme);
  return <Image src={`/parts/${id}-${theme}.webp`} alt="" width={48} height={36} unoptimized className={`shrink-0 rounded-sm ${className}`} />;
}

export function specLine(p: HardwareComponent): string {
  switch (p.category) {
    case 'cpu': return `${p.socket}, ${p.cores}C/${p.threads}T, ${p.peakW} W`;
    case 'motherboard': return `${p.socket}, ${p.memory}, ${p.form}`;
    case 'ram': return `${p.gen}, ${p.gb} GB, ${p.mts} MT/s`;
    case 'gpu': return `${p.vramGb} GB, ${p.size.l} mm, ${p.peakW} W`;
    case 'storage': return `${p.form === 'M.2' ? 'M.2' : `${p.form}"`}, ${p.protocol === 'nvme' ? 'NVMe' : 'SATA'}, ${p.gb >= 1000 ? `${p.gb / 1000} TB` : `${p.gb} GB`}`;
    case 'psu': return `${p.watts} W, ${p.form}, EPS ×${p.eps}`;
    case 'cooler': return p.type === 'aio' ? `${p.radiatorMm} mm radiator, ${p.ratedW} W` : `${p.heightMm} mm, ${p.ratedW} W`;
    case 'case': return `${p.boards.join(', ')}, GPU ≤ ${p.maxGpuMm} mm`;
    case 'fan': return `${p.size.l} mm, ${p.rpm} rpm`;
    case 'peripheral': return p.inputs ? p.inputs.join(', ') : 'USB';
  }
}

const ORDER: (Category | 'cables')[] = ['case', 'motherboard', 'cpu', 'cooler', 'ram', 'storage', 'psu', 'gpu', 'fan', 'cables', 'peripheral'];

/** `only` limits the list to the parts a lesson step needs. */
export function Inventory({ only, onPick }: { only?: string[]; onPick?: () => void }) {
  const s = useWorkshop(); const { x, l } = useLang(); const b = s.build;
  const [open, setOpen] = useState<string>('case'); const [q, setQ] = useState('');
  const used = Object.values(b.slots).map((i) => i.id);
  const renderItem = (p: HardwareComponent) => {
    const { valid, invalid } = candidateSlots(b, p.id); const n = used.filter((id) => id === p.id).length;
    const clash = !valid.length && invalid.length > 0; const held = s.held?.id === p.id;
    return (
      <li key={p.id}>
        <button type="button" data-part={p.id} aria-pressed={held} disabled={s.running} onClick={() => { if (held) s.drop(); else { s.pickUp(p.id); onPick?.(); } }}
          className={`flex w-full items-start gap-2 rounded-sm px-2.5 py-2 text-left transition-colors disabled:opacity-50 ${held ? 'bg-text text-bg' : 'hover:bg-surface'}`}>
          <PartThumb id={p.id} className="mt-0.5" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{p.name}</span><span className={`block text-xs ${held ? 'opacity-80' : 'text-muted'}`}>{specLine(p)}</span>
            {clash && !held && <span className="block text-xs text-err">{x('Does not fit this build', 'Tidak muat dalam binaan ini')}</span>}</span>
          {n > 0 && <span className="shrink-0 text-xs font-semibold tabular-nums">{x(`${n} in use`, `${n} dipasang`)}</span>}
        </button>
      </li>
    );
  };
  if (only) return <ul className="space-y-0.5">{only.map((id) => renderItem(byId(id)))}</ul>;
  const query = q.trim().toLowerCase();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="p-3"><input type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder={x('Search parts', 'Cari bahagian')} aria-label={x('Search parts', 'Cari bahagian')} /></div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto pb-4">
        {ORDER.filter((c) => c !== 'cables' || s.mode !== 'mission').map((c) => {
          const label = l(CATEGORY_LABEL[c]);
          if (c === 'cables') {
            if (query) return null;
            const list = availableCables(b); const on = list.filter((id) => b.cables[id] === 'on').length;
            return (
              <Section key={c} title={label} side={list.length ? `${on}/${list.length}` : ''} open={open === c} toggle={() => setOpen(open === c ? '' : c)}>
                {list.length ? <ul>{list.map((id) => <li key={id}><button type="button" aria-pressed={s.selected?.cable === id} onClick={() => { s.select({ cable: id }); onPick?.(); }} className={`flex w-full items-start gap-2 rounded-sm px-2.5 py-1.5 text-left text-sm ${s.selected?.cable === id ? 'bg-text text-bg' : 'hover:bg-surface'}`}><Mark tone={(b.cables[id] ?? 'off') === 'off' ? 'muted' : b.cables[id] === 'on' || s.mode === 'mission' ? 'ok' : 'warn'} /><span>{l(getConnector(id).name)}</span></button></li>)}</ul>
                  : <p className="px-2.5 py-1 text-sm text-muted">{x('Install a motherboard and power supply in a case to see its cables.', 'Pasang papan induk dan bekalan kuasa dalam casis untuk melihat kabelnya.')}</p>}
              </Section>
            );
          }
          const items = byCategory(c).filter((p) => !query || `${p.name} ${specLine(p)}`.toLowerCase().includes(query));
          if (!items.length) return null;
          const n = items.filter((p) => used.includes(p.id)).length;
          return <Section key={c} title={label} side={n ? x('In use', 'Dipasang') : ''} open={!!query || open === c} toggle={() => setOpen(open === c ? '' : c)}><ul>{items.map(renderItem)}</ul></Section>;
        })}
      </div>
    </div>
  );
}

const byId = (id: string) => (['case', 'motherboard', 'cpu', 'cooler', 'ram', 'storage', 'psu', 'gpu', 'fan', 'peripheral'] as Category[]).flatMap(byCategory).find((p) => p.id === id)!;

function Section({ title, side, open, toggle, children }: { title: string; side: string; open: boolean; toggle: () => void; children: React.ReactNode }) {
  return (
    <div className="border-t border-line">
      <button type="button" aria-expanded={open} onClick={toggle} className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm font-semibold hover:bg-surface"><span>{title}</span><span className="flex items-center gap-2 font-medium text-muted">{side}<svg viewBox="0 0 12 12" className={`size-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m2 4 4 4 4-4" /></svg></span></button>
      {open && <div className="px-1.5 pb-2">{children}</div>}
    </div>
  );
}
