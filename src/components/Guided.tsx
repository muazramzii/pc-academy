'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getStage, stages } from '@/data/stages';
import { assemblyGraph } from '@/sim/assembly';
import { applyAll, prerequisites, solveStage, taskDone, type Stage, isNeeded } from '@/sim/guide';
import { checkCompatibility, partsFromBuild } from '@/sim/compat';
import { useGuide } from '@/store/guide';
import { useProgress } from '@/store/progress';
import { prefersReducedMotion, useHydrated, useLang } from '@/store/settings';
import { isSettled, useWorkshop } from '@/store/workshop';
import { play } from '@/lib/sound';
import { soundOf } from '@/sim/sounds';
import { ChecksPanel, DiagnosisPanel, SelectionPanel } from './sim/Panels';
import { Simulator } from './sim/Simulator';
import { TaskList, placeOf, useRunState } from './sim/Tasks';
import { Dialog, Mark } from './ui';

/** Parts laid out on the desk until they are used. */
const TRAY = [...new Set(stages.flatMap((q) => q.tasks.flatMap((t) => (t.solve ?? []).flatMap((a) => (a.type === 'install' ? [a.id] : [])))))].flatMap((id) => (id.startsWith('ddr') ? [id, id] : [id]));
const requires = (id: string) => assemblyGraph.find((s) => s.id === id)!.requires;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function useStatus() {
  const { done, prepared } = useGuide();
  const has = (id: string) => done.includes(id) || prepared.includes(id);
  return (id: string) => (done.includes(id) ? 'done' : prepared.includes(id) ? 'prepared' : requires(id).every(has) ? 'open' : 'locked') as 'done' | 'prepared' | 'open' | 'locked';
}

export function Guided() {
  const { x, l } = useLang(); const s = useWorkshop(); const g = useGuide(); const run = useRunState(); const status = useStatus();
  const ready = useHydrated((h) => h.ready); const [tab, setTab] = useState('guide'); const [map, setMap] = useState(false); const [show, setShow] = useState<number | null>(null);
  const stop = useRef(false); const live = useRef(false);
  const stage = getStage(g.stage)!; const key = (t: string) => `${stage.id}/${t}`;
  const answered = g.answered.filter((a) => a.startsWith(`${stage.id}/`)).map((a) => a.slice(stage.id.length + 1));

  useEffect(() => {
    if (!ready) return;
    void useGuide.persist.rehydrate(); const st = useGuide.getState();
    if (!st.starts[st.stage]) st.set({ starts: { ...st.starts, [st.stage]: st.build } });
    useWorkshop.getState().start('guided', st.build); live.current = true;
    return () => { stop.current = true; live.current = false; };
  }, [ready]);
  useEffect(() => { if (live.current && show === null) useGuide.getState().set({ build: s.build }); }, [s.build, show]);
  useEffect(() => { if (s.report && isSettled(s) && s.report.outcome !== 'os' && !(s.report.outcome === 'no-boot-device' && g.stage === 'inspect')) setTab('result'); }, [s.step, s.report]); // eslint-disable-line react-hooks/exhaustive-deps

  const locked = status(stage.id) === 'locked'; const finished = !locked && stage.tasks.every((t) => taskDone(t, s.build, run, answered));
  useEffect(() => {
    if (!finished || show !== null || !live.current) return;
    const st = useGuide.getState(); if (st.done.includes(stage.id)) return;
    st.set({ done: [...st.done, stage.id], prepared: st.prepared.filter((p) => p !== stage.id) }); useProgress.getState().completeStage(stage.id); play('complete');
  }, [finished, stage.id, show]);

  const open = (id: string) => { if (show !== null) return; const st = useGuide.getState(); s.drop(); st.set({ stage: id, starts: st.starts[id] && st.done.includes(id) ? st.starts : { ...st.starts, [id]: s.build } }); setTab('guide'); setMap(false); };
  const restart = () => {
    const st = useGuide.getState(); const from = st.starts[stage.id];
    s.start('guided', from ?? s.build); st.set({ answered: st.answered.filter((a) => !a.startsWith(`${stage.id}/`)), done: st.done.filter((d) => d !== stage.id) });
  };
  const prepare = () => {
    const need = prerequisites(stage.id).filter((id) => ['locked', 'open'].includes(status(id)));
    const build = need.reduce((b, id) => solveStage(getStage(id)!, b), s.build);
    s.start('guided', build); g.set({ prepared: [...g.prepared, ...need], build, starts: { ...g.starts, [stage.id]: build } });
  };

  /** Plays the stage on a copy of the build, then hands the original back. */
  const demonstrate = async () => {
    const before = s.build; const W = useWorkshop; const pace = prefersReducedMotion() ? 700 : 1250; stop.current = false;
    let b = g.starts[stage.id] ?? before; if (s.running) s.shutDown();
    const list = stage.tasks.filter((t) => t.solve?.length); setTab('guide');
    W.setState({ build: b, held: null, selected: null, message: null });
    for (let i = 0; i < list.length && !stop.current; i++) {
      setShow(i); const t = list[i]; W.getState().look(t.at ?? null, placeOf(t)); await wait(pace);
      for (const a of t.solve!) {
        if (stop.current) break;
        if (!isNeeded(b, a)) continue;
        if (a.type === 'install') {
          W.getState().pickUp(a.id); W.getState().look({ slot: a.slot }, a.place); await wait(pace);
          while (W.getState().held && W.getState().held!.turns !== 0 && !stop.current) { W.getState().rotate(); await wait(420); }
          await wait(500);
        }
        b = applyAll(b, [a]); W.setState({ build: b, held: null }); play(soundOf(a, { ok: true, code: 'ok', build: b })); await wait(t.solve!.length > 3 ? pace / 2.5 : pace);
      }
    }
    if (live.current) { W.setState({ build: before, held: null, message: { text: { en: 'That was the demonstration. Now try it yourself.', ms: 'Itu demonstrasinya. Sekarang cuba sendiri.' }, tone: 'info', n: Date.now() } }); const t = stage.tasks.find((q) => !taskDone(q, before, run, answered)); W.getState().look(t?.at ?? null, t && placeOf(t)); }
    setShow(null);
  };
  const demoSteps = stage.tasks.filter((t) => t.solve?.length);
  const next = stages.filter((q) => status(q.id) === 'open' && q.id !== stage.id);
  const bad = checkCompatibility(partsFromBuild(s.build)).filter((r) => r.status === 'incompatible' || r.status === 'firmware').length;

  const guide = (
    <div className="space-y-5 p-4" data-stage={stage.id}>
      <div><h2 className="text-2xl">{l(stage.title)}</h2><p className="mt-2 text-muted">{l(stage.objective)}</p></div>
      {show !== null ? (
        <div className="space-y-3 rounded-md bg-surface p-4" data-testid="demonstration" aria-live="polite"><p className="text-sm text-muted">{x(`Demonstration, step ${show + 1} of ${demoSteps.length}`, `Demonstrasi, langkah ${show + 1} daripada ${demoSteps.length}`)}</p><p className="font-semibold">{l(demoSteps[show].label)}</p>{demoSteps[show].help && <p className="text-sm text-muted">{l(demoSteps[show].help!)}</p>}<button type="button" className="btn w-full" onClick={() => { stop.current = true; }}>{x('Stop and try it yourself', 'Berhenti dan cuba sendiri')}</button></div>
      ) : locked ? (
        <div className="space-y-3 rounded-md bg-surface p-4"><p className="font-semibold">{x('This stage needs parts from earlier stages', 'Peringkat ini memerlukan bahagian dari peringkat terdahulu')}</p><ul className="space-y-1 text-sm">{requires(stage.id).map((r) => <li key={r} className="flex gap-2"><Mark tone={['done', 'prepared'].includes(status(r)) ? 'ok' : 'muted'} /><button type="button" className="link" onClick={() => open(r)}>{l(getStage(r)!.title)}</button></li>)}</ul><button type="button" className="btn btn-primary w-full" data-testid="prepare" onClick={prepare}>{x('Prepare the parts for me', 'Sediakan bahagian untuk saya')}</button><p className="text-sm text-muted">{x('Prepared stages do not count towards your progress. You can go back to them.', 'Peringkat yang disediakan tidak dikira dalam kemajuan. Anda boleh kembali kepadanya.')}</p></div>
      ) : (
        <>
          <TaskList key={stage.id} tasks={stage.tasks} answered={answered} onAnswer={(id) => { const st = useGuide.getState(); if (!st.answered.includes(key(id))) st.set({ answered: [...st.answered, key(id)] }); }} />
          {finished && <div className="space-y-3 rounded-md border border-line p-4" data-testid="stage-done"><p className="flex gap-2 font-semibold"><Mark tone="ok" />{x('Stage complete', 'Peringkat selesai')}</p>{next.length ? <><p className="text-sm text-muted">{x('Any of these can come next.', 'Mana-mana ini boleh menyusul.')}</p>{next.slice(0, 4).map((n, i) => <button key={n.id} type="button" className={`btn w-full ${i ? '' : 'btn-primary'}`} data-next={n.id} onClick={() => open(n.id)}>{l(n.title)}</button>)}</> : stages.every((q) => ['done', 'prepared'].includes(status(q.id))) ? <><p className="text-sm">{x('Every stage is finished. You built a complete computer and started it.', 'Semua peringkat selesai. Anda membina komputer lengkap dan menghidupkannya.')}</p><Link href="/troubleshoot" className="btn btn-primary w-full">{x('Try a repair mission', 'Cuba misi pembaikan')}</Link></> : null}</div>}
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            {demoSteps.length > 0 && <button type="button" className="btn btn-sm" data-testid="show-me" disabled={s.running} onClick={() => void demonstrate()}>{x('Show me how', 'Tunjukkan cara')}</button>}
            <button type="button" className="btn btn-sm" disabled={!s.past.length || s.running} onClick={s.undo}>{x('Undo', 'Buat asal')}</button>
            <button type="button" className="btn btn-sm" data-testid="restart-stage" onClick={restart}>{x('Restart this stage', 'Mula semula peringkat')}</button>
          </div>
        </>
      )}
    </div>
  );

  return (
    <>
      <Simulator mode={x('Guided build', 'Binaan berpandu')} exit="/" progress={{ value: g.done.length / stages.length, label: x(`${g.done.length} of ${stages.length} stages`, `${g.done.length} daripada ${stages.length} peringkat`) }} tray={TRAY} tab={tab} onTab={setTab}
        left={<StageList stage={stage.id} open={open} onMap={() => setMap(true)} />} leftLabel={x('Stages', 'Peringkat')}
        tabs={[
          { id: 'guide', label: x('Guide', 'Panduan'), content: guide },
          { id: 'learn', label: x('Learn', 'Belajar'), content: <Learn stage={stage} /> },
          { id: 'part', label: x('Selection', 'Pilihan'), content: <SelectionPanel /> },
          s.report ? { id: 'result', label: x('Power-on', 'Kuasa'), content: <DiagnosisPanel /> } : { id: 'checks', label: x('Checks', 'Semakan'), count: bad, tone: 'err', content: <ChecksPanel /> },
        ]} />
      <Dialog open={map} onClose={() => setMap(false)} title={x('Build map', 'Peta binaan')} wide><BuildMap current={stage.id} open={open} /></Dialog>
    </>
  );
}

function StageList({ stage, open, onMap }: { stage: string; open: (id: string) => void; onMap: () => void }) {
  const { x, l } = useLang(); const status = useStatus(); const clear = useGuide((g) => g.clear);
  return (
    <>
      <div className="flex gap-2 border-b border-line p-3"><button type="button" className="btn btn-sm flex-1" data-testid="map" onClick={onMap}>{x('Build map', 'Peta binaan')}</button><button type="button" className="btn btn-sm btn-quiet" onClick={() => { if (confirm(x('Start the guided build again? Your finished stages in this build are cleared. Your overall progress stays.', 'Mula semula binaan berpandu? Peringkat siap dalam binaan ini dikosongkan. Kemajuan keseluruhan kekal.'))) { clear(); useWorkshop.getState().start('guided', useGuide.getState().build); } }}>{x('Start over', 'Mula semula')}</button></div>
      <ol className="scroll-thin min-h-0 flex-1 overflow-y-auto p-2">
        {stages.map((q, i) => { const st = status(q.id); const need = requires(q.id).filter((r) => !['done', 'prepared'].includes(status(r)));
          return <li key={q.id}><button type="button" data-stage-link={q.id} data-status={st} aria-current={q.id === stage ? 'step' : undefined} onClick={() => open(q.id)} className={`flex w-full items-start gap-2.5 rounded-sm px-2.5 py-2 text-left text-sm ${q.id === stage ? 'bg-surface font-semibold' : 'hover:bg-surface'}`}>{st === 'done' ? <Mark tone="ok" /> : <span className="w-4 shrink-0 text-center tabular-nums text-muted">{i + 1}</span>}<span className={st === 'locked' ? 'text-muted' : ''}>{l(q.title)}{st === 'locked' && <span className="block text-xs font-normal">{x('Needs', 'Perlu')} {need.map((r) => l(getStage(r)!.title)).join(', ')}</span>}{st === 'prepared' && <span className="block text-xs font-normal text-muted">{x('Prepared for you', 'Disediakan untuk anda')}</span>}{st === 'done' && <span className="sr-only">{x(', done', ', selesai')}</span>}</span></button></li>; })}
      </ol>
    </>
  );
}

function Learn({ stage }: { stage: Stage }) {
  const { x, l } = useLang();
  return (
    <div className="space-y-6 p-4">
      <section><h3>{x('Tools', 'Alat')}</h3><p className="mt-1.5 text-muted">{stage.tools.length ? stage.tools.map(l).join(', ') : x('Your hands are enough.', 'Tangan anda sudah cukup.')}</p></section>
      <section className="flex gap-2.5"><Mark tone="warn" /><div><h3>{x('Safety', 'Keselamatan')}</h3><p className="mt-1.5 text-muted">{l(stage.safety)}</p></div></section>
      {stage.explain.map((e) => <section key={e.h.en}><h3>{l(e.h)}</h3><p className="mt-1.5 text-muted">{l(e.b)}</p></section>)}
      <section><h3>{x('Common mistakes', 'Kesilapan biasa')}</h3><dl className="mt-2 divide-y divide-line border-y border-line text-sm">{stage.mistakes.map((m) => <div key={m.what.en} className="py-2.5"><dt className="font-semibold">{l(m.what)}</dt><dd className="mt-0.5 text-muted">{l(m.result)}</dd></div>)}</dl></section>
      <Link href={`/academy/${stage.lesson}`} className="btn w-full">{x('Read the related lesson', 'Baca pelajaran berkaitan')}</Link>
    </div>
  );
}

/** Which stages depend on which. Reads left to right. */
function BuildMap({ current, open }: { current: string; open: (id: string) => void }) {
  const { x, l } = useLang(); const status = useStatus();
  const depth = (id: string): number => { const r = requires(id); return r.length ? Math.max(...r.map(depth)) + 1 : 0; };
  const cols: string[][] = []; assemblyGraph.forEach((n) => { (cols[depth(n.id)] ??= []).push(n.id); });
  const W = 142; const H = 62; const GAP = 34; const rows = Math.max(...cols.map((c) => c.length)); const high = rows * H;
  const at = (id: string) => { const c = depth(id); const col = cols[c]; return { x: c * W, y: (high - col.length * H) / 2 + col.indexOf(id) * H + 8 }; };
  return (
    <div>
      <p className="mb-4 text-muted">{x('A stage opens when every stage that leads into it is finished. Anything open can be done in the order you like.', 'Satu peringkat dibuka apabila semua peringkat sebelumnya selesai. Yang terbuka boleh dibuat mengikut urutan pilihan anda.')}</p>
      <div className="overflow-x-auto pb-2"><div className="relative" style={{ width: cols.length * W - GAP, height: high }}>
        <svg className="absolute inset-0 text-muted" width={cols.length * W} height={high} aria-hidden="true">{assemblyGraph.flatMap((n) => n.requires.map((r) => { const a = at(r); const b = at(n.id); const x1 = a.x + W - GAP; const y1 = a.y + 23; const y2 = b.y + 23; const ok = status(r) === 'done' || status(r) === 'prepared'; return <path key={r + n.id} d={`M${x1} ${y1} C${x1 + 22} ${y1} ${b.x - 22} ${y2} ${b.x} ${y2}`} fill="none" stroke="currentColor" strokeWidth={ok ? 2 : 1.2} strokeDasharray={ok ? undefined : '3 4'} opacity={ok ? 0.95 : 0.55} />; }))}</svg>
        {assemblyGraph.map((n) => { const p = at(n.id); const st = status(n.id); return <button key={n.id} type="button" onClick={() => open(n.id)} aria-current={n.id === current ? 'step' : undefined} className={`absolute flex h-[46px] items-center gap-1.5 rounded-sm border px-2 text-left text-xs font-semibold leading-tight hover:bg-raised ${n.id === current ? 'border-accent' : 'border-line'} ${st === 'locked' ? 'bg-panel text-muted' : 'bg-surface'}`} style={{ left: p.x, top: p.y, width: W - GAP }}>{st === 'done' && <Mark tone="ok" className="mt-0" />}{l(getStage(n.id)!.title)}<span className="sr-only">{st === 'locked' ? x(', locked', ', dikunci') : st === 'open' ? x(', open', ', terbuka') : ''}</span></button>; })}
      </div></div>
    </div>
  );
}
