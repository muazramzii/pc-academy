'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { findPart, getPart } from '@/data/hardware';
import { WORKLOAD_LABEL } from '@/data/workloads';
import { AIR_PRESETS, airBuild, airDefault, readAirflow, type AirConfig } from '@/sim/airlab';
import { FAN_SLOTS } from '@/sim/build';
import { THROTTLE_C, steadyState } from '@/sim/thermal';
import type { FanSlot, WorkloadId } from '@/sim/types';
import { useProgress } from '@/store/progress';
import { useHydrated, useLang } from '@/store/settings';
import { isSettled, useWorkshop } from '@/store/workshop';
import { FanMap, useFanNames } from './FanMap';
import { CompareBars, LineChart, type Line } from './charts';
import { PowerButton, Simulator } from './sim/Simulator';
import { useThermal, type Sample } from './sim/useThermal';
import { Mark, Segmented, Toggle } from './ui';

const WORK: WorkloadId[] = ['idle', 'gaming', 'render', 'cpuStress', 'gpuStress'];
interface Kept { cfg: AirConfig; samples: Sample[]; name: string }

/** Case fans, side panel and dust against temperature. The parts never change, so each difference has one cause. */
export function AirflowLab() {
  const { x, l } = useLang(); const names = useFanNames(); const s = useWorkshop(); const ready = useHydrated((h) => h.ready); const mark = useProgress((p) => p.mark);
  const [cfg, setCfg] = useState<AirConfig>(airDefault); const [work, setWork] = useState<WorkloadId>('gaming'); const [pick, setPick] = useState<FanSlot | null>('fanRear'); const [tab, setTab] = useState('monitor');
  const [kept, setKept] = useState<Kept | null>(null); const [stopped, setStopped] = useState(false); const [preset, setPreset] = useState<string | null>('front-back'); const live = useRef(false);
  const build = useMemo(() => airBuild(cfg), [cfg]);
  // The first build starts the computer. Later changes reach the running computer, as a fan controller would.
  useEffect(() => {
    if (!ready) return;
    if (!live.current) { live.current = true; const w = useWorkshop.getState(); w.start('free', build); w.set({ airflow: true }); const id = setTimeout(() => useWorkshop.getState().power({ demo: true }), 500); return () => clearTimeout(id); }
    useWorkshop.setState({ build });
  }, [ready, build]);
  useEffect(() => () => { live.current = false; }, []);
  const on = s.running && isSettled(s) && s.report?.outcome === 'os';
  const th = useThermal(build, work, on, 5, () => { setStopped(true); useWorkshop.getState().shutDown(); });
  useEffect(() => { if (s.running) setStopped(false); }, [s.running]);
  const st = th.state; const air = readAirflow(build); const goal = steadyState(build, work); const set = (p: Partial<AirConfig>) => { setCfg((c) => ({ ...c, ...p })); };
  const fan = (f: FanSlot, p: Partial<AirConfig['fans'][FanSlot]>) => { setPreset(null); set({ fans: { ...cfg.fans, [f]: { ...cfg.fans[f], ...p } } }); };
  const now = AIR_PRESETS.find((p) => p.id === preset); const cur = pick && cfg.fans[pick];
  const settled = on && Math.abs(st.cpuC - goal.cpuC) < 1.5 && Math.abs(st.gpuC - goal.gpuC) < 1.5;

  const left = (
    <div className="scroll-thin min-h-0 flex-1 space-y-5 overflow-y-auto p-3" data-testid="air-controls">
      <div><FanMap fans={cfg.fans} panel={cfg.panel} value={pick} onPick={setPick} heat={on ? st.caseC : 0} /><p className="text-xs text-muted">{x('Select a fan to change it.', 'Pilih kipas untuk mengubahnya.')}</p></div>
      {pick && cur && <fieldset className="space-y-3 rounded-md bg-surface p-3"><legend className="sr-only">{names[pick]}</legend>
        <p className="font-semibold">{names[pick]}</p>
        <Toggle checked={cur.on} onChange={(v) => fan(pick, { on: v })} label={x('Fan connected', 'Kipas disambung')} />
        <Segmented small label={x('Direction', 'Arah')} value={cur.dir} onChange={(dir) => fan(pick, { dir })} options={[{ value: 'intake', label: x('Blows in', 'Meniup masuk') }, { value: 'exhaust', label: x('Blows out', 'Meniup keluar') }]} />
        <label className="block text-sm"><span className="flex justify-between"><span className="font-semibold">{x('Speed', 'Kelajuan')}</span><span className="tabular-nums">{Math.round(cur.speed * 100)}%, {cur.on ? Math.round(1500 * cur.speed) : 0} rpm</span></span><input type="range" min={0} max={1} step={0.1} value={cur.speed} disabled={!cur.on} onChange={(e) => fan(pick, { speed: Number(e.target.value) })} className="mt-1.5 w-full accent-[var(--accent)]" /></label>
      </fieldset>}
      <div className="space-y-3">
        <Toggle checked={cfg.panel} onChange={(panel) => set({ panel })} label={x('Side panel closed', 'Panel sisi ditutup')} />
        <Toggle checked={!cfg.dust} onChange={(v) => set({ dust: !v })} label={x('Filters and heatsinks clean', 'Penapis dan sink haba bersih')} />
        <Toggle checked={cfg.tidy} onChange={(tidy) => set({ tidy })} label={x('Cables behind the tray', 'Kabel di belakang dulang')} />
      </div>
      <div className="space-y-3">{([['air-cooler', x('CPU cooler', 'Penyejuk CPU'), cfg.cooler, ['breeze-stock-am', 'breeze-tower-120', 'breeze-twin-140', 'breeze-aio-240'], (cooler: string) => set({ cooler })], ['air-gpu', x('Graphics', 'Grafik'), cfg.gpu, ['vantage-g3', 'vantage-g5', 'vantage-g7', 'vantage-g9'], (gpu: string) => set({ gpu })]] as const).map(([id, name, v, list, on2]) => <div key={id}><label htmlFor={id} className="block text-sm font-semibold">{name}</label><select id={id} className="field mt-1" value={v} onChange={(e) => on2(e.target.value)}>{list.filter((q) => findPart(q, id === 'air-gpu' ? 'gpu' : 'cooler')).map((q) => <option key={q} value={q}>{getPart(q).name}</option>)}</select></div>)}</div>
    </div>
  );

  const monitor = (
    <div className="space-y-6 p-4" data-testid="air-monitor" data-on={on} data-path={air.path}>
      <fieldset><legend className="text-sm font-semibold">{x('Try a set-up', 'Cuba satu susunan')}</legend><div className="mt-2 flex flex-wrap gap-1.5">{AIR_PRESETS.map((p) => <button key={p.id} type="button" data-preset={p.id} aria-pressed={preset === p.id} className="btn btn-sm" onClick={() => { setPreset(p.id); set(p.set); if (p.id !== 'front-back') mark('airflow'); }}>{l(p.name)}</button>)}</div>{now && <p className="mt-2 text-sm text-muted">{l(now.ask)}</p>}</fieldset>
      <fieldset><legend className="text-sm font-semibold">{x('Workload', 'Beban kerja')}</legend><div className="mt-2 flex flex-wrap gap-1.5">{WORK.map((id) => <button key={id} type="button" data-workload={id} aria-pressed={work === id} onClick={() => setWork(id)} className="btn btn-sm">{l(WORKLOAD_LABEL[id])}</button>)}</div></fieldset>
      {stopped ? <p className="flex gap-2 rounded-md bg-surface p-3 text-sm" role="alert"><Mark tone="err" />{x('The CPU became too hot and switched the computer off. Improve the airflow, then start it again.', 'CPU terlalu panas dan mematikan komputer. Baiki aliran udara, kemudian hidupkan semula.')}</p> : null}
      {!on && <p className="flex items-center justify-between gap-3 text-sm text-muted" role="status">{s.running ? x('Starting the computer', 'Menghidupkan komputer') : x('The computer is off', 'Komputer dimatikan')}{!s.running && <PowerButton />}</p>}
      <section aria-live="polite"><h3 className="text-base">{l(air.title)}</h3><p className="mt-1.5 text-sm text-muted">{l(air.why)}</p><p className="mt-1.5 text-sm text-muted">{l(air.pressure)}</p></section>
      <LineChart title={x('Is the air inside warming up?', 'Adakah udara di dalam semakin panas?')} limit={THROTTLE_C} limitNote={x(`CPU slows down at ${THROTTLE_C} °C`, `CPU perlahan pada ${THROTTLE_C} °C`)} lines={[
        { id: 'cpu', name: 'CPU', short: 'CPU', color: 'var(--series-1)', pts: th.samples.map((q) => ({ t: q.t, v: q.cpu })) }, { id: 'gpu', name: x('Graphics', 'Grafik'), short: 'GPU', color: 'var(--series-2)', pts: th.samples.map((q) => ({ t: q.t, v: q.gpu })) }, { id: 'air', name: x('Air inside', 'Udara di dalam'), short: x('Air', 'Udara'), color: 'var(--series-3)', pts: th.samples.map((q) => ({ t: q.t, v: q.air })) }]} />
      <dl className="grid grid-cols-2 gap-x-6 border-t border-line text-sm">{([[x('CPU fan', 'Kipas CPU'), `${on ? st.cpuFanRpm : 0} rpm`], [x('Case fans', 'Kipas casis'), `${on ? st.caseFanRpm : 0} rpm`], [x('System power', 'Kuasa sistem'), `${Math.round(on ? st.systemW : 0)} W`], [x('Throttling', 'Pendikitan'), on && st.throttled ? x('Yes', 'Ya') : x('No', 'Tidak')], [x('CPU will settle at', 'CPU akan stabil pada'), `${Math.round(goal.cpuC)} °C`], [x('Graphics will settle at', 'Grafik akan stabil pada'), `${Math.round(goal.gpuC)} °C`]] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between gap-2 border-b border-line py-2"><dt className="text-muted">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl>
      <button type="button" className="btn w-full" data-testid="air-keep" disabled={!on} onClick={() => { setKept({ cfg, samples: th.samples, name: now ? l(now.name) : x('Your set-up', 'Susunan anda') }); th.reset(); setTab('compare'); }}>{x('Keep this as “before”', 'Simpan sebagai “sebelum”')}</button>
      <p className="border-t border-line pt-3 text-xs text-muted">{x('Simulated estimates for learning. The moving dots show the direction of the air. They are not a fluid dynamics calculation, and real cases differ. Time runs five times faster than real time.', 'Anggaran simulasi untuk pembelajaran. Titik bergerak menunjukkan arah udara. Ia bukan pengiraan dinamik bendalir, dan casis sebenar berbeza. Masa berjalan lima kali lebih pantas daripada masa sebenar.')}</p>
    </div>
  );

  const before = kept && steadyState(airBuild(kept.cfg), work); const line = (id: string, name: string, short: string, color: string, q: Sample[], dash?: boolean): Line => ({ id, name, short, color, dash, pts: q.map((p) => ({ t: p.t - (q[0]?.t ?? 0), v: p.cpu })) });
  const d = before ? Math.round(goal.cpuC) - Math.round(before.cpuC) : 0; const dg = before ? Math.round(goal.gpuC) - Math.round(before.gpuC) : 0; const word = (n: number) => (n === 0 ? x('the same', 'sama') : n < 0 ? x(`${-n} °C cooler`, `${-n} °C lebih sejuk`) : x(`${n} °C hotter`, `${n} °C lebih panas`));
  const compare = (
    <div className="space-y-6 p-4" data-testid="air-compare">
      <div><h2 className="text-xl">{x('Before and after', 'Sebelum dan selepas')}</h2><p className="mt-2 text-sm text-muted">{kept ? x('Change one thing and see what it does. The kept set-up stays as it was.', 'Ubah satu perkara dan lihat kesannya. Susunan yang disimpan kekal.') : x('Keep a set-up from the Monitor tab first. Then change a fan and compare.', 'Simpan satu susunan dari tab Pantau dahulu. Kemudian ubah kipas dan bandingkan.')}</p></div>
      {!kept && <button type="button" className="btn btn-primary w-full" disabled={!on} onClick={() => setKept({ cfg, samples: th.samples, name: now ? l(now.name) : x('Your set-up', 'Susunan anda') })}>{x('Keep the current set-up', 'Simpan susunan semasa')}</button>}
      {kept && before && <>
        <p data-testid="air-verdict"><b className="font-semibold">CPU {word(d)}</b>, {x('graphics', 'grafik')} {word(dg)}.</p>
        <CompareBars unit=" °C" title={x('Where do the temperatures settle?', 'Di mana suhu menjadi stabil?')} names={[x('Now', 'Kini'), `${x('Before', 'Sebelum')}: ${kept.name}`]} rows={[{ label: 'CPU', a: Math.round(goal.cpuC), b: Math.round(before.cpuC) }, { label: x('Graphics', 'Grafik'), a: Math.round(goal.gpuC), b: Math.round(before.gpuC) }, { label: x('Air inside', 'Udara di dalam'), a: Math.round(goal.caseC), b: Math.round(before.caseC) }]} />
        <LineChart title={x('How did the CPU warm up?', 'Bagaimana CPU menjadi panas?')} limit={THROTTLE_C} limitNote={x('Limit', 'Had')} lines={[line('now', x('Now', 'Kini'), x('Now', 'Kini'), 'var(--series-1)', th.samples), line('before', x('Before', 'Sebelum'), x('Before', 'Sebelum'), 'var(--series-2)', kept.samples, true)]} />
        <table className="w-full text-sm"><caption className="sr-only">{x('Fan settings before and now', 'Tetapan kipas sebelum dan kini')}</caption><thead><tr className="border-b border-line text-left text-muted"><th className="py-1.5 font-medium">{x('Fan', 'Kipas')}</th><th className="py-1.5 font-medium">{x('Before', 'Sebelum')}</th><th className="py-1.5 font-medium">{x('Now', 'Kini')}</th></tr></thead><tbody>{FAN_SLOTS.map((f) => { const say = (c: AirConfig) => (c.fans[f].on && c.fans[f].speed ? `${c.fans[f].dir === 'intake' ? x('in', 'masuk') : x('out', 'keluar')} ${Math.round(c.fans[f].speed * 100)}%` : x('off', 'mati')); const same = say(kept.cfg) === say(cfg); return <tr key={f} className="border-b border-line"><th className="py-2 text-left font-normal text-muted">{names[f]}</th><td className="py-2">{say(kept.cfg)}</td><td className={`py-2 ${same ? '' : 'font-semibold'}`}>{say(cfg)}</td></tr>; })}</tbody></table>
        <div className="flex gap-2"><button type="button" className="btn btn-sm" onClick={() => { setCfg(kept.cfg); setPreset(null); }}>{x('Go back to it', 'Kembali kepadanya')}</button><button type="button" className="btn btn-sm btn-quiet" onClick={() => setKept(null)}>{x('Forget it', 'Lupakan')}</button></div>
      </>}
    </div>
  );
  return <Simulator mode={x('Airflow lab', 'Makmal aliran udara')} exit="/" left={left} leftLabel={x('Set-up', 'Susunan')} toolbar={false} heat={on ? { cpu: st.cpuC, gpu: st.gpuC } : undefined} progress={settled ? { value: 1, label: x('Temperatures are steady', 'Suhu sudah stabil') } : on ? { value: 0.5, label: x('Temperatures are still changing', 'Suhu masih berubah') } : undefined} tab={tab} onTab={setTab} tabs={[{ id: 'monitor', label: x('Monitor', 'Pantau'), content: monitor }, { id: 'compare', label: x('Before and after', 'Sebelum dan selepas'), content: compare }]} />;
}
