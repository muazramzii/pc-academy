'use client';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { getPart } from '@/data/hardware';
import { priceOf, ringgit } from '@/data/prices';
import { WORKLOAD_LABEL } from '@/data/workloads';
import { getPurpose, PURPOSES, reviewBudget, spending, suggest, tradeoffs, upgrades, type PurposeId } from '@/sim/budget';
import { checkCompatibility, type PartsList } from '@/sim/compat';
import { buildFromParts } from '@/sim/parts';
import { estimatePerformance } from '@/sim/thermal';
import { useProgress } from '@/store/progress';
import { useLang } from '@/store/settings';
import { saveBuild, useWorkshop } from '@/store/workshop';
import { CompatResults, PartsPicker } from './PartsPicker';
import { CATEGORY_LABEL } from './sim/Inventory';
import { Mark, Meter, PageHead, compatTone, useCompatLabel } from './ui';

const first = getPurpose('gaming');

export function BudgetBuilder() {
  const { x, l } = useLang(); const label = useCompatLabel(); const router = useRouter();
  const [id, setId] = useState<PurposeId>(first.id); const [budget, setBudget] = useState(first.start); const [parts, setParts] = useState<PartsList>(() => suggest(first.id, first.start)!); const [none, setNone] = useState(false);
  const u = getPurpose(id); const v = reviewBudget(parts, id, budget); const results = useMemo(() => checkCompatibility(parts), [parts]); const rows = spending(parts);
  const next = useMemo(() => upgrades(parts, getPurpose(id)), [parts, id]); const costs = tradeoffs(parts, u); const biggest = Math.max(1, ...rows.map((r) => r.cost));
  const works = v.complete && v.status !== 'incompatible';
  const speed = useMemo(() => { if (!works) return []; const b = buildFromParts(parts); return getPurpose(id).loads.map((w) => ({ w, n: estimatePerformance(b, w).index })); }, [parts, id, works]);
  const plan = (p: PurposeId, money: number) => { const s = suggest(p, money); setNone(!s); if (s) setParts(s); };
  const choose = (p: PurposeId) => { const n = getPurpose(p); setId(p); setBudget(n.start); plan(p, n.start); };
  const open = () => { if (v.passed) useProgress.getState().mark('budget'); useWorkshop.getState().start('free', buildFromParts(parts)); saveBuild(); router.push('/workshop'); };
  return (
    <>
      <PageHead title={x('PC budget builder', 'Perancang bajet PC')}>{x('Pick a purpose and a budget in ringgit, then see where the money goes and what it buys.', 'Pilih kegunaan dan bajet dalam ringgit, kemudian lihat ke mana wang dibelanjakan dan apa yang diperoleh.')}</PageHead>
      <div className="wrap pb-24">
        <p className="flex max-w-3xl gap-2.5 rounded-md bg-panel p-3.5 text-sm" data-testid="price-note"><Mark tone="info" /><span>{x('These prices are invented for learning, like the part names. They are not real shop prices. Look up current prices before you buy anything.', 'Harga ini direka untuk pembelajaran, seperti nama bahagiannya. Ia bukan harga kedai sebenar. Semak harga semasa sebelum membeli apa-apa.')}</span></p>
        <div className="mt-8 grid gap-x-14 gap-y-6 lg:grid-cols-[1.1fr_1fr]">
          <fieldset><legend className="font-semibold">{x('What is it for?', 'Untuk kegunaan apa?')}</legend><div className="mt-3 flex flex-wrap gap-2">{PURPOSES.map((p) => <button key={p.id} type="button" className="btn btn-sm" data-purpose={p.id} aria-pressed={p.id === id} onClick={() => choose(p.id)}>{l(p.name)}</button>)}</div><p className="mt-3 text-muted">{l(u.about)}</p></fieldset>
          <div>
            <label htmlFor="budget" className="flex items-baseline justify-between gap-4 font-semibold">{x('Budget', 'Bajet')}<output className="text-2xl tabular-nums" htmlFor="budget" data-testid="budget-value">{ringgit(budget)}</output></label>
            <input id="budget" type="range" min={u.min} max={u.max} step={100} value={budget} aria-valuetext={ringgit(budget)} onChange={(e) => setBudget(Number(e.target.value))} className="mt-3 w-full accent-accent" />
            <div className="flex justify-between text-sm text-muted"><span>{ringgit(u.min)}</span><span>{ringgit(u.max)}</span></div>
            <button type="button" className="btn mt-3" data-testid="suggest" onClick={() => plan(id, budget)}>{x('Suggest parts for this budget', 'Cadangkan bahagian untuk bajet ini')}</button>
            {none && <p role="alert" className="mt-2 flex gap-2 text-sm"><Mark tone="warn" />{x('No complete computer fits this budget. Raise it a little and try again.', 'Tiada komputer lengkap yang muat dalam bajet ini. Naikkan sedikit dan cuba lagi.')}</p>}
          </div>
        </div>
        <div className="mt-10 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[1.1fr_1fr]">
          <section aria-labelledby="parts-title"><h2 id="parts-title" className="mb-4 text-2xl">{x('Parts', 'Bahagian')}</h2>
            <PartsPicker parts={parts} onChange={setParts} price={(p) => ringgit(priceOf(p))} />
            <p className="mt-3 text-sm text-muted">{x('Three case fans are included. Monitor, keyboard, mouse and operating system are not.', 'Termasuk tiga kipas casis. Tidak termasuk monitor, papan kekunci, tetikus dan sistem pengendalian.')}</p>
          </section>
          <section aria-labelledby="money-title" className="space-y-9" data-testid="budget" data-total={v.total} data-left={v.left} data-status={v.status}>
            <div role="status">
              <h2 id="money-title" className="text-2xl">{v.left >= 0 ? x(`${ringgit(v.total)}, with ${ringgit(v.left)} left`, `${ringgit(v.total)}, baki ${ringgit(v.left)}`) : x(`${ringgit(v.total)}, ${ringgit(-v.left)} over budget`, `${ringgit(v.total)}, lebih ${ringgit(-v.left)} daripada bajet`)}</h2>
              <p className="mt-2 flex gap-2"><Mark tone={v.complete ? compatTone[v.status] : 'muted'} />{v.complete ? label(v.status) : x('The list is not complete yet', 'Senarai belum lengkap')}</p>
            </div>
            <figure>
              <figcaption className="font-semibold">{x('Where does the money go?', 'Ke mana wang dibelanjakan?')}</figcaption>
              <dl className="mt-3 space-y-2 text-sm">{rows.map((r) => (
                <div key={r.id} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3" title={`${l(CATEGORY_LABEL[r.id])}: ${ringgit(r.cost)}`}><dt>{l(CATEGORY_LABEL[r.id])}</dt><dd aria-hidden="true"><div className="h-3 min-w-[2px] rounded-r-[4px]" style={{ width: `${(r.cost / biggest) * 100}%`, background: 'var(--series-1)' }} /></dd><dd className="text-right tabular-nums"><span className="font-semibold">{ringgit(r.cost)}</span> <span className="inline-block w-9 text-muted">{Math.round((r.cost / Math.max(1, v.total)) * 100)}%</span></dd></div>
              ))}</dl>
            </figure>
            {parts.psu && <Meter label={x('Estimated peak power', 'Anggaran kuasa puncak')} value={v.watts} max={getPart(parts.psu).category === 'psu' ? (getPart(parts.psu) as { watts: number }).watts : 1} text={x(`${v.watts} of ${(getPart(parts.psu) as { watts: number }).watts} W`, `${v.watts} daripada ${(getPart(parts.psu) as { watts: number }).watts} W`)} />}
            {speed.length > 0 && <div><h3>{x('Expected speed', 'Jangkaan kelajuan')}</h3><p className="mt-1 text-sm text-muted">{x('Relative estimates. 100 is the fastest part in this simulator, not a benchmark score.', 'Anggaran relatif. 100 ialah bahagian terpantas dalam simulator ini, bukan skor penanda aras.')}</p><div className="mt-3 space-y-3">{speed.map(({ w, n }) => <Meter key={w} label={l(WORKLOAD_LABEL[w])} value={n} max={110} text={String(n)} />)}</div></div>}
            {costs.length > 0 && <div data-testid="tradeoffs"><h3>{x('What you give up', 'Apa yang dikorbankan')}</h3><ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">{costs.map((c) => <li key={c.en}>{l(c)}</li>)}</ul></div>}
            {next.length > 0 && <div data-testid="upgrades"><h3>{x('Next upgrades', 'Naik taraf seterusnya')}</h3><ul className="mt-2 divide-y divide-line border-y border-line">{next.map((n) => (
              <li key={n.part} className="flex items-center justify-between gap-4 py-3"><div><p className="font-semibold">{getPart(n.to).name}</p><p className="text-sm text-muted">{l(n.gain)}{n.also.length > 0 && ` ${x('Also needs', 'Juga memerlukan')} ${n.also.map((a) => getPart(a).name).join(', ')}.`}</p></div><button type="button" className="btn btn-sm shrink-0 tabular-nums" data-upgrade={n.part} aria-label={x(`Choose ${getPart(n.to).name} for ${ringgit(n.extra)} more`, `Pilih ${getPart(n.to).name} dengan tambahan ${ringgit(n.extra)}`)} onClick={() => setParts(n.parts)}>+ {ringgit(n.extra)}</button></li>
            ))}</ul></div>}
            <div><h3>{x('Compatibility', 'Keserasian')}</h3><CompatResults results={results} /></div>
            <div><button type="button" className="btn btn-primary w-full" data-testid="open-build" disabled={!works} onClick={open}>{x('Open this computer in the workshop', 'Buka komputer ini dalam bengkel')}</button>
              <p className="mt-2 text-sm text-muted">{works ? x('It replaces the build saved in this browser.', 'Ia menggantikan binaan yang disimpan dalam pelayar ini.') : v.complete ? x('Resolve the incompatible parts first.', 'Selesaikan bahagian yang tidak serasi dahulu.') : x('Choose every part to open the computer.', 'Pilih semua bahagian untuk membuka komputer.')}</p></div>
          </section>
        </div>
      </div>
    </>
  );
}
