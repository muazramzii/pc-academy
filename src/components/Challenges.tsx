'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { drawQuiz, getList, handsOn, knowledge, listComplete, lists, listScore, listSolved, type QuizItem } from '@/data/challenges';
import { getLesson } from '@/data/lessons';
import { checkCompatibility, type PartsList } from '@/sim/compat';
import type { L } from '@/sim/types';
import { useProgress } from '@/store/progress';
import { useHydrated, useLang } from '@/store/settings';
import { CATEGORY_LABEL } from './sim/Inventory';
import { CompatResults, PartsPicker } from './PartsPicker';
import { Question } from './Quiz';
import { Mark, PageHead } from './ui';

function Row({ id, title, about }: { id: string; title: L; about: L }) {
  const { x, l } = useLang(); const best = useProgress((p) => p.challenges);
  return (
    <li><Link href={`/challenges/${id}`} data-challenge-link={id} className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-4 hover:bg-panel"><span><span className="font-semibold group-hover:underline">{l(title)}</span><span className="mt-0.5 block max-w-prose text-sm text-muted">{l(about)}</span></span><span className="flex gap-1.5 text-sm tabular-nums">{best[id] !== undefined ? <><Mark tone="ok" />{x(`Best ${best[id]}`, `Terbaik ${best[id]}`)}</> : <span className="text-muted">{x('Not tried', 'Belum dicuba')}</span>}</span></Link></li>
  );
}
const Group = ({ title, about, children }: { title: string; about: string; children: React.ReactNode }) => <section className="grid gap-x-12 gap-y-5 lg:grid-cols-[15rem_1fr]"><div><h2 className="text-2xl">{title}</h2><p className="mt-2 text-muted">{about}</p></div><ul className="divide-y divide-line border-y border-line">{children}</ul></section>;

export function ChallengeIndex() {
  const { x } = useLang(); const best = useProgress((p) => p.challenges); const all = [...handsOn, knowledge, ...lists]; const n = all.filter((c) => best[c.id] !== undefined).length;
  return (
    <>
      <PageHead title={x('Challenge center', 'Pusat cabaran')}>
        <p>{x('Tests without a guide. Accuracy and safe work count. Time never does.', 'Ujian tanpa panduan. Ketepatan dan kerja selamat dikira. Masa tidak dikira.')}</p>
        <p className="mt-3 text-base">{x(`${n} of ${all.length} completed`, `${n} daripada ${all.length} selesai`)}</p>
      </PageHead>
      <div className="wrap space-y-14 pb-24">
        <Group title={x('In the workshop', 'Dalam bengkel')} about={x('Hands-on work on a 3D computer.', 'Kerja amali pada komputer 3D.')}>{handsOn.map((c) => <Row key={c.id} {...c} />)}</Group>
        <Group title={x('Broken parts lists', 'Senarai bahagian bermasalah')} about={x('Each list has at least one part that cannot work. Repair it without touching what the customer wants to keep.', 'Setiap senarai ada sekurang-kurangnya satu bahagian yang tidak berfungsi. Betulkan tanpa menukar apa yang mahu dikekalkan pelanggan.')}>{lists.map((c) => <Row key={c.id} id={c.id} title={c.title} about={c.brief} />)}</Group>
        <Group title={x('On paper', 'Bertulis')} about={x('What have you kept from the lessons?', 'Apa yang anda ingat daripada pelajaran?')}><Row {...knowledge} /></Group>
      </div>
    </>
  );
}

const Back = () => { const { x } = useLang(); return <Link href="/challenges" className="link">{x('Challenge center', 'Pusat cabaran')}</Link>; };

export function ListChallenge({ id }: { id: string }) {
  const c = getList(id)!; const { x, l } = useLang(); const [parts, setParts] = useState<PartsList>(c.start); const [checks, setChecks] = useState(0); const [checked, setChecked] = useState<PartsList | null>(null); const [score, setScore] = useState<number | null>(null);
  const next = lists[lists.indexOf(c) + 1]; const fresh = checked === parts; const kept = c.locked.map((k) => l(CATEGORY_LABEL[k]));
  const check = () => { const n = checks + 1; setChecks(n); setChecked(parts); if (listSolved(parts)) { const s = listScore(n); setScore(s); useProgress.getState().completeChallenge(id, s); } };
  const results = checked ? checkCompatibility(checked) : []; const bad = results.filter((r) => r.status === 'incompatible');
  return (
    <div data-challenge={id}>
      <header className="wrap pb-8 pt-10 md:pt-14"><p className="text-muted"><Back /></p><h1 className="mt-3 text-4xl md:text-5xl">{l(c.title)}</h1><p className="mt-4 max-w-2xl text-lg text-muted">{l(c.brief)}</p><p className="mt-3">{x('Must stay', 'Mesti dikekalkan')}: {kept.join(', ')}</p></header>
      <div className="wrap grid items-start gap-x-14 gap-y-10 pb-24 lg:grid-cols-[1.1fr_1fr]">
        <section aria-label={x('Parts', 'Bahagian')}><PartsPicker parts={parts} onChange={(p) => { if (score === null) setParts(p); }} locked={c.locked} hints={false} /></section>
        <section aria-label={x('Result', 'Keputusan')} className="lg:sticky lg:top-20" data-testid="list-result" data-solved={score !== null}>
          {score !== null ? (
            <div role="status"><h2 className="flex gap-3 text-2xl"><Mark tone="ok" className="size-6" />{x(`Solved with ${score} points`, `Selesai dengan ${score} mata`)}</h2><p className="mt-2 text-muted">{x(`You needed ${checks} ${checks === 1 ? 'check' : 'checks'}. Every part now fits the others.`, `Anda memerlukan ${checks} semakan. Setiap bahagian kini sepadan.`)}</p>
              <div className="mt-5 flex flex-wrap gap-2">{next ? <Link href={`/challenges/${next.id}`} className="btn btn-primary">{x('Next list', 'Senarai seterusnya')}: {l(next.title)}</Link> : <Link href="/challenges" className="btn btn-primary">{x('Back to the challenges', 'Kembali ke cabaran')}</Link>}<button type="button" className="btn" onClick={() => { setParts(c.start); setChecks(0); setChecked(null); setScore(null); }}>{x('Try again', 'Cuba semula')}</button></div></div>
          ) : (
            <><h2 className="text-2xl">{x('Check the list', 'Semak senarai')}</h2><p className="mt-2 text-muted">{x('The first check is free. Every further check costs 15 points, so think it through first.', 'Semakan pertama percuma. Setiap semakan seterusnya menolak 15 mata, jadi fikir dahulu.')}</p>
              <button type="button" className="btn btn-primary mt-5" data-testid="check-list" disabled={!listComplete(parts) || fresh} onClick={check}>{x('Check now', 'Semak sekarang')}</button>
              <p className="mt-3 text-sm" role="status">{!listComplete(parts) ? x('Choose every part first. Graphics can stay empty.', 'Pilih semua bahagian dahulu. Grafik boleh dikosongkan.') : checked ? (fresh ? x(`${bad.length} ${bad.length === 1 ? 'problem' : 'problems'} left.`, `${bad.length} masalah lagi.`) : x('You changed the list since the last check.', 'Anda telah mengubah senarai sejak semakan terakhir.')) : ''}</p></>
          )}
          {checked && <div className="mt-6"><CompatResults results={score !== null ? results : bad} /></div>}
        </section>
      </div>
    </div>
  );
}

export function KnowledgeTest() {
  const { x, l } = useLang(); const ready = useHydrated((s) => s.ready); const [set, setSet] = useState<QuizItem[] | null>(null); const [answers, setAnswers] = useState<number[]>([]); const [at, setAt] = useState(0);
  const start = () => { const q = Number(new URLSearchParams(location.search).get('seed') ?? NaN); setSet(drawQuiz(Number.isFinite(q) ? q : Math.floor(Math.random() * 1e6))); setAnswers([]); setAt(0); };
  useEffect(() => { if (ready) start(); }, [ready]);
  const right = set ? answers.filter((a, i) => a === set[i].quiz.answer).length : 0; const finished = !!set && at >= set.length;
  useEffect(() => { if (finished) useProgress.getState().completeChallenge('knowledge', right * 10); }, [finished, right]);
  return (
    <div className="wrap pb-24 pt-10 md:pt-14" data-challenge="knowledge">
      <p className="text-muted"><Back /></p><h1 className="mt-3 text-4xl md:text-5xl">{l(knowledge.title)}</h1>
      {!set ? <p className="mt-6 text-muted" role="status">{x('Drawing questions', 'Memilih soalan')}</p> : finished ? (
        <div className="mt-8 max-w-3xl" data-testid="quiz-result"><h2 className="text-2xl">{x(`${right} of ${set.length} correct`, `${right} daripada ${set.length} betul`)}</h2>
          <p className="mt-2 text-muted">{right === set.length ? x('Every answer was right.', 'Semua jawapan betul.') : x('These lessons cover what you missed.', 'Pelajaran ini merangkumi apa yang anda terlepas.')}</p>
          <ul className="mt-6 divide-y divide-line border-y border-line">{set.map((q, i) => { const ok = answers[i] === q.quiz.answer; return <li key={i} className="flex gap-3 py-4"><Mark tone={ok ? 'ok' : 'err'} /><div><p className="font-semibold">{l(q.quiz.q)}</p><p className="mt-0.5 text-sm text-muted">{x('Answer', 'Jawapan')}: {l(q.quiz.options[q.quiz.answer].text)}. {l(q.quiz.options[q.quiz.answer].why)}</p>{!ok && <Link className="link mt-1 inline-block text-sm" href={`/academy/${q.lesson}`}>{x('Lesson', 'Pelajaran')}: {l(getLesson(q.lesson)!.title)}</Link>}</div></li>; })}</ul>
          <button type="button" className="btn btn-primary mt-6" onClick={start}>{x('Take another set', 'Cuba set lain')}</button></div>
      ) : (
        <div className="mt-8 max-w-3xl"><p className="mb-5 text-muted" aria-live="polite">{x(`Question ${at + 1} of ${set.length}`, `Soalan ${at + 1} daripada ${set.length}`)}</p>
          <Question key={at} n={at} quiz={set[at].quiz} once tried={answers[at] === undefined ? [] : [answers[at]]} onTry={(o) => setAnswers((a) => { const c = [...a]; c[at] = o; return c; })} />
          <button type="button" className="btn btn-primary mt-4" data-testid="next-question" disabled={answers[at] === undefined} onClick={() => setAt(at + 1)}>{at + 1 === set.length ? x('See the result', 'Lihat keputusan') : x('Next question', 'Soalan seterusnya')}</button></div>
      )}
    </div>
  );
}
