'use client';
import { useEffect, useState } from 'react';
import { partsFromBuild, checkCompatibility } from '@/sim/compat';
import { emptyBuild, readyBuild } from '@/sim/build';
import { useHydrated, useLang } from '@/store/settings';
import { isSettled, loadSavedBuild, useWorkshop } from '@/store/workshop';
import { ChecksPanel, DiagnosisPanel, SelectionPanel } from './sim/Panels';
import { Inventory } from './sim/Inventory';
import { PowerButton, Simulator } from './sim/Simulator';
import { useOsFlow } from './OsLab';

/** Free build. Safe mistakes are allowed so the boot result can teach. */
export function Workshop() {
  const { x } = useLang(); const s = useWorkshop(); const [tab, setTab] = useState('part'); const ready = useHydrated((h) => h.ready);
  const settled = isSettled(s); const outcome = s.report?.outcome;
  useOsFlow();
  useEffect(() => { if (ready) useWorkshop.getState().start('free', loadSavedBuild() ?? emptyBuild()); }, [ready]);
  useEffect(() => { if (s.attempt > 0) setTab('result'); }, [s.attempt]);
  useEffect(() => { if (s.held || s.selected) setTab('part'); }, [s.held, s.selected]);
  const bad = checkCompatibility(partsFromBuild(s.build)).filter((r) => r.status === 'incompatible' || r.status === 'warning' || r.status === 'firmware').length;
  const essentials = ['case', 'motherboard', 'cpu', 'cooler', 'psu', 'monitor'] as const; const done = essentials.filter((k) => s.build.slots[k]).length + (['dimm1', 'dimm2', 'dimm3', 'dimm4'].some((k) => s.build.slots[k as 'dimm1']) ? 1 : 0) + (['m2_1', 'm2_2', 'bay1', 'bay2'].some((k) => s.build.slots[k as 'm2_1']) ? 1 : 0);
  return (
    <Simulator mode={x('Free build workshop', 'Bengkel binaan bebas')} exit="/" storage progress={{ value: done / 8, label: x(`${done} of 8 essentials`, `${done} daripada 8 asas`) }} left={<Inventory />} tab={tab} onTab={setTab}
      tabs={[
        { id: 'part', label: x('Selection', 'Pilihan'), content: <SelectionPanel /> },
        { id: 'checks', label: x('Checks', 'Semakan'), count: bad, tone: 'warn', content: <ChecksPanel /> },
        { id: 'result', label: x('Power-on', 'Kuasa'), content: <div><DiagnosisPanel />{settled && outcome && s.running && s.report!.biosAccessible && !s.biosOpen && <div className="px-4 pb-4"><button type="button" className="btn w-full" onClick={() => s.set({ biosOpen: true })}>{x('Enter the BIOS', 'Masuk ke BIOS')}</button></div>}{!s.report && <div className="px-4"><PowerButton wide /></div>}</div> },
        { id: 'build', label: x('Build', 'Binaan'), content: <div className="space-y-2 p-4"><p className="pb-2 text-sm text-muted">{x('Start over, or load a finished computer to experiment on.', 'Mula semula, atau muatkan komputer siap untuk dicuba.')}</p><button type="button" className="btn w-full" onClick={() => s.start('free', emptyBuild())}>{x('Clear the workbench', 'Kosongkan meja kerja')}</button><button type="button" className="btn w-full" data-testid="load-ready" onClick={() => s.start('free', readyBuild())}>{x('Load a finished computer', 'Muatkan komputer siap')}</button><button type="button" className="btn w-full" onClick={() => s.start('free', readyBuild({ cpu: 'kestrel-9-990x', cooler: 'breeze-aio-360', gpu: 'vantage-g9', psu: 'volt-1200', ram: 'ddr5-32-6000' }))}>{x('Load a high-end liquid-cooled computer', 'Muatkan komputer mewah dengan penyejuk cecair')}</button><button type="button" className="btn w-full" onClick={() => s.start('free', readyBuild({ motherboard: 'aurora-b650i', cooler: 'breeze-stock-am', gpu: null, psu: 'volt-sfx-600', case: 'frame-mini' }))}>{x('Load a small computer with integrated graphics', 'Muatkan komputer kecil dengan grafik bersepadu')}</button></div> },
      ]} />
  );
}
