'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { hotspots, kindOf, kinds, type Field } from '@/data/explorer';
import { allHardware, findPart, getPart } from '@/data/hardware';
import { relatedCases, WITHOUT } from '@/data/related';
import type { HardwareComponent } from '@/sim/types';
import { boardLayout } from '@/scene/layout';
import { useHydrated, useLang, useSettings } from '@/store/settings';
import { PageHead, Segmented, Toggle } from './ui';
import { useSpecRows } from './sim/Panels';

const Loading = () => { const { x } = useLang(); return <p role="status" className="absolute inset-0 grid place-items-center text-sm text-muted">{x('Loading 3D models', 'Memuatkan model 3D')}</p>; };
const PartStage = dynamic(() => import('@/scene/PartStage'), { ssr: false, loading: Loading });
const InstallStage = dynamic(() => import('@/scene/PartStage').then((m) => m.InstallStage), { ssr: false, loading: Loading });
type Mode = 'inspect' | 'install' | 'compare';

/** Parts that can share a comparison table. */
const rivals = (id: string) => { const c = getPart(id).category; return allHardware.filter((p) => p.category === c && p.id !== id); };

const tierText = (p: HardwareComponent, x: (en: string, ms: string) => string) => `${{ entry: x('Entry level', 'Tahap permulaan'), mid: x('Mid-range', 'Tahap pertengahan'), high: x('High end', 'Tahap tinggi') }[p.tier]}, ${p.year}`;

export function Explorer() {
  const { x, l } = useLang(); const hydrated = useHydrated((s) => s.ready); const advanced = useSettings((s) => s.advanced); const setSettings = useSettings((s) => s.set);
  const [asked, setAsked] = useState(''); const [linked, setLinked] = useState(false);
  useEffect(() => { const read = () => setAsked(new URLSearchParams(location.search).get('part') ?? ''); read(); setLinked(true); window.addEventListener('popstate', read); return () => window.removeEventListener('popstate', read); }, []);
  const kind = kinds.find((k) => k.id === asked) ?? kindOf(asked) ?? kinds[0];
  const id = kind.parts.includes(asked) ? asked : kind.parts[0]; const part = getPart(id);
  const [mode, setMode] = useState<Mode>('inspect'); const [explode, setExplode] = useState(0); const [see, setSee] = useState(false); const [spin, setSpin] = useState(false);
  const [spot, setSpot] = useState<string | null>(null); const [reset, setReset] = useState(0); const [at, setAt] = useState(0); const [playing, setPlaying] = useState(false); const [other, setOther] = useState<string>('');
  const ready = hydrated && linked; const cases = relatedCases(part.category); const without = WITHOUT[part.category];
  const options = rivals(id); const rival = options.some((o) => o.id === other) ? other : options.find((o) => kind.parts.includes(o.id))?.id ?? options[0]?.id ?? '';
  const spots = useMemo(() => hotspots(part, (b) => boardLayout(findPart(b, 'motherboard')!) as never), [part]);
  const go = (next: string) => { setExplode(0); setSee(false); setSpot(null); setAt(0); setPlaying(false); setAsked(next); window.history.replaceState(null, '', `/explorer?part=${next}`); };
  const pick = (s: string | null) => { setSpot(s); const h = spots.find((q) => q.id === s); if (h?.inside) { setSee(part.category !== 'motherboard'); if (explode < 0.3 && part.category !== 'case') setExplode(0.7); } };
  useEffect(() => {
    if (!playing) return;
    const from = performance.now(); let raf = 0;
    const tick = (t: number) => { const k = Math.min(1, (t - from) / 2600); setAt(k * k * (3 - 2 * k)); if (k < 1) raf = requestAnimationFrame(tick); else setPlaying(false); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [playing]);
  const fans = part.category === 'gpu' || part.category === 'cooler' || part.category === 'fan' || part.category === 'psu';
  const flat = part.category === 'fan' || part.category === 'peripheral';
  const LABEL: Record<Field, string> = {
    what: x('What it is', 'Apakah ia'), does: x('What it does', 'Fungsinya'), why: x('Why it is needed', 'Mengapa ia diperlukan'), talks: x('How it communicates', 'Cara ia berkomunikasi'), where: x('Where it goes', 'Tempat pemasangan'),
    power: x('How it gets power', 'Cara ia menerima kuasa'), compat: x('What it must match', 'Apa yang mesti sepadan'), mistakes: x('Common mistakes', 'Kesilapan biasa'), fails: x('Signs of failure', 'Tanda kerosakan'),
    fix: x('How to troubleshoot it', 'Cara menyelesaikan masalah'), missing: x('When it is missing', 'Apabila ia tiada'), need: x('Mandatory or optional', 'Wajib atau pilihan'),
  };
  const GROUPS: { t: string; f: Field[] }[] = [
    { t: x('The basics', 'Asas'), f: ['what', 'does', 'why', 'need'] },
    { t: x('In the computer', 'Dalam komputer'), f: ['where', 'talks', 'power', 'compat'] },
    { t: x('When something goes wrong', 'Apabila berlaku masalah'), f: ['mistakes', 'fails', 'fix', 'missing'] },
  ];
  const fallback = <p className="absolute inset-0 grid place-items-center p-8 text-center text-muted">{x('3D is not available in this browser. The points of interest and all explanations are listed beside and below.', '3D tidak tersedia dalam pelayar ini. Semua titik penting dan penerangan disenaraikan di sebelah dan di bawah.')}</p>;
  const active = spots.find((s) => s.id === spot);
  return (
    <>
      <PageHead title={x('Hardware explorer', 'Peneroka perkakasan')}><p>{x('Turn each part around, take it apart, and see where it goes.', 'Putar setiap bahagian, leraikan, dan lihat tempat pemasangannya.')}</p></PageHead>
      <div className="wrap pb-24">
        <nav aria-label={x('Kinds of hardware', 'Jenis perkakasan')} className="scroll-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-4 lg:flex-wrap">
          {kinds.map((k) => <button key={k.id} type="button" data-kind={k.id} aria-pressed={k.id === kind.id} className="btn btn-sm btn-quiet shrink-0 whitespace-nowrap" onClick={() => go(k.parts[0])}>{l(k.name)}</button>)}
        </nav>
        <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <section aria-label={x('3D view', 'Paparan 3D')}>
            <div className="relative h-[58vh] min-h-80 overflow-hidden rounded-lg bg-panel" data-testid="explorer-stage" data-part={id} data-mode={mode}>
              {ready && mode === 'install' && <InstallStage key={id} id={id} at={at} className="absolute inset-0" fallback={fallback} label={x(`${part.name} moving into its place`, `${part.name} bergerak ke tempatnya`)} />}
              {ready && mode !== 'install' && <PartStage id={id} other={mode === 'compare' ? rival : null} explode={explode} see={see} spin={spin} spots={mode === 'inspect'} active={spot} onPick={pick} reset={reset} className="absolute inset-0" fallback={fallback}
                label={mode === 'compare' ? x(`${part.name} beside ${getPart(rival).name}, at the same scale`, `${part.name} di sebelah ${getPart(rival).name}, pada skala yang sama`) : x(`3D model of the ${part.name}. Drag to turn it, scroll to zoom.`, `Model 3D ${part.name}. Seret untuk memutar, tatal untuk zum.`)} />}
              <div className="absolute left-3 top-3 z-30"><Segmented small label={x('View', 'Paparan')} value={mode} onChange={(m) => { setMode(m); setSpot(null); setAt(0); if (m === 'install') setPlaying(true); }} options={[{ value: 'inspect', label: x('Inspect', 'Periksa') }, { value: 'install', label: x('Installation', 'Pemasangan') }, { value: 'compare', label: x('Compare', 'Banding') }]} /></div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
              {mode === 'install' ? (
                <>
                  <button type="button" className="btn btn-sm" onClick={() => { setAt(0); setPlaying(true); }}>{x('Play again', 'Main semula')}</button>
                  <label className="flex min-w-56 flex-1 items-center gap-3 text-sm"><span className="text-muted">{x('In hand', 'Di tangan')}</span><input type="range" min={0} max={1} step={0.01} value={at} onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)); }} aria-label={x('Position between hand and mounting point', 'Kedudukan antara tangan dan titik pemasangan')} className="flex-1 accent-accent" /><span className="text-muted">{x('In place', 'Di tempatnya')}</span></label>
                  <p className="w-full text-sm">{l(kind.text.where)}</p>
                </>
              ) : (
                <>
                  {!flat && <label className="flex min-w-52 flex-1 items-center gap-3 text-sm"><span>{x('Take apart', 'Leraikan')}</span><input type="range" min={0} max={1} step={0.01} value={explode} onChange={(e) => setExplode(Number(e.target.value))} data-testid="explode" className="flex-1 accent-accent" /></label>}
                  {!flat && part.category !== 'motherboard' && <button type="button" className="btn btn-sm" aria-pressed={see} onClick={() => setSee(!see)}>{x('See through', 'Lut sinar')}</button>}
                  {fans && <button type="button" className="btn btn-sm" aria-pressed={spin} onClick={() => setSpin(!spin)}>{x('Run the fan', 'Hidupkan kipas')}</button>}
                  <button type="button" className="btn btn-sm" onClick={() => { setExplode(0); setSee(false); setSpot(null); setReset((r) => r + 1); }}>{x('Reset view', 'Set semula paparan')}</button>
                </>
              )}
            </div>
          </section>
          <aside className="space-y-6">
            <div>
              <h2 className="text-2xl">{part.name}</h2>
              <p className="mt-1.5 text-muted">{tierText(part, x)}</p>
              {kind.parts.length > 1 && <label className="mt-4 block text-sm font-semibold">{x('Model', 'Model')}<select className="field mt-1 font-normal" value={id} data-testid="model" onChange={(e) => go(e.target.value)}>{kind.parts.map((p) => <option key={p} value={p}>{getPart(p).name}</option>)}</select></label>}
            </div>
            {mode === 'compare' ? <label className="block text-sm font-semibold">{x('Compare with', 'Banding dengan')}<select className="field mt-1 font-normal" value={rival} data-testid="rival" onChange={(e) => setOther(e.target.value)}>{options.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label> : (
              spots.length > 0 && mode === 'inspect' && (
                <div>
                  <h3 className="text-sm">{x('Points of interest', 'Titik penting')}</h3>
                  <ul className="mt-2 flex flex-wrap gap-1.5">{spots.map((s) => <li key={s.id}><button type="button" className="btn btn-sm" data-spot-list={s.id} aria-pressed={spot === s.id} onClick={() => pick(spot === s.id ? null : s.id)}>{l(s.name)}</button></li>)}</ul>
                  <p className="mt-3 min-h-16 text-sm" aria-live="polite">{active ? l(active.text) : <span className="text-muted">{x('Choose a point here or on the model.', 'Pilih satu titik di sini atau pada model.')}</span>}</p>
                </div>
              )
            )}
            {mode !== 'compare' && <Single id={id} advanced={advanced} />}
          </aside>
        </div>
        {mode === 'compare' && <Compare a={id} b={rival} advanced={advanced} />}
        <div className="mt-14 grid gap-x-12 gap-y-10 lg:grid-cols-3">
          {GROUPS.map((g) => (
            <section key={g.t}><h2 className="text-xl">{g.t}</h2>
              <dl className="mt-4 space-y-4">{g.f.map((f) => <div key={f} data-field={f}><dt className="text-sm font-semibold">{LABEL[f]}</dt><dd className="mt-0.5 text-muted">{l(kind.text[f])}{f === 'missing' && without && <> <Link href={`/bios?fault=${without}`} className="link" data-testid="without">{x('See it happen', 'Lihat ia berlaku')}</Link></>}</dd></div>)}</dl>
            </section>
          ))}
        </div>
        {cases.length > 0 && <section className="mt-14" data-testid="related"><h2 className="text-xl">{x('Repair cases with this part', 'Kes pembaikan dengan bahagian ini')}</h2><ul className="mt-4 grid gap-x-12 border-t border-line sm:grid-cols-2">{cases.map((c) => <li key={c.href} className="border-b border-line"><Link href={c.href} className="group block py-3.5"><span className="font-semibold group-hover:underline">{l(c.title)}</span><span className="mt-0.5 block text-sm text-muted">{l(c.quote)}</span></Link></li>)}</ul></section>}
        <div className="mt-12 grid gap-8 border-t border-line pt-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl"><Toggle checked={advanced} onChange={(v) => setSettings({ advanced: v })} label={x('Show technical details', 'Tunjuk butiran teknikal')} />{advanced && <p data-testid="advanced" className="mt-1">{l(kind.advanced)}</p>}</div>
          <Link href={`/academy/${kind.lesson}`} className="btn btn-primary">{x('Open the lesson', 'Buka pelajaran')}</Link>
        </div>
        <p className="mt-10 max-w-prose text-sm text-muted">{x('These are simplified models drawn for teaching. Product names are fictional and small details differ from any real product.', 'Ini ialah model ringkas yang dilukis untuk pengajaran. Nama produk adalah rekaan dan butiran kecil berbeza daripada mana-mana produk sebenar.')}</p>
      </div>
    </>
  );
}

function Single({ id, advanced }: { id: string; advanced: boolean }) {
  const { x } = useLang(); const rows = useSpecRows(id, advanced); const s = getPart(id).size;
  return (
    <div><h3 className="text-sm">{x('Specifications', 'Spesifikasi')}</h3>
      <dl className="mt-2 divide-y divide-line border-y border-line text-sm">{[...rows, [x('Dimensions', 'Dimensi'), `${s.l} × ${s.w} × ${s.h} mm`] as const].map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-1.5"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl></div>
  );
}

function Compare({ a, b, advanced }: { a: string; b: string; advanced: boolean }) {
  const { x } = useLang(); const ra = useSpecRows(a, advanced); const rb = useSpecRows(b, advanced); const A = getPart(a); const B = getPart(b);
  const keys = [...new Set([...ra, ...rb].map(([k]) => k))]; const val = (r: typeof ra, k: string) => r.find((q) => q[0] === k)?.[1] ?? x('Not applicable', 'Tidak berkaitan');
  return (
    <div className="scroll-thin relative mt-10 overflow-x-auto"><table className="w-full min-w-[36rem] text-left text-sm" data-testid="compare-table"><caption className="sr-only">{x('Side by side specifications', 'Spesifikasi sebelah-menyebelah')}</caption>
      <thead><tr className="border-b border-line"><th scope="col" className="w-1/4 py-2 font-normal text-muted">{x('Specification', 'Spesifikasi')}</th>{[A, B].map((p) => <th key={p.id} scope="col" className="py-2 pr-4 text-base font-semibold">{p.name}</th>)}</tr></thead>
      <tbody className="divide-y divide-line"><tr><th scope="row" className="py-2 font-normal text-muted">{x('Class and year', 'Kelas dan tahun')}</th><td className="py-2 pr-4">{tierText(A, x)}</td><td className="py-2 pr-4">{tierText(B, x)}</td></tr>
        {keys.map((k) => { const va = val(ra, k); const vb = val(rb, k); const same = String(va) === String(vb); return <tr key={k}><th scope="row" className="py-2 font-normal text-muted">{k}</th>{[va, vb].map((v, i) => <td key={i} className={`py-2 pr-4 ${same ? 'text-muted' : 'font-semibold'}`}>{v}</td>)}</tr>; })}</tbody>
    </table><p className="mt-2 text-sm text-muted">{x('Bold values differ. Both models are drawn at the same scale.', 'Nilai tebal adalah berbeza. Kedua-dua model dilukis pada skala yang sama.')}</p></div>
  );
}
