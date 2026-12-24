'use client';
import Link from 'next/link';
import { career } from '@/data/career';
import { rankOf, RANKS } from '@/sim/career';
import { useProgress } from '@/store/progress';
import { useLang } from '@/store/settings';
import { Mark, Meter, PageHead } from './ui';

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

/** Work orders by level. A level opens after enough jobs in the one before it, or when the user asks for it. */
export function CareerBoard() {
  const { x, l } = useLang(); const done = useProgress((p) => p.career); const skip = useProgress((p) => p.marks.includes('career-open')); const mark = useProgress((p) => p.mark);
  const r = rankOf(done, career); const solved = career.filter((j) => done[j.id]).length; const open = (i: number) => skip || r.rank >= i; const next = career.find((j) => !done[j.id] && open(LEVELS.indexOf(j.level))) ?? career[0];
  const about = [x('One fault that you can see or measure from the outside.', 'Satu kerosakan yang boleh dilihat atau diukur dari luar.'), x('The computer partly works. Measure before you decide.', 'Komputer berfungsi sebahagian. Ukur sebelum membuat keputusan.'), x('Several causes, faults that come and go, and upgrades that do not fit.', 'Beberapa punca, kerosakan yang datang dan pergi, dan naik taraf yang tidak sepadan.')];
  return (
    <>
      <PageHead title={x('Repair shop', 'Kedai pembaikan')} aside={<Link href={`/career/${next.id}`} className="btn btn-primary btn-lg">{solved ? x('Take the next job', 'Ambil tugas seterusnya') : x('Take the first job', 'Ambil tugas pertama')}</Link>}>
        <p>{x('Customers bring closed computers. Reproduce the complaint, measure, name the cause, repair it, prove it, and write the report.', 'Pelanggan membawa komputer yang tertutup. Ulangi aduan, ukur, namakan punca, baiki, buktikan, dan tulis laporan.')}</p>
        <div className="mt-6 max-w-md" data-testid="rank" data-rank={r.rank}><p className="text-base">{x('Your rank:', 'Pangkat anda:')} <b className="font-semibold">{l(RANKS[r.rank].name)}</b></p>{r.rank < 3 && <div className="mt-2"><Meter label={x(`Jobs to ${RANKS[r.rank + 1].name.en}`, `Tugas ke ${RANKS[r.rank + 1].name.ms}`)} value={(r.have / r.need) * 100} text={`${r.have}/${r.need}`} /></div>}</div>
      </PageHead>
      <div className="wrap space-y-14 pb-24">
        {LEVELS.map((level, i) => (
          <section key={level} className="grid gap-x-12 gap-y-5 lg:grid-cols-[15rem_1fr]" data-level={level} data-open={open(i)}>
            <div><h2 className="text-2xl">{[x('Beginner', 'Permulaan'), x('Intermediate', 'Pertengahan'), x('Advanced', 'Lanjutan')][i]}</h2><p className="mt-2 text-muted">{about[i]}</p>
              {!open(i) && <div className="mt-3 text-sm"><p className="flex gap-2"><Mark tone="muted" />{x(`Opens after ${RANKS[i].need} ${LEVELS[i - 1]} jobs.`, `Dibuka selepas ${RANKS[i].need} tugas tahap ${i === 1 ? 'permulaan' : 'pertengahan'}.`)}</p><button type="button" className="btn btn-sm mt-2" onClick={() => mark('career-open')}>{x('Open every level now', 'Buka semua tahap sekarang')}</button></div>}</div>
            <ol className="divide-y divide-line border-y border-line">
              {career.filter((j) => j.level === level).map((j) => { const q = done[j.id];
                const row = <><span className="tabular-nums text-muted">{j.n}</span><span><span className={`font-semibold ${open(i) ? 'group-hover:underline' : ''}`}>{l(j.title)}</span><span className="mt-0.5 block text-sm text-muted">{l(j.customer)}: {l(j.complaint)}</span></span><span className="flex gap-1.5 text-sm tabular-nums">{q ? <><Mark tone="ok" />{x(`Best ${q.best}`, `Terbaik ${q.best}`)}</> : <span className="text-muted">{open(i) ? x('Waiting', 'Menunggu') : x('Not open yet', 'Belum dibuka')}</span>}</span></>;
                const box = 'grid grid-cols-[2rem_1fr_auto] items-baseline gap-x-3 py-4';
                return <li key={j.id}>{open(i) ? <Link href={`/career/${j.id}`} data-job-link={j.id} className={`group ${box} hover:bg-panel`}>{row}</Link> : <div className={box}>{row}</div>}</li>; })}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
