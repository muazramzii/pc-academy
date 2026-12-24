'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { handsOn, mystery } from '@/data/challenges';
import { faults, hintsFor } from '@/data/faults';
import { cableScore } from '@/sim/assembly';
import { emptyBuild, readyBuild } from '@/sim/build';
import { connectors, getConnector } from '@/sim/connectors';
import { buildScore } from '@/sim/scoring';
import type { BuildConfiguration, CableId } from '@/sim/types';
import { useProgress } from '@/store/progress';
import { useHydrated, useLang } from '@/store/settings';
import { isSettled, useWorkshop } from '@/store/workshop';
import { Inventory } from './sim/Inventory';
import { ChecksPanel, DiagnosisPanel, SelectionPanel } from './sim/Panels';
import { MissionPlay } from './sim/Mission';
import { PowerButton, Simulator } from './sim/Simulator';
import { Mark, Meter } from './ui';

const info = (id: string) => handsOn.find((c) => c.id === id)!;

function Done({ score, children, again }: { score: number; children: React.ReactNode; again: () => void }) {
  const { x } = useLang();
  return <div className="space-y-5 p-4" data-testid="challenge-complete"><h2 className="text-2xl">{x('Challenge complete', 'Cabaran selesai')}</h2><Meter label={x('Score', 'Skor')} value={score} text={`${score}/100`} tone="ok" /><div className="text-sm text-muted">{children}</div><div className="flex gap-2"><Link href="/challenges" className="btn btn-primary flex-1">{x('All challenges', 'Semua cabaran')}</Link><button type="button" className="btn flex-1" onClick={again}>{x('Try again', 'Cuba semula')}</button></div></div>;
}

export function FlawlessBuild() {
  const { x, l } = useLang(); const s = useWorkshop(); const ready = useHydrated((h) => h.ready); const [tab, setTab] = useState('task'); const [score, setScore] = useState<number | null>(null);
  const start = () => { useWorkshop.getState().start('free', emptyBuild()); setScore(null); setTab('task'); };
  useEffect(() => { if (ready) start(); }, [ready]);
  useEffect(() => { if (s.held || s.selected) setTab('part'); }, [s.held, s.selected]);
  const booted = s.running && isSettled(s) && s.report?.outcome === 'os'; const left = s.report && isSettled(s) ? s.report.faults : []; const now = buildScore({ mistakes: s.stats.mistakes, unsafe: s.stats.unsafe });
  useEffect(() => { if (s.attempt > 0) setTab('task'); }, [s.attempt]);
  useEffect(() => { if (booted && !left.length && score === null) { setScore(now); useProgress.getState().completeChallenge('flawless-build', now); } }, [booted, left.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const task = score !== null ? <Done score={score} again={start}>{x(`${s.stats.mistakes} mistakes and ${s.stats.unsafe} unsafe actions.`, `${s.stats.mistakes} kesilapan dan ${s.stats.unsafe} tindakan tidak selamat.`)}</Done> : (
    <div className="space-y-6 p-4" data-challenge="flawless-build">
      <div><h2 className="text-2xl">{l(info('flawless-build').title)}</h2><p className="mt-2 text-muted">{l(info('flawless-build').about)}</p></div>
      <Meter label={x('Points left', 'Mata berbaki')} value={now} text={`${now}/100`} tone={now === 100 ? 'ok' : 'warn'} />
      <p className="text-sm text-muted">{x('Choose any parts that work together. Install an operating system from the drive. Then press the power button.', 'Pilih mana-mana bahagian yang serasi. Pasang sistem pengendalian melalui pemacu. Kemudian tekan butang kuasa.')}</p>
      {s.report && isSettled(s) && left.length > 0 && <section role="status"><h3 className="text-base">{booted ? x('It starts, but something is still not right', 'Ia hidup, tetapi masih ada yang tidak betul') : x('It does not reach the desktop', 'Ia tidak sampai ke desktop')}</h3><ul className="mt-2 space-y-2 text-sm">{left.map((f) => <li key={f.id} className="flex gap-2" data-left={f.id}><Mark tone="warn" /><span>{l(hintsFor(f.id, s.report!.outcome)[1])}</span></li>)}</ul></section>}
      <PowerButton wide />
    </div>
  );
  return <Simulator mode={l(info('flawless-build').title)} exit="/challenges" left={<Inventory />} tab={tab} onTab={setTab} progress={{ value: now / 100, label: x(`${now} points left`, `${now} mata berbaki`) }}
    tabs={[{ id: 'task', label: x('Challenge', 'Cabaran'), content: task }, { id: 'part', label: x('Selection', 'Pilihan'), content: <SelectionPanel /> }, { id: 'checks', label: x('Checks', 'Semakan'), content: <ChecksPanel /> }, { id: 'result', label: x('Power-on', 'Kuasa'), content: <DiagnosisPanel reveal="none" /> }]} />;
}

/** A complete computer whose cables were never routed. The side panel is off, ready for work. */
export function untidyBuild(): BuildConfiguration {
  const b = readyBuild({ storage: { m2_1: 'nvme-1tb', bay1: 'ssd-500' } });
  return { ...b, routed: [], cableTies: false, anchors: [], sidePanel: false, cables: { ...b.cables, ac: 'off' } };
}

export function TidyCables() {
  const { x, l } = useLang(); const s = useWorkshop(); const ready = useHydrated((h) => h.ready); const [tab, setTab] = useState('task'); const [score, setScore] = useState<number | null>(null);
  const start = () => { useWorkshop.getState().start('free', untidyBuild()); setScore(null); setTab('task'); };
  useEffect(() => { if (ready) start(); }, [ready]);
  useEffect(() => { if (s.selected) setTab('part'); }, [s.selected]);
  const b = s.build; const cs = cableScore(b); const inside = connectors.filter((c) => c.inCase && b.cables[c.id] === 'on').map((c) => c.id); const now = Math.max(0, cs.score - s.stats.mistakes * 5 - s.stats.unsafe * 10);
  const submit = () => { setScore(now); useProgress.getState().completeChallenge('tidy-cables', now); };
  const task = score !== null ? <Done score={score} again={start}>{cs.fanHazard.length ? x('A cable still hangs near a fan. It could stop the blades.', 'Satu kabel masih tergantung berhampiran kipas. Ia boleh menghentikan bilah.') : score >= 90 ? x('Every path is clear. Air and hands can reach the parts.', 'Semua laluan jelas. Udara dan tangan boleh mencapai bahagian.') : x('Some cables are still loose in the airflow.', 'Sesetengah kabel masih longgar dalam aliran udara.')}</Done> : (
    <div className="space-y-6 p-4" data-challenge="tidy-cables">
      <div><h2 className="text-2xl">{l(info('tidy-cables').title)}</h2><p className="mt-2 text-muted">{l(info('tidy-cables').about)}</p></div>
      <Meter label={x('Cable score', 'Skor kabel')} value={now} text={`${now}/100`} tone={now >= 90 ? 'ok' : now >= 60 ? 'warn' : 'err'} />
      <section><h3 className="text-base">{x('Cables in the case', 'Kabel dalam casis')}</h3><p className="mt-1 text-sm text-muted">{x('Select a cable and route it behind the tray.', 'Pilih kabel dan susun di belakang dulang.')}</p>
        <ul className="mt-2">{inside.map((c) => { const ok = b.routed.includes(c); const near = cs.fanHazard.includes(c); return <li key={c}><button type="button" data-cable-row={c} onClick={() => s.look({ cable: c as CableId })} className="flex w-full gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-surface"><Mark tone={ok ? 'ok' : near ? 'err' : 'warn'} /><span className="flex-1">{l(getConnector(c).name)}</span><span className="text-muted">{ok ? x('Routed', 'Disusun') : near ? x('Near a fan', 'Dekat kipas') : x('Loose', 'Longgar')}</span></button></li>; })}</ul>
        <p className="mt-2 flex gap-2 px-2 text-sm"><Mark tone={b.cableTies ? 'ok' : 'muted'} /><span className="flex-1">{x('Cable ties', 'Pengikat kabel')}</span><button type="button" className="btn btn-sm" data-testid="ties" disabled={b.cableTies} onClick={() => s.act({ type: 'cableTies', on: true })}>{b.cableTies ? x('Fitted', 'Dipasang') : x('Fit ties', 'Pasang pengikat')}</button></p></section>
      <button type="button" className="btn btn-primary w-full" data-testid="submit" onClick={submit}>{x('Hand over the computer', 'Serahkan komputer')}</button>
      <p className="text-sm text-muted">{l(faults.airflow.prevention)}</p>
    </div>
  );
  return <Simulator mode={l(info('tidy-cables').title)} exit="/challenges" tab={tab} onTab={setTab} progress={{ value: now / 100, label: x(`Cable score ${now}`, `Skor kabel ${now}`) }}
    tabs={[{ id: 'task', label: x('Challenge', 'Cabaran'), content: task }, { id: 'part', label: x('Selection', 'Pilihan'), content: <SelectionPanel /> }]} />;
}

export const Mystery = () => <MissionPlay id="mystery" challenge={mystery} />;
