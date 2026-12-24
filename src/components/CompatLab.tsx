'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { checkCompatibility, emptyParts, worstStatus, type PartsList } from '@/sim/compat';
import { defaultParts } from '@/sim/build';
import { buildFromParts, isComplete } from '@/sim/parts';
import { useProgress } from '@/store/progress';
import { useLang } from '@/store/settings';
import { saveBuild, useWorkshop } from '@/store/workshop';
import { CompatResults, FitMeters, PartsPicker } from './PartsPicker';
import { Mark, PageHead, compatTone, useCompatLabel } from './ui';

const list = (p: Partial<PartsList>): PartsList => ({ ...emptyParts(), cpu: defaultParts.cpu, motherboard: defaultParts.motherboard, cooler: defaultParts.cooler, gpu: defaultParts.gpu!, psu: defaultParts.psu, case: defaultParts.case, ram: [defaultParts.ram, defaultParts.ram], storage: ['nvme-1tb'], fans: 3, ...p });

export function CompatLab() {
  const { x } = useLang(); const label = useCompatLabel(); const router = useRouter(); const [parts, setParts] = useState<PartsList>(list({}));
  const results = checkCompatibility(parts); const worst = worstStatus(results); const complete = isComplete(parts);
  const EXAMPLES: [string, PartsList][] = [
    [x('A balanced computer', 'Komputer seimbang'), list({})],
    [x('Wrong socket', 'Soket salah'), list({ cpu: 'meridian-i5-136k' })],
    [x('Old memory, new board', 'Memori lama, papan baharu'), list({ ram: ['ddr4-16-3600', 'ddr4-16-3600'] })],
    [x('CPU newer than the board', 'CPU lebih baharu daripada papan'), list({ cpu: 'kestrel-9-990x', cooler: 'breeze-aio-360', psu: 'volt-850' })],
    [x('Too much for the power supply', 'Terlalu banyak untuk bekalan kuasa'), list({ cpu: 'meridian-i9-149k', motherboard: 'summit-z790', cooler: 'breeze-aio-360', gpu: 'vantage-g5', psu: 'volt-350' })],
    [x('Big card, small case', 'Kad besar, casis kecil'), list({ motherboard: 'aurora-b650i', gpu: 'vantage-g7', case: 'frame-mini', psu: 'volt-sfx-600', cooler: 'breeze-stock-am' })],
    [x('A missing measurement', 'Ukuran yang tiada'), list({ motherboard: 'aurora-b450m', cpu: 'kestrel-5-560g', cooler: 'breeze-stock-am', ram: ['ddr4-16-3600', 'ddr4-16-3600'], storage: ['ssd-500'], case: 'frame-micro' })],
  ];
  // Lessons link to one example with ?example=.
  useEffect(() => { const i = new URLSearchParams(location.search).get('example'); if (i && EXAMPLES[Number(i)]) setParts(EXAMPLES[Number(i)][1]); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const canBuild = complete && worst !== 'incompatible';
  const open = () => { if (worst !== 'firmware') useProgress.getState().mark('compat'); useWorkshop.getState().start('free', buildFromParts(parts)); saveBuild(); router.push('/workshop'); };
  return (
    <>
      <PageHead title={x('Compatibility lab', 'Makmal keserasian')}>{x('Choose parts and see at once whether they work together, and why.', 'Pilih bahagian dan lihat serta-merta sama ada ia serasi, dan sebabnya.')}</PageHead>
      <div className="wrap pb-24">
        <div className="flex flex-wrap items-center gap-2 pb-8"><span className="mr-1 text-sm text-muted">{x('Try an example', 'Cuba contoh')}</span>{EXAMPLES.map(([name, p], i) => <button key={i} type="button" className="btn btn-sm" data-example={i} onClick={() => setParts(p)}>{name}</button>)}</div>
        <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[1.1fr_1fr]">
          <section aria-label={x('Parts', 'Bahagian')}><PartsPicker parts={parts} onChange={setParts} /><button type="button" className="btn btn-sm btn-quiet mt-3" onClick={() => setParts(emptyParts())}>{x('Clear all parts', 'Kosongkan semua bahagian')}</button></section>
          <section aria-label={x('Result', 'Keputusan')} className="lg:sticky lg:top-20" data-testid="compat" data-worst={worst}>
            <div className="flex gap-3" role="status"><Mark tone={!results.length ? 'muted' : compatTone[worst]} className="mt-1.5 size-6" /><div><h2 className="text-2xl">{!results.length ? x('Nothing to compare yet', 'Belum ada untuk dibanding') : label(worst)}</h2><p className="mt-1 text-muted">{!results.length ? x('Choose at least two parts that connect to each other.', 'Pilih sekurang-kurangnya dua bahagian yang bersambung.') : worst === 'incompatible' ? x('At least one part cannot be installed or cannot work here.', 'Sekurang-kurangnya satu bahagian tidak boleh dipasang atau tidak berfungsi di sini.') : worst === 'unverified' ? x('Nothing clashes, but one measurement is not published. Confirm it before you buy.', 'Tiada yang bercanggah, tetapi satu ukuran tidak diterbitkan. Sahkan sebelum membeli.') : worst === 'ok' ? x('Every check passed for the parts you chose.', 'Semua semakan lulus untuk bahagian yang dipilih.') : x('It can work. Read the notes before you build.', 'Ia boleh berfungsi. Baca nota sebelum membina.')}</p></div></div>
            <div className="mt-7"><FitMeters parts={parts} /></div>
            <div className="mt-6"><CompatResults results={results} /></div>
            <button type="button" className="btn btn-primary mt-5 w-full" data-testid="open-build" disabled={!canBuild} onClick={open}>{x('Open this computer in the workshop', 'Buka komputer ini dalam bengkel')}</button>
            <p className="mt-2 text-sm text-muted">{canBuild ? x('It replaces the build saved in this browser. Power figures are estimates.', 'Ia menggantikan binaan yang disimpan dalam pelayar ini. Angka kuasa adalah anggaran.') : complete ? x('Resolve the incompatible parts first.', 'Selesaikan bahagian yang tidak serasi dahulu.') : x('Choose every part to open the computer. Graphics can stay empty.', 'Pilih semua bahagian untuk membuka komputer. Grafik boleh dibiarkan kosong.')}</p>
          </section>
        </div>
      </div>
    </>
  );
}
