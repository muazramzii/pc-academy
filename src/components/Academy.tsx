'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { courseOf, courses, getLesson, lessons } from '@/data/lessons';
import { getPart } from '@/data/hardware';
import { useProgress } from '@/store/progress';
import { useHydrated, useLang } from '@/store/settings';
import { Diagram } from './Diagram';
import { Question } from './Quiz';
import { Mark, PageHead, Toggle } from './ui';

const Loading = () => { const { x } = useLang(); return <p role="status" className="absolute inset-0 grid place-items-center text-sm text-muted">{x('Loading 3D models', 'Memuatkan model 3D')}</p>; };
const PartStage = dynamic(() => import('@/scene/PartStage'), { ssr: false, loading: Loading });

export function AcademyIndex() {
  const { x, l } = useLang(); const done = useProgress((p) => p.lessons); const next = lessons.find((q) => !done.includes(q.id));
  return (
    <>
      <PageHead title={x('Learning academy', 'Akademi pembelajaran')} aside={next && <Link href={`/academy/${next.id}`} className="btn btn-primary btn-lg">{done.length ? x('Continue learning', 'Sambung belajar') : x('Start with lesson one', 'Mula dengan pelajaran satu')}</Link>}>
        <p>{x('Short lessons with a 3D part, a diagram, a task in the simulator and a knowledge check.', 'Pelajaran ringkas dengan bahagian 3D, rajah, tugasan dalam simulator dan semakan pengetahuan.')}</p>
        <p className="mt-3 text-base" data-testid="lesson-count">{x(`${done.length} of ${lessons.length} lessons finished`, `${done.length} daripada ${lessons.length} pelajaran selesai`)}</p>
      </PageHead>
      <div className="wrap space-y-14 pb-24">
        {courses.map((c) => { const n = c.lessons.filter((q) => done.includes(q.id)).length;
          return (
            <section key={c.id} id={c.id} className="grid scroll-mt-24 gap-x-12 gap-y-5 lg:grid-cols-[17rem_1fr]">
              <div><h2 className="text-2xl">{l(c.title)}</h2><p className="mt-2 text-muted">{l(c.about)}</p><p className="mt-3 text-sm tabular-nums">{n === c.lessons.length ? x('Course finished', 'Kursus selesai') : x(`${n} of ${c.lessons.length} finished`, `${n} daripada ${c.lessons.length} selesai`)}</p></div>
              <ol className="grid content-start gap-x-10 border-t border-line sm:grid-cols-2">
                {c.lessons.map((q) => <li key={q.id} className="border-b border-line"><Link href={`/academy/${q.id}`} data-lesson-link={q.id} className="group flex h-full gap-3 py-3.5"><Mark tone={done.includes(q.id) ? 'ok' : 'muted'} /><span><span className="font-semibold group-hover:underline">{l(q.title)}</span>{done.includes(q.id) && <span className="sr-only">{x(', finished', ', selesai')}</span>}<span className="mt-0.5 block text-sm text-muted">{l(q.intro)}</span></span></Link></li>)}
              </ol>
            </section>
          ); })}
      </div>
    </>
  );
}

export function LessonPage({ id }: { id: string }) {
  const { x, l } = useLang(); const ready = useHydrated((s) => s.ready); const q = getLesson(id)!; const c = courseOf(id)!; const part = getPart(q.model.part);
  const done = useProgress((p) => p.lessons.includes(id)); const [explode, setExplode] = useState(q.model.explode); const [see, setSee] = useState(!!q.model.see);
  const [tried, setTried] = useState<number[][]>(q.quiz.map(() => []));
  const i = lessons.indexOf(q); const prev = lessons[i - 1]; const next = lessons[i + 1]; const passed = tried.every((t, k) => t.includes(q.quiz[k].answer));
  useEffect(() => { if (passed) useProgress.getState().completeLesson(id); }, [passed, id]);
  return (
    <article data-lesson={id}>
      <header className="wrap pb-8 pt-10 md:pt-14">
        <p className="text-muted"><Link href={`/academy#${c.id}`} className="link">{l(c.title)}</Link>, {x(`lesson ${c.lessons.indexOf(q) + 1} of ${c.lessons.length}`, `pelajaran ${c.lessons.indexOf(q) + 1} daripada ${c.lessons.length}`)}</p>
        <h1 className="mt-3 max-w-3xl text-4xl md:text-5xl">{l(q.title)}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{l(q.intro)}</p>
        {done && <p className="mt-4 flex gap-2" data-testid="lesson-done"><Mark tone="ok" />{x('You have finished this lesson.', 'Anda telah menyelesaikan pelajaran ini.')}</p>}
      </header>
      <div className="wrap grid items-start gap-x-14 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
        <section aria-label={x('3D model', 'Model 3D')} className="lg:sticky lg:top-20">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-panel">
            {ready ? <PartStage id={part.id} explode={explode} see={see} spin={part.category === 'cooler' || part.category === 'fan' || part.category === 'gpu'} className="absolute inset-0" label={x(`3D model: ${part.name}. Drag to turn it.`, `Model 3D: ${part.name}. Seret untuk memutar.`)}
              fallback={<p className="grid h-full place-items-center p-8 text-center text-muted">{x('3D is not available in this browser. The diagram below shows the same idea.', '3D tidak tersedia dalam pelayar ini. Rajah di bawah menunjukkan idea yang sama.')}</p>} /> : <Loading />}
          </div>
          <div className="mt-4 grid items-center gap-x-8 gap-y-1 sm:grid-cols-2">
            <label className="block text-sm font-semibold">{x('Take apart', 'Leraikan')}<input type="range" min={0} max={1} step={0.02} value={explode} onChange={(e) => setExplode(Number(e.target.value))} className="mt-2 w-full" /></label>
            <Toggle checked={see} onChange={setSee} label={x('See through the shell', 'Lihat melalui kulit luar')} />
          </div>
          <p className="mt-2 text-sm text-muted">{part.name}. {x('A simplified model made for this course.', 'Model ringkas yang dibuat untuk kursus ini.')} <Link href={`/explorer?part=${part.id}`} className="link">{x('Open it in the explorer', 'Buka dalam peneroka')}</Link></p>
        </section>
        <div className="space-y-7 lg:pt-2">{q.points.map((p) => <section key={p.h.en}><h2 className="text-xl">{l(p.h)}</h2><p className="mt-1.5 max-w-prose text-muted">{l(p.b)}</p></section>)}</div>
      </div>
      <section className="wrap mt-16"><h2 className="text-2xl">{x('How it fits together', 'Bagaimana ia berhubung')}</h2><div className="mt-5 max-w-4xl"><Diagram id={q.diagram} /></div></section>
      <div className="mt-16 border-y border-line bg-panel"><section className="wrap flex flex-wrap items-center justify-between gap-x-12 gap-y-5 py-10"><div className="max-w-xl"><h2 className="text-2xl">{x('Try it', 'Cuba sendiri')}</h2><p className="mt-2 text-muted">{l(q.exercise)}</p></div><Link href={q.href} className="btn btn-lg" data-testid="exercise">{x('Open the exercise', 'Buka latihan')}</Link></section></div>
      <section className="wrap mt-16 pb-8"><div className="max-w-3xl"><h2 className="text-2xl">{x('Check what you know', 'Semak pengetahuan anda')}</h2><p className="mt-2 text-muted">{x('Answer both questions correctly to finish the lesson. You can try as often as you like.', 'Jawab kedua-dua soalan dengan betul untuk menyelesaikan pelajaran. Anda boleh cuba seberapa kerap.')}</p>
        <div className="mt-7 space-y-9">{q.quiz.map((z, k) => <Question key={k} n={k} quiz={z} tried={tried[k]} onTry={(o) => setTried((all) => all.map((t, j) => (j === k ? [...t, o] : t)))} />)}</div>
        {passed && <p className="mt-6 flex gap-2 font-semibold" role="status" data-testid="lesson-passed"><Mark tone="ok" />{x('Lesson finished.', 'Pelajaran selesai.')}</p>}</div></section>
      <nav aria-label={x('Lessons', 'Pelajaran')} className="wrap flex flex-wrap justify-between gap-3 border-t border-line pb-20 pt-6">
        {prev ? <Link href={`/academy/${prev.id}`} className="btn">{x('Previous', 'Sebelumnya')}: {l(prev.title)}</Link> : <span />}
        {next ? <Link href={`/academy/${next.id}`} className={`btn ${passed ? 'btn-primary' : ''}`}>{x('Next', 'Seterusnya')}: {l(next.title)}</Link> : <Link href="/challenges" className="btn">{x('Test yourself in the challenge center', 'Uji diri di pusat cabaran')}</Link>}
      </nav>
    </article>
  );
}
