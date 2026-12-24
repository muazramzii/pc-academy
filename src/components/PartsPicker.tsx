'use client';
import { byCategory, findPart, getPart } from '@/data/hardware';
import { checkCompatibility, estimatePeakWatts, worstStatus, type PartsList } from '@/sim/compat';
import type { Category, CompatibilityResult } from '@/sim/types';
import { useLang } from '@/store/settings';
import { CATEGORY_LABEL, specLine } from './sim/Inventory';
import { Mark, Meter, compatTone, useCompatLabel } from './ui';

type Single = 'cpu' | 'motherboard' | 'cooler' | 'gpu' | 'psu' | 'case';
const ORDER: (Single | 'ram' | 'storage')[] = ['cpu', 'motherboard', 'cooler', 'ram', 'gpu', 'storage', 'psu', 'case'];

/** Chooses a full parts list. Parts that would clash with the current choices say so before they are picked. */
export function PartsPicker({ parts, onChange, locked = [], hints = true, price }: { parts: PartsList; onChange: (p: PartsList) => void; locked?: Category[]; hints?: boolean; /** Price tag beside each name. */ price?: (id: string) => string }) {
  const { x, l } = useLang();
  const clash = (next: PartsList, c: Category) => hints && checkCompatibility(next).some((r) => r.status === 'incompatible' && r.parts.includes(c));
  const with_ = (c: string, id: string): PartsList => (c === 'ram' ? { ...parts, ram: id ? Array(Math.max(1, parts.ram.length || 2)).fill(id) : [] } : c === 'storage' ? { ...parts, storage: id ? [id, ...parts.storage.slice(1)] : [] } : { ...parts, [c]: id || undefined });
  return (
    <div className="divide-y divide-line border-y border-line">
      {ORDER.map((c) => {
        const value = c === 'ram' ? parts.ram[0] : c === 'storage' ? parts.storage[0] : parts[c]; const p = value ? getPart(value) : null; const fixed = locked.includes(c);
        return (
          <div key={c} className="grid items-center gap-x-6 gap-y-2 py-3.5 sm:grid-cols-[8.5rem_1fr]">
            <label htmlFor={`pick-${c}`} className="font-semibold">{l(CATEGORY_LABEL[c])}</label>
            <div>
              <div className="flex gap-2">
                <select id={`pick-${c}`} data-pick={c} className="field" value={value ?? ''} disabled={fixed} onChange={(e) => onChange(with_(c, e.target.value))}>
                  <option value="">{c === 'gpu' ? x('None, use integrated graphics', 'Tiada, guna grafik bersepadu') : x('Choose', 'Pilih')}</option>
                  {byCategory(c).map((o) => <option key={o.id} value={o.id}>{o.name}{price ? `, ${price(o.id)}` : ''}{clash(with_(c, o.id), c) ? x(' (does not fit)', ' (tidak sepadan)') : ''}</option>)}
                </select>
                {c === 'ram' && p && <select aria-label={x('Number of modules', 'Bilangan modul')} className="field w-24" value={parts.ram.length} disabled={fixed} onChange={(e) => onChange({ ...parts, ram: Array(Number(e.target.value)).fill(p.id) })}>{[1, 2, 4].map((n) => <option key={n} value={n}>× {n}</option>)}</select>}
              </div>
              {p && <p className="mt-1.5 text-sm text-muted">{specLine(p)}{fixed ? x('. Fixed for this task.', '. Ditetapkan untuk tugas ini.') : ''}</p>}
              {c === 'storage' && p && <div className="mt-2"><label className="sr-only" htmlFor="pick-storage-2">{x('Second drive', 'Pemacu kedua')}</label><select id="pick-storage-2" className="field" value={parts.storage[1] ?? ''} onChange={(e) => onChange({ ...parts, storage: [parts.storage[0], ...(e.target.value ? [e.target.value] : [])] })}><option value="">{x('No second drive', 'Tiada pemacu kedua')}</option>{byCategory('storage').map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const RANK = { incompatible: 0, firmware: 1, warning: 2, unverified: 3, info: 4, ok: 5 } as const;

export function CompatResults({ results }: { results: CompatibilityResult[] }) {
  const { x, l } = useLang(); const label = useCompatLabel(); const sorted = [...results].sort((a, b) => RANK[a.status] - RANK[b.status]); const bad = sorted.filter((r) => r.status !== 'ok'); const good = sorted.filter((r) => r.status === 'ok');
  const Item = ({ r }: { r: CompatibilityResult }) => <li className="flex gap-2.5 py-3" data-rule={r.rule} data-status={r.status}><Mark tone={compatTone[r.status]} /><div><p className="font-semibold">{l(r.title)}<span className="font-normal text-muted">, {label(r.status).toLowerCase()}</span></p><p className="mt-0.5 text-sm text-muted">{l(r.detail)}</p></div></li>;
  return (
    <div>
      {bad.length > 0 && <ul className="divide-y divide-line">{bad.map((r) => <Item key={r.rule} r={r} />)}</ul>}
      {good.length > 0 && <details className="border-t border-line" open={!bad.length}><summary className="py-3 font-semibold">{x(`${good.length} checks passed`, `${good.length} semakan lulus`)}</summary><ul className="divide-y divide-line">{good.map((r) => <Item key={r.rule} r={r} />)}</ul></details>}
    </div>
  );
}

/** Clearances drawn to scale: what the part needs against what the case or power supply offers. */
export function FitMeters({ parts }: { parts: PartsList }) {
  const { x } = useLang(); const box = findPart(parts.case, 'case'); const gpu = findPart(parts.gpu, 'gpu'); const cooler = findPart(parts.cooler, 'cooler'); const psu = findPart(parts.psu, 'psu'); const peak = estimatePeakWatts(parts);
  const rows = [
    box && gpu && { label: x('Graphics card length', 'Panjang kad grafik'), v: gpu.size.l, max: box.maxGpuMm, unit: 'mm' },
    box && cooler && cooler.type !== 'aio' && { label: x('Cooler height', 'Ketinggian penyejuk'), v: cooler.heightMm, max: box.maxCoolerMm, unit: 'mm' },
    box && psu && { label: x('Power supply length', 'Panjang bekalan kuasa'), v: psu.size.l, max: box.maxPsuMm, unit: 'mm' },
    psu && peak > 0 && { label: x('Estimated peak power', 'Anggaran kuasa puncak'), v: peak, max: psu.watts, unit: 'W' },
  ].filter((r) => !!r);
  if (!rows.length) return null;
  return <div className="space-y-4">{rows.map((r) => <Meter key={r.label} label={r.label} value={r.v} max={r.max} text={x(`${r.v} of ${r.max} ${r.unit}`, `${r.v} daripada ${r.max} ${r.unit}`)} tone={r.v > r.max ? 'err' : r.v > r.max * 0.9 ? 'warn' : 'ok'} />)}</div>;
}

export { worstStatus };
