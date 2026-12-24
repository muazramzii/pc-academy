'use client';
import { useEffect, useMemo, useState } from 'react';
import { faults } from '@/data/faults';
import { findPart, getPart } from '@/data/hardware';
import { WORKLOAD_LABEL } from '@/data/workloads';
import { airflowOf, estimatePerformance, THROTTLE_C, WORKLOADS, type Limit } from '@/sim/thermal';
import { labBuild, labDefault, labOptions, labPsuFits, normalise, type LabConfig } from '@/sim/lab';
import type { FaultId, WorkloadId } from '@/sim/types';
import { useHydrated, useLang } from '@/store/settings';
import { isSettled, useWorkshop } from '@/store/workshop';
import { CompareBars, TempChart } from './charts';
import { PowerButton, Simulator } from './sim/Simulator';
import { useThermal } from './sim/useThermal';
import { Mark, Meter, Segmented } from './ui';

const IDS = Object.keys(WORKLOADS) as WorkloadId[];
const COMPARED: WorkloadId[] = ['web', 'office', 'code', 'gaming', 'render', 'render3d', 'multitask', 'ai'];

export function PerformanceLab() {
  const { x, l } = useLang(); const s = useWorkshop(); const ready = useHydrated((h) => h.ready);
  const [cfg, setCfg] = useState<LabConfig>(labDefault); const [other, setOther] = useState<LabConfig | null>(null); const [work, setWork] = useState<WorkloadId>('idle'); const [tab, setTab] = useState('monitor'); const [stopped, setStopped] = useState<'thermal' | 'psu' | null>(null);
  const build = useMemo(() => labBuild(cfg), [cfg]);
  // Parts are swapped with the computer off, then it starts again by itself.
  useEffect(() => { if (!ready) return; useWorkshop.getState().start('free', build); useWorkshop.getState().set({ airflow: true }); setStopped(null); const t = setTimeout(() => useWorkshop.getState().power({ demo: true }), 500); return () => clearTimeout(t); }, [ready, build]);
  const on = s.running && isSettled(s) && s.report?.outcome === 'os';
  const th = useThermal(build, work, on, 5, (why) => { setStopped(why); s.shutDown(); });
  useEffect(() => { th.reset(); }, [build]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.running) setStopped(null); }, [s.running]);
  const st = th.state; const perf = estimatePerformance(build, work); const air = airflowOf(build); const mb = findPart(build.slots.motherboard!.id, 'motherboard')!;
  const set = (p: Partial<LabConfig>) => setCfg((c) => normalise({ ...c, ...p }));
  const condition = (id: 'good' | FaultId) => (id === 'good' ? x('Clean and correct', 'Bersih dan betul') : l(faults[id].title));

  const LIMIT: Record<Limit, [string, string]> = {
    balanced: [x('Nothing is holding it back', 'Tiada yang mengekang'), x('The parts are well matched for this work, or the work is too light to push any of them.', 'Bahagian sepadan untuk kerja ini, atau kerja terlalu ringan untuk membebankan mana-mana bahagian.')],
    cpu: [x('The CPU sets the pace', 'CPU menentukan kadar'), x('The processor is the busiest part. A faster graphics card would not help here.', 'Pemproses ialah bahagian paling sibuk. Kad grafik lebih laju tidak membantu di sini.')],
    gpu: [x('The graphics card sets the pace', 'Kad grafik menentukan kadar'), work === 'render' ? x('The export hands much of its work to the graphics card, so a faster card would shorten it more than a faster CPU.', 'Eksport menyerahkan banyak kerja kepada kad grafik, jadi kad lebih laju memendekkannya lebih daripada CPU lebih laju.') : x('The CPU waits for frames to be drawn. That is normal in games, and lower graphics settings help first.', 'CPU menunggu bingkai dilukis. Ini biasa dalam permainan, dan tetapan grafik lebih rendah membantu dahulu.')],
    memory: [x('Not enough memory', 'Memori tidak mencukupi'), x('The work needs more RAM than is installed, so data spills over to the much slower drive.', 'Kerja memerlukan lebih RAM daripada yang dipasang, jadi data melimpah ke pemacu yang jauh lebih perlahan.')],
    vram: [x('Not enough video memory', 'Memori video tidak mencukupi'), x('The model or scene does not fit on the graphics card, so parts of it travel over PCIe again and again.', 'Model atau adegan tidak muat pada kad grafik, jadi sebahagiannya bergerak melalui PCIe berulang kali.')],
    thermal: [x('Heat is slowing it down', 'Haba memperlahankannya'), x('The CPU lowers its speed to stay under its limit. Better cooling gives performance back.', 'CPU menurunkan kelajuan supaya kekal di bawah had. Penyejukan lebih baik memulihkan prestasi.')],
    psu: [x('The power supply is overloaded', 'Bekalan kuasa terlebih beban'), x('The parts ask for more than its rating, so its protection switches the computer off.', 'Bahagian meminta lebih daripada kadarnya, jadi perlindungannya mematikan komputer.')],
  };
  const [head, why] = LIMIT[perf.limit]; const Select = ({ id, label, value, onChange, children }: { id: string; label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) => <div><label htmlFor={id} className="block text-sm font-semibold">{label}</label><select id={id} className="field mt-1" value={value} onChange={(e) => onChange(e.target.value)}>{children}</select></div>;
  const opt = (p: { id: string; name: string }) => <option key={p.id} value={p.id}>{p.name}</option>;
  const left = (
    <div className="scroll-thin min-h-0 flex-1 space-y-3.5 overflow-y-auto p-3">
      {Select({ id: 'lab-cpu', label: 'CPU', value: cfg.cpu, onChange: (cpu) => set({ cpu }), children: labOptions.cpu().map(opt) })}
      <p className="!mt-1.5 text-xs text-muted">{x('Board:', 'Papan:')} {mb.name}</p>
      {Select({ id: 'lab-gpu', label: x('Graphics', 'Grafik'), value: cfg.gpu ?? '', onChange: (v) => set({ gpu: v || null }), children: <>{findPart(cfg.cpu, 'cpu')!.igpu && <option value="">{x('Integrated graphics only', 'Grafik bersepadu sahaja')}</option>}{['vantage-g3', 'vantage-g5', 'vantage-g7', 'vantage-g9'].map((g) => opt(getPart(g)))}</> })}
      {Select({ id: 'lab-ram', label: x('Memory module', 'Modul memori'), value: cfg.ram, onChange: (ram) => set({ ram }), children: labOptions.ram(cfg).map(opt) })}
      <Segmented small label={x('Number of modules', 'Bilangan modul')} value={String(cfg.sticks)} onChange={(v) => set({ sticks: v === '1' ? 1 : 2 })} options={[{ value: '1', label: x('One module', 'Satu modul') }, { value: '2', label: x('Two modules', 'Dua modul') }]} />
      {Select({ id: 'lab-cooler', label: x('CPU cooler', 'Penyejuk CPU'), value: cfg.cooler, onChange: (cooler) => set({ cooler }), children: labOptions.cooler(cfg).map(opt) })}
      {Select({ id: 'lab-psu', label: x('Power supply', 'Bekalan kuasa'), value: cfg.psu, onChange: (psu) => set({ psu }), children: labOptions.psu().map((p) => <option key={p.id} value={p.id} disabled={!labPsuFits(cfg.gpu, p.id)}>{p.name}{labPsuFits(cfg.gpu, p.id) ? '' : x(' (lacks the graphics plug)', ' (tiada palam grafik)')}</option>) })}
      {Select({ id: 'lab-condition', label: x('Condition', 'Keadaan'), value: cfg.condition, onChange: (v) => set({ condition: v as LabConfig['condition'] }), children: labOptions.condition(cfg).map((k) => <option key={k} value={k}>{condition(k)}</option>) })}
      {Select({ id: 'lab-fan', label: x('Fan curve', 'Lengkung kipas'), value: cfg.fan, onChange: (v) => set({ fan: v as LabConfig['fan'] }), children: <><option value="silent">{x('Silent', 'Senyap')}</option><option value="balanced">{x('Balanced', 'Seimbang')}</option><option value="performance">{x('Performance', 'Prestasi')}</option></> })}
    </div>
  );
  const jit = on ? 1 : 0; const psu = findPart(cfg.psu, 'psu')!;
  const monitor = (
    <div className="space-y-6 p-4" data-testid="monitor" data-on={on}>
      <fieldset><legend className="text-sm font-semibold">{x('Workload', 'Beban kerja')}</legend><div className="mt-2 flex flex-wrap gap-1.5">{IDS.map((id) => <button key={id} type="button" data-workload={id} aria-pressed={work === id} onClick={() => setWork(id)} className="btn btn-sm">{l(WORKLOAD_LABEL[id])}</button>)}</div></fieldset>
      {stopped ? <div className="flex gap-2.5 rounded-md bg-surface p-3.5" role="alert"><Mark tone="err" /><div className="text-sm"><p className="font-semibold">{stopped === 'psu' ? x('The power supply switched off to protect itself', 'Bekalan kuasa terpadam untuk melindungi diri') : x('The CPU switched the computer off to protect itself', 'CPU mematikan komputer untuk melindungi diri')}</p><p className="mt-1 text-muted">{stopped === 'psu' ? x(`The parts asked for about ${Math.round(perf.thermal.systemW)} W from a ${psu.watts} W unit.`, `Bahagian meminta kira-kira ${Math.round(perf.thermal.systemW)} W daripada unit ${psu.watts} W.`) : l(faults[cfg.condition === 'good' ? 'cooler-loose' : cfg.condition].why)}</p><div className="mt-3"><PowerButton /></div></div></div>
        : !on ? <p className="flex items-center justify-between gap-3 text-sm text-muted" role="status">{s.running ? x('Starting the computer', 'Menghidupkan komputer') : x('The computer is off', 'Komputer dimatikan')}{!s.running && <PowerButton />}</p>
          : <p className="flex gap-2 text-sm" role="status"><Mark tone={st.throttled ? 'warn' : 'ok'} />{st.throttled ? x('Throttling: running slower to stay cool', 'Pendikitan: berjalan perlahan untuk kekal sejuk') : x('No throttling', 'Tiada pendikitan')}</p>}
      <TempChart samples={th.samples} limit={THROTTLE_C} />
      <div className="space-y-3">
        <Meter label={x('CPU use', 'Penggunaan CPU')} value={perf.cpuUtil * jit} />
        <Meter label={x('Graphics use', 'Penggunaan grafik')} value={perf.gpuUtil * jit} />
        <Meter label={x('Memory in use', 'Memori digunakan')} value={on ? perf.ramUsedGb : 0} max={Math.max(perf.ramGb, 1)} text={on ? `${perf.ramUsedGb} / ${perf.ramGb} GB` : `0 / ${perf.ramGb} GB`} tone={on && perf.limit === 'memory' ? 'warn' : 'info'} />
        <Meter label={x('Drive activity', 'Aktiviti pemacu')} value={perf.disk * jit} />
        <Meter label={x('Power supply load', 'Beban bekalan kuasa')} value={on ? st.systemW : 0} max={psu.watts} text={on ? `${Math.round(st.systemW)} / ${psu.watts} W` : `0 / ${psu.watts} W`} tone={st.psuLoad > 1 ? 'err' : st.psuLoad > 0.85 ? 'warn' : 'info'} />
      </div>
      <dl className="grid grid-cols-2 gap-x-6 border-t border-line text-sm">{([[x('CPU fan', 'Kipas CPU'), `${on ? st.cpuFanRpm : 0} rpm`], [x('Case fans', 'Kipas casis'), `${on ? st.caseFanRpm : 0} rpm`], [x('Air inside', 'Udara di dalam'), `${Math.round(on ? st.caseC : 25)} °C`], [x('Airflow', 'Aliran udara'), x(`${air.intake} in, ${air.exhaust} out`, `${air.intake} masuk, ${air.exhaust} keluar`)]] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-2"><dt className="text-muted">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl>
      <section><h3 className="text-base" data-testid="limit" data-limit={perf.limit}>{head}</h3><p className="mt-1.5 text-sm text-muted">{why}</p></section>
      <p className="border-t border-line pt-3 text-xs text-muted">{x('Educational estimates from a simple model. They are not benchmarks or sensor readings. Time runs five times faster than real time.', 'Anggaran pendidikan daripada model ringkas. Bukan penanda aras atau bacaan sensor. Masa berjalan lima kali lebih pantas daripada masa sebenar.')}</p>
    </div>
  );
  const name = (c: LabConfig) => `${getPart(c.cpu).name}, ${c.gpu ? getPart(c.gpu).name : x('integrated graphics', 'grafik bersepadu')}`;
  const ob = other && labBuild(other); const oth = ob && estimatePerformance(ob, work);
  const rows: [string, string, string][] = !oth ? [] : [
    [x('CPU settles at', 'CPU stabil pada'), `${Math.round(perf.thermal.cpuC)} °C`, `${Math.round(oth.thermal.cpuC)} °C`], [x('Graphics settles at', 'Grafik stabil pada'), cfg.gpu ? `${Math.round(perf.thermal.gpuC)} °C` : '–', other!.gpu ? `${Math.round(oth.thermal.gpuC)} °C` : '–'],
    [x('System power', 'Kuasa sistem'), `${Math.round(perf.thermal.systemW)} W`, `${Math.round(oth.thermal.systemW)} W`], [x('Power supply load', 'Beban bekalan kuasa'), `${Math.round(perf.thermal.psuLoad * 100)}%`, `${Math.round(oth.thermal.psuLoad * 100)}%`],
    [x('Throttling', 'Pendikitan'), perf.thermal.throttled ? x('Yes', 'Ya') : x('No', 'Tidak'), oth.thermal.throttled ? x('Yes', 'Ya') : x('No', 'Tidak')], [x('Held back by', 'Dikekang oleh'), head, LIMIT[oth.limit][0]],
  ];
  const compare = (
    <div className="space-y-6 p-4" data-testid="compare">
      <div><h2 className="text-xl">{x('Compare two computers', 'Banding dua komputer')}</h2><p className="mt-2 text-sm text-muted">{other ? x('Change parts on the left. The kept computer stays as it was.', 'Tukar bahagian di kiri. Komputer yang disimpan kekal seperti asal.') : x('Keep the current computer, then change its parts and see what improves.', 'Simpan komputer semasa, kemudian tukar bahagiannya dan lihat apa yang bertambah baik.')}</p></div>
      <div className="flex gap-2"><button type="button" className="btn flex-1" data-testid="keep" onClick={() => setOther(cfg)}>{other ? x('Keep the current one instead', 'Simpan yang semasa pula') : x('Keep this computer', 'Simpan komputer ini')}</button>{other && <button type="button" className="btn btn-quiet" onClick={() => setCfg(other)}>{x('Go back to it', 'Kembali kepadanya')}</button>}</div>
      {ob && oth && <>
        <CompareBars title={x('Relative performance (estimate, higher is faster)', 'Prestasi relatif (anggaran, lebih tinggi lebih laju)')} names={[`${x('Now', 'Kini')}: ${name(cfg)}`, `${x('Kept', 'Disimpan')}: ${name(other!)}`]} rows={COMPARED.map((w) => ({ label: l(WORKLOAD_LABEL[w]), a: estimatePerformance(build, w).index, b: estimatePerformance(ob, w).index }))} />
        <table className="w-full text-sm"><caption className="pb-2 text-left font-semibold">{x(`Workload: ${l(WORKLOAD_LABEL[work])}`, `Beban kerja: ${l(WORKLOAD_LABEL[work])}`)}</caption><thead><tr className="border-b border-line text-left text-muted"><th className="py-1.5 font-medium"><span className="sr-only">{x('Measure', 'Ukuran')}</span></th><th className="py-1.5 font-medium">{x('Now', 'Kini')}</th><th className="py-1.5 font-medium">{x('Kept', 'Disimpan')}</th></tr></thead><tbody>{rows.map(([k, a, b]) => <tr key={k} className="border-b border-line align-top"><th className="py-2 pr-2 text-left font-normal text-muted">{k}</th><td className="py-2 pr-2 tabular-nums">{a}</td><td className="py-2 tabular-nums">{b}</td></tr>)}</tbody></table>
      </>}
    </div>
  );
  return <Simulator mode={x('Performance lab', 'Makmal prestasi')} exit="/" left={left} leftLabel={x('Computer', 'Komputer')} toolbar={false} heat={on ? { cpu: st.cpuC, gpu: st.gpuC } : undefined} tab={tab} onTab={setTab} tabs={[{ id: 'monitor', label: x('Monitor', 'Pantau'), content: monitor }, { id: 'compare', label: x('Compare', 'Banding'), content: compare }]} />;
}
