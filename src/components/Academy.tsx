'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { courseOf, courses, getLesson, lessons, OBJECTIVES, paths } from '@/data/lessons';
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
      <section className="wrap pb-16" aria-labelledby="paths"><h2 id="paths" className="text-2xl">{x('Choose a path', 'Pilih laluan')}</h2>
        <p className="mt-2 max-w-prose text-muted">{x('A path is the shortest route to a goal. The full courses below go deeper, and every finished lesson counts in both.', 'Laluan ialah cara terpendek ke satu matlamat. Kursus penuh di bawah lebih mendalam, dan setiap pelajaran yang selesai dikira dalam kedua-duanya.')}</p>
        <div className="mt-7 grid gap-x-12 gap-y-10 lg:grid-cols-3">{paths.map((p) => { const n = p.topics.filter((q) => done.includes(q.lesson)).length; const go = p.topics.find((q) => !done.includes(q.lesson));
          return (
            <section key={p.id} data-path={p.id} data-done={n} className="flex flex-col"><h3 className="text-xl">{l(p.title)}</h3><p className="mt-1.5 text-muted lg:min-h-18">{l(p.about)}</p>
              <ol className="mt-4 border-t border-line">{p.topics.map((q) => <li key={q.lesson} className="border-b border-line"><Link href={`/academy/${q.lesson}`} className="group flex gap-3 py-2.5"><Mark tone={done.includes(q.lesson) ? 'ok' : 'muted'} /><span className="group-hover:underline">{l(q.name)}{done.includes(q.lesson) && <span className="sr-only">, {x('finished', 'selesai')}</span>}</span></Link></li>)}</ol>
              <p className="mt-3 text-sm text-muted">{x('Practise in', 'Berlatih di')} {p.practice.map((q, i) => <span key={q.href}>{i > 0 && x(' and ', ' dan ')}<Link href={q.href} prefetch={false} className="link">{l(q.name)}</Link></span>)}.</p>
              <p className="mt-auto flex items-center justify-between gap-4 pt-4"><span className="text-sm tabular-nums">{x(`${n} of ${p.topics.length} finished`, `${n} daripada ${p.topics.length} selesai`)}</span>{go ? <Link href={`/academy/${go.lesson}`} className="btn btn-sm">{n ? x('Continue', 'Sambung') : x('Start this path', 'Mula laluan ini')}</Link> : <Link href="/progress#certificates" className="btn btn-sm">{x('Get the certificate', 'Dapatkan sijil')}</Link>}</p>
            </section>
          ); })}</div></section>
      <h2 className="wrap mb-8 text-3xl">{x('All courses', 'Semua kursus')}</h2>
      <div className="wrap space-y-14 pb-24">
        {courses.map((c) => { const n = c.lessons.filter((q) => done.includes(q.id)).length;
          return (
            <section key={c.id} id={c.id} className="grid scroll-mt-24 gap-x-12 gap-y-5 lg:grid-cols-[17rem_1fr]">
              <div><h3 className="text-2xl">{l(c.title)}</h3><p className="mt-2 text-muted">{l(c.about)}</p><p className="mt-3 text-sm tabular-nums">{n === c.lessons.length ? x('Course finished', 'Kursus selesai') : x(`${n} of ${c.lessons.length} finished`, `${n} daripada ${c.lessons.length} selesai`)}</p></div>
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
  const all = useProgress((p) => p.lessons); const inPath = paths.find((p) => p.topics.some((t) => t.lesson === id)); const pathDone = inPath?.topics.filter((t) => t.lesson === id || all.includes(t.lesson)).length; const onward = inPath?.topics.find((t) => t.lesson !== id && !all.includes(t.lesson));
  useEffect(() => { if (passed) useProgress.getState().completeLesson(id, (100 * tried.filter((t, k) => t[0] === q.quiz[k].answer).length) / q.quiz.length); }, [passed, id, tried, q]);
  return (
    <article data-lesson={id}>
      <header className="wrap pb-8 pt-10 md:pt-14">
        <p className="text-muted"><Link href={`/academy#${c.id}`} className="link">{l(c.title)}</Link>, {x(`lesson ${c.lessons.indexOf(q) + 1} of ${c.lessons.length}`, `pelajaran ${c.lessons.indexOf(q) + 1} daripada ${c.lessons.length}`)}</p>
        <h1 className="mt-3 max-w-3xl text-4xl md:text-5xl">{l(q.title)}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{l(q.intro)}</p>
        <p className="mt-4 max-w-2xl" data-testid="objective"><span className="font-semibold">{x('After this lesson you can:', 'Selepas pelajaran ini anda boleh:')}</span> {l(OBJECTIVES[id])}</p>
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
        {passed && <div className="mt-8 border-t border-line pt-6" role="status" data-testid="lesson-passed"><p className="flex gap-2 text-lg font-semibold"><Mark tone="ok" />{x('Lesson finished.', 'Pelajaran selesai.')}</p>
          <p className="mt-1.5 text-muted">{tried.every((t) => t.length === 1) ? x('Every first answer was right.', 'Semua jawapan pertama betul.') : x('You found every answer. The reasons under the wrong options are worth a second look.', 'Anda menemui setiap jawapan. Sebab di bawah pilihan yang salah berbaloi dibaca semula.')} {inPath && x(`That is ${pathDone} of ${inPath.topics.length} topics in the ${inPath.title.en.toLowerCase()} path.`, `Itu ${pathDone} daripada ${inPath.topics.length} topik dalam laluan ${inPath.title.ms.toLowerCase()}.`)}</p>
          {onward && <Link href={`/academy/${onward.lesson}`} className="btn btn-primary mt-4">{x('Next in this path', 'Seterusnya dalam laluan ini')}: {l(onward.name)}</Link>}</div>}</div></section>
      <nav aria-label={x('Lessons', 'Pelajaran')} className="wrap flex flex-wrap justify-between gap-3 border-t border-line pb-20 pt-6">
        {prev ? <Link href={`/academy/${prev.id}`} className="btn">{x('Previous', 'Sebelumnya')}: {l(prev.title)}</Link> : <span />}
        {next ? <Link href={`/academy/${next.id}`} className={`btn ${passed ? 'btn-primary' : ''}`}>{x('Next', 'Seterusnya')}: {l(next.title)}</Link> : <Link href="/challenges" className="btn">{x('Test yourself in the challenge center', 'Uji diri di pusat cabaran')}</Link>}
      </nav>
    </article>
  );
}
