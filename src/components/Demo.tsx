'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { hintsFor } from '@/data/faults';
import { DEMO_TRAY, demoScenes, demoStart } from '@/data/demo';
import { taskDone } from '@/sim/guide';
import { levelOf } from '@/sim/scoring';
import { useProgress } from '@/store/progress';
import { useHydrated, useLang } from '@/store/settings';
import { useWorkshop } from '@/store/workshop';
import { BootSteps, SelectionPanel } from './sim/Panels';
import { Simulator } from './sim/Simulator';
import { TaskList, useRunState } from './sim/Tasks';
import { Meter } from './ui';

export function Demo() {
  const { x, l } = useLang(); const s = useWorkshop(); const ready = useHydrated((h) => h.ready); const run = useRunState();
  const [n, setN] = useState(0); const [answered, setAnswered] = useState<string[]>([]); const [tab, setTab] = useState('demo'); const [hints, setHints] = useState(0); const saved = useRef(false);
  const top = useRef<HTMLHeadingElement>(null);
  const restart = () => { useWorkshop.getState().start('demo', demoStart()); setN(0); setAnswered([]); setHints(0); saved.current = false; };
  useEffect(() => { if (ready) useWorkshop.getState().start('demo', demoStart()); }, [ready]);
  const scene = demoScenes[n]; const done = scene.tasks.every((t) => taskDone(t, s.build, run, answered));
  const go = (i: number) => {
    // One cable is left out on purpose. If the user already found it, unplug it so the lesson still works.
    if (demoScenes[i].id === 'failure' && useWorkshop.getState().build.cables.eps1 === 'on') { useWorkshop.getState().act({ type: 'disconnect', cable: 'eps1' }); s.say({ en: 'One cable was unplugged on purpose. See whether you can find it.', ms: 'Satu kabel dicabut dengan sengaja. Cuba cari.' }); }
    else s.select(null, false);
    setN(i); requestAnimationFrame(() => top.current?.focus());
  };
  const score = Math.max(20, 100 - s.stats.mistakes * 5 - s.stats.unsafe * 10 - hints * 10);
  const inBuild = Object.values(s.build.slots).map((i) => i.id); const parts = [...new Set(DEMO_TRAY)].reduce((k, id) => k + inBuild.filter((i) => i === id).length, 0);
  useEffect(() => { if (scene.id === 'complete' && !saved.current) { saved.current = true; useProgress.getState().completeDemo(score); useProgress.getState().update((p) => ({ repairs: p.repairs + 1 })); } }, [scene.id, score]);
  const xp = useProgress((p) => p.xp); const level = levelOf(xp);
  const finding = scene.id === 'failure' && answered.includes('read');

  const panel = (
    <div className="space-y-5 p-4" data-scene={scene.id}>
      <div><p className="text-sm text-muted">{x(`Scene ${n + 1} of ${demoScenes.length}`, `Babak ${n + 1} daripada ${demoScenes.length}`)}</p><h2 ref={top} tabIndex={-1} className="mt-1 text-2xl outline-none">{l(scene.title)}</h2><p className="mt-2 text-muted">{l(scene.text)}</p></div>
      {scene.tasks.length > 0 && <TaskList key={scene.id} tasks={scene.tasks} answered={answered} onAnswer={(id) => setAnswered((a) => (a.includes(id) ? a : [...a, id]))} assist={scene.id !== 'failure'} />}
      {(scene.id === 'boot' || scene.id === 'failure') && s.report && s.step >= 0 && <div><h3 className="mb-2 font-semibold">{x('Start-up sequence', 'Urutan permulaan')}</h3><BootSteps /></div>}
      {finding && !done && <div className="space-y-2 border-t border-line pt-4">{hintsFor('eps', 'post-fail').slice(0, hints).map((h, i) => <p key={i} className="text-sm"><b className="font-semibold">{x('Hint', 'Petunjuk')} {i + 1}.</b> {l(h)}</p>)}{hints < 3 && <button type="button" className="btn btn-sm" onClick={() => setHints(hints + 1)}>{x('Show hint', 'Tunjuk petunjuk')} {hints + 1}</button>}</div>}
      {scene.id === 'repair' && !answered.includes('off') && <button type="button" className="btn btn-primary w-full" data-act="isolate" onClick={s.isolatePower}>{x('Shut down and switch off', 'Matikan dan tutup suis')}</button>}
      {scene.learn && (done || scene.id === 'repair') && <div className="rounded-md border border-line p-3.5 text-sm"><h3 className="text-base">{l(scene.learn.h)}</h3><p className="mt-1.5 text-muted">{l(scene.learn.b)}</p></div>}
      {scene.id === 'complete' ? (
        <div className="space-y-5" data-testid="demo-complete">
          <Meter label={x('Completion score', 'Skor penyiapan')} value={score} text={`${score}/100`} tone="ok" />
          <dl className="divide-y divide-line border-y border-line text-sm">{([[x('Components installed', 'Komponen dipasang'), parts], [x('Errors discovered', 'Kesilapan ditemui'), 1 + s.stats.mistakes], [x('Errors corrected', 'Kesilapan dibetulkan'), 1 + s.stats.mistakes], [x('Hints used', 'Petunjuk digunakan'), hints], [x('Learning level', 'Tahap pembelajaran'), x(`Level ${level.level}, ${xp} XP`, `Tahap ${level.level}, ${xp} XP`)]] as [string, string | number][]).map(([k, v]) => <div key={k} className="flex justify-between py-2"><dt className="text-muted">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl>
          <Link href="/workshop" className="btn btn-primary btn-lg w-full">{x('Continue to full simulator', 'Teruskan ke simulator penuh')}</Link>
          <div className="flex gap-2"><Link href="/build" className="btn flex-1">{x('Guided build', 'Binaan berpandu')}</Link><button type="button" className="btn flex-1" onClick={restart}>{x('Play again', 'Main semula')}</button></div>
        </div>
      ) : (
        <div className="flex gap-2">
          {n > 0 && <button type="button" className="btn" onClick={() => go(n - 1)}>{x('Back', 'Kembali')}</button>}
          <button type="button" className={`btn flex-1 ${done ? 'btn-primary' : ''}`} disabled={!done} data-testid="next" onClick={() => go(n + 1)}>{n === 0 ? x('Begin', 'Mula') : n === demoScenes.length - 2 ? x('See your result', 'Lihat keputusan') : x('Next', 'Seterusnya')}{!done && <span className="sr-only">{x('. Finish the steps first.', '. Selesaikan langkah dahulu.')}</span>}</button>
        </div>
      )}
    </div>
  );
  return (
    <Simulator mode={x('Interactive demo', 'Demo interaktif')} exit="/" progress={{ value: n / (demoScenes.length - 1), label: l(scene.title) }} tray={DEMO_TRAY} toolbar={false} tab={tab} onTab={setTab}
      tabs={[{ id: 'demo', label: x('Demo', 'Demo'), content: panel }, { id: 'part', label: x('Selection', 'Pilihan'), content: <SelectionPanel /> }]} />
  );
}
