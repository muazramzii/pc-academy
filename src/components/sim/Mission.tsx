'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { faults, hintsFor } from '@/data/faults';
import { getMission, missions, startMission, type Mission } from '@/data/missions';
import { career as careerJobs, getJob, jobBuild } from '@/data/career';
import { WORKLOAD_LABEL } from '@/data/workloads';
import { diagnose } from '@/sim/boot';
import { jobScore, needlessSwaps, type ScoreLine } from '@/sim/career';
import { missionScore } from '@/sim/scoring';
import { observe } from '@/sim/observe';
import type { FaultId, L, WorkloadId } from '@/sim/types';
import { useProgress } from '@/store/progress';
import { useHydrated, useLang } from '@/store/settings';
import { isSettled, useWorkshop } from '@/store/workshop';
import { getPart } from '@/data/hardware';
import { getAttachment, getConnector } from '@/sim/connectors';
import { Mark, Meter } from '../ui';
import { TempChart } from '../charts';
import { DiagnosticTools } from './DiagnosticTools';
import { Inventory } from './Inventory';
import { DiagnosisPanel, FaultCard, SelectionPanel, useOutcomeLabel } from './Panels';
import { Simulator } from './Simulator';
import { useThermal } from './useThermal';
import { THROTTLE_C } from '@/sim/thermal';

const LOAD_SECONDS = 240;
type Load = 'idle' | 'running' | 'pass' | 'throttle' | 'thermal' | 'psu';

/** One repair job: look, test, name the cause, fix it, then prove that it works. */
export function MissionPlay({ id, challenge, career }: { id: string; challenge?: Mission; career?: boolean }) {
  const order = career ? getJob(id)! : undefined; const mission: Mission = order ?? challenge ?? getMission(id)!; const home = career ? '/career' : challenge ? '/challenges' : '/troubleshoot'; const { x, l } = useLang(); const s = useWorkshop(); const ready = useHydrated((h) => h.ready); const outcome = useOutcomeLabel();
  const [seed, setSeed] = useState<number | null>(null); const [tab, setTab] = useState('job');
  const [found, setFound] = useState<FaultId[]>([]); const [wrong, setWrong] = useState<FaultId[]>([]); const [hints, setHints] = useState(0);
  const [load, setLoad] = useState<Load>('idle'); const [notes, setNotes] = useState<{ key: string; name: string; text: L }[]>([]); const [result, setResult] = useState<number | null>(null);
  const [used, setUsed] = useState<string[]>([]); const [failed, setFailed] = useState(0); const [saw, setSaw] = useState(false); const [card, setCard] = useState<ScoreLine[] | null>(null); const [loadId, setLoadId] = useState<WorkloadId | null>(null);
  const game = useMemo(() => (seed === null ? null : { ...startMission(mission, seed), ...(order && { build: jobBuild(order, seed) }) }), [mission, seed, order]); const [base, setBase] = useState(0);

  // The hidden fault differs between playthroughs. ?seed= repeats one exactly.
  useEffect(() => { if (ready) { const q = Number(new URLSearchParams(location.search).get('seed') ?? NaN); setSeed(Number.isFinite(q) ? q : Math.floor(Math.random() * 997)); } }, [ready, id]);
  useEffect(() => {
    if (!game) return;
    useWorkshop.getState().start('mission', game.build); setBase(0);
    setFound([]); setWrong([]); setHints(0); setLoad('idle'); setNotes([]); setResult(null); setTab('job');
    setUsed([]); setFailed(0); setSaw(false); setCard(null); setLoadId(null);
  }, [game]);

  useEffect(() => { if (s.selected) setTab('part'); }, [s.selected]);
  useEffect(() => { if (s.attempt > 0) setTab('result'); }, [s.attempt]);
  useEffect(() => { setLoad((v) => (v === 'running' ? v : 'idle')); if (mission.verifyBoots) setBase(s.goodBoots); }, [s.build]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.goodBoots === 0) setBase(0); }, [s.goodBoots]);

  const addNote = (key: string, name: string, text: L) => setNotes((n) => [{ key, name, text }, ...n.filter((q) => q.key !== key)].slice(0, 12));
  // Everything the user looks at goes into the notebook, so the evidence stays on screen.
  useEffect(() => {
    const sel = s.selected; if (!sel || result !== null) return;
    const name = sel.cable ? l(getConnector(sel.cable).name) : s.build.slots[sel.slot!] ? getPart(s.build.slots[sel.slot!]!.id).name : l(getAttachment(sel.slot!).label);
    const key = sel.cable ?? sel.slot!; const text = observe(s.build, sel);
    addNote(key, name, text);
  }, [s.selected, s.build]); // eslint-disable-line react-hooks/exhaustive-deps

  const booted = s.running && isSettled(s) && s.report?.outcome === 'os'; const testLoad = mission.verifyLoad ?? 'cpuStress'; const nowLoad = loadId ?? testLoad;
  const th = useThermal(s.build, nowLoad, load === 'running', 40, (why) => {
    setLoad(why); s.shutDown();
    s.say(why === 'thermal' ? { en: 'The computer switched itself off. The CPU reached its protection temperature.', ms: 'Komputer terpadam sendiri. CPU mencapai suhu perlindungannya.' } : { en: 'The computer switched off without a warning under load.', ms: 'Komputer terpadam tanpa amaran semasa beban.' }, 'error');
  });
  const seconds = th.samples.at(-1)?.t ?? 0;
  useEffect(() => { if (load === 'running' && seconds >= LOAD_SECONDS) setLoad(th.state.throttled ? 'throttle' : 'pass'); }, [load, seconds, th.state.throttled]);
  useEffect(() => { if (!s.running && load === 'running') setLoad('idle'); }, [s.running, load]);

  const targets = game?.targets ?? []; const open = targets.filter((t) => !found.includes(t));
  const present = diagnose(s.build).map((f) => f.id); const repaired = !!game && targets.every((t) => !present.includes(t));
  const swaps = game ? needlessSwaps(game.build, s.build, targets) : [];
  const boots = mission.verifyBoots ?? 1; const bootsDone = booted ? Math.min(boots, mission.verifyBoots ? Math.max(0, s.goodBoots - base) : 1) : 0;
  const verified = repaired && booted && bootsDone >= boots && (!mission.verifyLoad || (load === 'pass' && nowLoad === testLoad)) && (!order || s.build.sidePanel);
  useEffect(() => {
    if (!verified || open.length || result !== null || order) return;
    const score = missionScore({ hints, wrongDiagnoses: wrong.length, unsafe: s.stats.unsafe, mistakes: s.stats.mistakes, swaps: swaps.length });
    setResult(score); setTab('job'); if (challenge) useProgress.getState().completeChallenge(id, score); else useProgress.getState().completeMission(id, score, hints);
  }, [verified, open.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // A repair shop job also counts whether the fault was seen first and how often the finished repair failed to start.
  useEffect(() => { if (order && s.report && isSettled(s)) { if (open.length) setSaw(true); else if (s.report.outcome !== 'os') setFailed((n) => n + 1); } }, [s.attempt, s.step]); // eslint-disable-line react-hooks/exhaustive-deps
  const runLoad = (w: WorkloadId) => { setLoadId(w); th.reset(); setLoad('running'); };
  const close = (good: boolean) => {
    const sc = jobScore({ wrong: wrong.length, reproduced: saw, evidence: notes.length, tools: used.length, mistakes: s.stats.mistakes, swaps: swaps.length, failedProofs: failed, unsafe: s.stats.unsafe, advice: good, hints });
    setCard(sc.lines); setResult(sc.total); setTab('job'); useProgress.getState().completeJob(id, sc.total, hints);
  };

  if (!game) return <Simulator mode={l(mission.title)} exit={home} tab="job" onTab={() => {}} tabs={[{ id: 'job', label: x('Job', 'Tugas'), content: <p className="p-4 text-muted" role="status">{x('Setting up the computer', 'Menyediakan komputer')}</p> }]} />;
  const helpFor = open.find((t) => present.includes(t)) ?? open[0] ?? targets.find((t) => present.includes(t)); const hintText = helpFor ? hintsFor(helpFor, s.report?.outcome ?? 'no-start') : [];
  const next = challenge ? undefined : (order ? careerJobs : missions).find((m) => m.n === mission.n + 1);
  const mayName = !order || (s.attempt > 0 && notes.length >= 2);
  const steps = order ? [
    { ok: notes.length > 0, text: x('Inspect the computer', 'Periksa komputer') },
    { ok: s.attempt > 0, text: x('Reproduce the problem', 'Ulangi masalah') },
    { ok: notes.length >= 2, text: x(`Collect evidence (${Math.min(2, notes.length)} of 2)`, `Kumpul bukti (${Math.min(2, notes.length)} daripada 2)`) },
    { ok: open.length === 0, text: targets.length > 1 ? x(`Name every cause (${found.length} found)`, `Namakan setiap punca (${found.length} ditemui)`) : x('Name the cause', 'Namakan punca') },
    { ok: repaired && open.length === 0, text: x('Repair it with the power off', 'Baiki semasa kuasa dimatikan') },
    { ok: repaired && s.build.sidePanel, text: x('Close the side panel', 'Tutup panel sisi') },
    { ok: repaired && s.build.sidePanel && booted && bootsDone >= boots, text: boots > 1 ? x(`Start to the desktop ${boots} times in a row (${bootsDone})`, `Hidupkan hingga ke desktop ${boots} kali berturut-turut (${bootsDone})`) : x('Start to the desktop', 'Hidupkan hingga ke desktop') },
    ...(mission.verifyLoad ? [{ ok: verified, text: x('Pass the load test', 'Lulus ujian beban') }] : []),
    { ok: result !== null, text: x('Write the report', 'Tulis laporan') },
  ] : [
    { ok: s.attempt > 0 || notes.length > 0, text: x('Reproduce the problem and inspect the computer', 'Ulangi masalah dan periksa komputer') },
    { ok: open.length === 0, text: targets.length > 1 ? x(`Name every cause (${found.length} found)`, `Namakan setiap punca (${found.length} ditemui)`) : x('Name the cause', 'Namakan punca') },
    { ok: repaired && s.attempt > 0, text: x('Repair it with the power off', 'Baiki semasa kuasa dimatikan') },
    { ok: verified, text: boots > 1 ? x(`Prove it: start to the desktop ${boots} times in a row (${bootsDone})`, `Buktikan: hidupkan hingga ke desktop ${boots} kali berturut-turut (${bootsDone})`) : mission.verifyLoad ? x('Prove it: start to the desktop and pass the load test', 'Buktikan: hidupkan hingga ke desktop dan lulus ujian beban') : x('Prove it: start to the desktop', 'Buktikan: hidupkan hingga ke desktop') },
  ];

  const loadStatus = load !== 'idle' && <div className="mt-3 text-sm" role="status" data-load={load}><p className="flex gap-2">{load !== 'running' && <Mark tone={load === 'pass' ? 'ok' : 'err'} />}{{ running: x('Running', 'Berjalan'), pass: x('Stable for the whole test.', 'Stabil sepanjang ujian.'), throttle: x('It finished, but the processor or graphics card slowed down to stay cool.', 'Ia selesai, tetapi pemproses atau kad grafik memperlahankan diri untuk kekal sejuk.'), thermal: x('It overheated and switched off.', 'Ia terlalu panas dan terpadam.'), psu: x('It switched off suddenly while the CPU was still cool.', 'Ia terpadam secara tiba-tiba semasa CPU masih sejuk.') }[load]}</p><p className="mt-1 text-muted">{x('CPU', 'CPU')} {Math.round(th.state.cpuC)} °C{th.state.gpuC > 0 && `, ${x('graphics', 'grafik')} ${Math.round(th.state.gpuC)} °C`}, {x('system', 'sistem')} {Math.round(th.state.systemW)} W, {x('CPU fan', 'kipas CPU')} {th.state.cpuFanRpm} rpm {x('(estimates)', '(anggaran)')}</p></div>;
  // The advice options are the prevention text of the real cause and of two causes that were not there.
  const advice = order ? [targets[0], ...game.choices.filter((c) => !targets.includes(c)).slice(0, 2)].sort((a, b) => ((a.length * 7 + seed!) % 5) - ((b.length * 7 + seed!) % 5) || a.localeCompare(b)) : [];
  const LINE: Record<ScoreLine['id'], string> = { diagnosis: x('Diagnosis', 'Diagnosis'), steps: x('Method and evidence', 'Kaedah dan bukti'), repair: x('Repair', 'Pembaikan'), proof: x('Proof that it works', 'Bukti ia berfungsi'), safety: x('Safety', 'Keselamatan'), report: x('Advice to the customer', 'Nasihat kepada pelanggan'), hints: x('Hints', 'Petunjuk') };

  const job = result === null && order && verified && !open.length ? (
    <div className="space-y-5 p-4" data-testid="job-report">
      <div><h2 className="text-2xl">{x('Write the report', 'Tulis laporan')}</h2><p className="mt-2 text-muted">{x('The computer is repaired, closed and tested. Finish the report for the customer.', 'Komputer sudah dibaiki, ditutup dan diuji. Lengkapkan laporan untuk pelanggan.')}</p></div>
      <dl className="divide-y divide-line border-y border-line text-sm"><div className="py-2"><dt className="text-muted">{x('Complaint', 'Aduan')}</dt><dd>{l(mission.complaint)}</dd></div><div className="py-2"><dt className="text-muted">{x('Cause', 'Punca')}</dt><dd className="font-semibold">{targets.map((c) => l(faults[c].title)).join(', ')}</dd></div><div className="py-2"><dt className="text-muted">{x('Work done', 'Kerja dibuat')}</dt><dd>{targets.map((c) => l(faults[c].repair)).join(' ')}</dd></div>{swaps.length > 0 && <div className="py-2"><dt className="text-muted">{x('Parts replaced without need', 'Bahagian diganti tanpa keperluan')}</dt><dd>{swaps.map((q) => l(getAttachment(q).label)).join(', ')}</dd></div>}</dl>
      <fieldset><legend className="font-semibold">{x('Which advice will keep this fault away?', 'Nasihat mana yang akan mengelakkan kerosakan ini?')}</legend><div className="mt-2 grid gap-1.5">{advice.map((c) => <button key={c} type="button" data-advice={c} className="btn min-h-0 justify-start py-2 text-left" onClick={() => close(c === targets[0])}>{l(faults[c].prevention)}</button>)}</div></fieldset>
    </div>
  ) : result !== null ? (
    <div className="space-y-6 p-4" data-testid="mission-complete">
      <div><h2 className="text-2xl">{x('Repaired', 'Dibaiki')}</h2><p className="mt-2 text-muted">{x('You found the cause, fixed it and proved that the computer works.', 'Anda menemui punca, membaikinya dan membuktikan komputer berfungsi.')}</p></div>
      <Meter label={x('Score', 'Skor')} value={result} text={`${result}/100`} tone="ok" />
      {card && <dl className="divide-y divide-line border-y border-line text-sm" data-testid="score-card">{card.filter((q) => q.of || q.got).map((q) => <div key={q.id} className="flex justify-between py-2"><dt className="text-muted">{LINE[q.id]}</dt><dd className="font-semibold tabular-nums">{q.of ? x(`${q.got} of ${q.of}`, `${q.got} daripada ${q.of}`) : q.got}</dd></div>)}</dl>}
      {card && <p className="text-sm text-muted">{l(faults[targets[0]].prevention)}</p>}
      <dl className="divide-y divide-line border-y border-line text-sm">{([[x('Wrong diagnoses', 'Diagnosis salah'), wrong.length], [x('Hints used', 'Petunjuk digunakan'), hints], [x('Unsafe actions', 'Tindakan tidak selamat'), s.stats.unsafe], [x('Assembly mistakes', 'Kesilapan pemasangan'), s.stats.mistakes], [x('Good parts replaced', 'Bahagian elok yang diganti'), swaps.length]] as [string, number][]).map(([k, v]) => <div key={k} className="flex justify-between py-2"><dt className="text-muted">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl>
      <div className="flex gap-2">{next && <Link href={`${home}/${next.id}`} className="btn btn-primary flex-1">{x('Next job', 'Tugas seterusnya')}</Link>}<button type="button" className="btn flex-1" onClick={() => setSeed((v) => (v ?? 0) + 1)}>{x('Play again', 'Main semula')}</button></div>
      {targets.map((t) => <div key={t} className="border-t border-line pt-5"><FaultCard id={t} build={game.build} /></div>)}
    </div>
  ) : (
    <div className="space-y-6 p-4" data-mission={id}>
      <div><h2 className="text-2xl">{l(mission.title)}</h2><blockquote className="mt-2 text-muted">{order ? `${l(order.customer)}:` : x('Customer:', 'Pelanggan:')} “{l(mission.complaint)}”</blockquote></div>
      <ol className="space-y-2">{steps.map((q) => <li key={q.text} className="flex gap-2 text-sm"><Mark tone={q.ok ? 'ok' : 'muted'} /><span className={q.ok ? 'text-muted' : ''}>{q.text}{q.ok && <span className="sr-only">{x(', done', ', selesai')}</span>}</span></li>)}</ol>

      <section><h3 className="text-base">{x('What is the cause?', 'Apakah puncanya?')}</h3>
        {targets.length > 1 && open.length > 0 && <p className="mt-1 text-sm text-muted">{x('There is more than one.', 'Terdapat lebih daripada satu.')}</p>}
        <div className="mt-3 grid gap-1.5">{game.choices.map((c) => { const yes = found.includes(c); const no = wrong.includes(c);
          return <button key={c} type="button" data-cause={c} disabled={yes || no || !open.length || !mayName} onClick={() => (targets.includes(c) ? setFound([...found, c]) : setWrong([...wrong, c]))} className="btn min-h-0 justify-start py-2 text-left disabled:opacity-100">{yes ? <Mark tone="ok" className="mt-0" /> : no ? <Mark tone="err" className="mt-0" /> : null}<span className={no ? 'text-muted line-through' : (!open.length && !yes) || !mayName ? 'text-muted' : ''}>{l(faults[c].title)}</span></button>; })}</div>
        <p className="mt-2 text-sm" role="status">{!mayName ? x('Start the computer once and collect two pieces of evidence first.', 'Hidupkan komputer sekali dan kumpul dua bukti dahulu.') : !open.length ? x('Correct. Now repair it and prove that it works.', 'Betul. Sekarang baiki dan buktikan ia berfungsi.') : wrong.length ? x('That is not it. Look for evidence in the notebook before you choose again.', 'Bukan itu. Cari bukti dalam buku nota sebelum memilih lagi.') : ''}</p>
      </section>

      <section><h3 className="text-base">{x('Load test', 'Ujian beban')}</h3>
        <p className="mt-1 text-sm text-muted">{x(`${WORKLOAD_LABEL[testLoad].en} for four simulated minutes. Start the computer to the desktop first.`, `${WORKLOAD_LABEL[testLoad].ms} selama empat minit simulasi. Hidupkan komputer hingga ke desktop dahulu.`)}</p>
        <button type="button" data-testid="load-test" className="btn mt-3 w-full" disabled={!booted || load === 'running'} onClick={() => runLoad(testLoad)}>{load === 'running' ? x(`Testing, ${Math.round(seconds)} of ${LOAD_SECONDS} s`, `Menguji, ${Math.round(seconds)} daripada ${LOAD_SECONDS} s`) : x('Run the load test', 'Jalankan ujian beban')}</button>
        {loadStatus}
      </section>

      <section><h3 className="text-base">{x('Notebook', 'Buku nota')}</h3>
        {s.report && isSettled(s) && <p className="mt-2 text-sm"><b className="font-semibold">{x('Last start', 'Permulaan terakhir')}.</b> {outcome(s.report.outcome)}</p>}
        {notes.length ? <ul className="mt-2 space-y-2 text-sm">{notes.map((n) => <li key={n.key}><b className="font-semibold">{n.name}.</b> <span className="text-muted">{l(n.text)}</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">{x('Select parts and connectors in the computer. What you see is written down here.', 'Pilih bahagian dan penyambung dalam komputer. Apa yang anda lihat ditulis di sini.')}</p>}
      </section>

      <section className="border-t border-line pt-4"><h3 className="text-base">{x('Stuck?', 'Tersekat?')}</h3>
        <div className="mt-2 space-y-2 text-sm">{hintText.slice(0, hints).map((h, i) => <p key={i}><b className="font-semibold">{x('Hint', 'Petunjuk')} {i + 1}.</b> {l(h)}</p>)}</div>
        {hints < 3 && <button type="button" data-testid="hint" className="btn btn-sm mt-2" onClick={() => setHints(hints + 1)}>{x(`Show hint ${hints + 1}, minus ${order ? 6 : 10} points`, `Tunjuk petunjuk ${hints + 1}, tolak ${order ? 6 : 10} mata`)}</button>}
      </section>
    </div>
  );

  return (
    <Simulator mode={l(mission.title)} exit={home} left={<Inventory />} leftLabel={x('Spare parts', 'Alat ganti')} tab={tab} onTab={setTab} heat={load === 'running' ? { cpu: th.state.cpuC, gpu: th.state.gpuC } : undefined}
      progress={{ value: result !== null ? 1 : steps.filter((q) => q.ok).length / steps.length, label: challenge ? x('Challenge', 'Cabaran') : x(`Job ${mission.n} of ${(order ? careerJobs : missions).length}`, `Tugas ${mission.n} daripada ${(order ? careerJobs : missions).length}`) }}
      tabs={[
        { id: 'job', label: x('Job', 'Tugas'), content: job },
        { id: 'tools', label: x('Tools', 'Alat'), content: <><DiagnosticTools thermal={th.state} onNote={(key, name, text) => { addNote(key, name, text); if (key.startsWith('tool-')) setUsed((u) => (u.includes(key) ? u : [...u, key])); }} load={{ run: (w) => { runLoad(w); setUsed((u) => (u.includes(w) ? u : [...u, w])); }, busy: load === 'running', ready: booted, status: loadStatus }} />{th.samples.length > 1 && <div className="px-4 pb-4"><TempChart samples={th.samples} limit={THROTTLE_C} /></div>}</> },
        { id: 'part', label: x('Selection', 'Pilihan'), content: <SelectionPanel /> },
        { id: 'result', label: x('Power-on', 'Kuasa'), content: <div><DiagnosisPanel reveal="none" />{s.running && isSettled(s) && s.report!.biosAccessible && !s.biosOpen && <div className="px-4 pb-4"><button type="button" className="btn w-full" onClick={() => s.set({ biosOpen: true })}>{x('Enter the BIOS', 'Masuk ke BIOS')}</button></div>}</div> },
      ]} />
  );
}
