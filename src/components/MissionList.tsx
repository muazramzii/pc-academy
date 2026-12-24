'use client';
import Link from 'next/link';
import { missions, type Mission } from '@/data/missions';
import { useProgress } from '@/store/progress';
import { useLang } from '@/store/settings';
import { Mark, PageHead } from './ui';

export function MissionList() {
  const { x, l } = useLang(); const done = useProgress((p) => p.missions); const solved = Object.keys(done).length;
  const LEVELS: [Mission['level'], string, string][] = [
    ['beginner', x('Beginner', 'Permulaan'), x('One fault, usually outside the case or at a connector.', 'Satu kerosakan, biasanya di luar casis atau pada penyambung.')],
    ['intermediate', x('Intermediate', 'Pertengahan'), x('The symptom points one way and the cause may be somewhere else.', 'Gejala menunjuk ke satu arah dan puncanya mungkin di tempat lain.')],
    ['advanced', x('Advanced', 'Lanjutan'), x('Faults that need a load test, several starts, or more than one repair.', 'Kerosakan yang memerlukan ujian beban, beberapa kali hidup, atau lebih daripada satu pembaikan.')],
  ];
  const next = missions.find((m) => !done[m.id]) ?? missions[0];
  return (
    <>
      <PageHead title={x('Troubleshooting lab', 'Makmal penyelesaian masalah')} aside={<Link href={`/troubleshoot/${next.id}`} className="btn btn-primary btn-lg">{solved ? x('Take the next job', 'Ambil tugas seterusnya') : x('Take the first job', 'Ambil tugas pertama')}</Link>}>
        <p>{x('Each computer has a hidden fault. Reproduce it, find the cause, repair it, and prove that it works.', 'Setiap komputer mempunyai kerosakan tersembunyi. Ulangi masalah, cari punca, baiki, dan buktikan ia berfungsi.')}</p>
        <p className="mt-3 text-base">{x(`${solved} of ${missions.length} repaired`, `${solved} daripada ${missions.length} dibaiki`)}</p>
      </PageHead>
      <div className="wrap space-y-14 pb-24">
        {LEVELS.map(([level, name, about]) => (
          <section key={level} className="grid gap-x-12 gap-y-5 lg:grid-cols-[15rem_1fr]">
            <div><h2 className="text-2xl">{name}</h2><p className="mt-2 text-muted">{about}</p></div>
            <ol className="divide-y divide-line border-y border-line">
              {missions.filter((m) => m.level === level).map((m) => { const r = done[m.id];
                return <li key={m.id}><Link href={`/troubleshoot/${m.id}`} data-mission-link={m.id} className="group grid grid-cols-[2rem_1fr_auto] items-baseline gap-x-3 py-4 hover:bg-panel"><span className="tabular-nums text-muted">{m.n}</span><span><span className="font-semibold group-hover:underline">{l(m.title)}</span><span className="mt-0.5 block text-sm text-muted">{l(m.complaint)}</span></span><span className="flex gap-1.5 text-sm tabular-nums">{r ? <><Mark tone="ok" />{x(`Best ${r.best}`, `Terbaik ${r.best}`)}</> : <span className="text-muted">{x('Open', 'Belum dibuat')}</span>}</span></Link></li>; })}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
