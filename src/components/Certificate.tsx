'use client';
import Link from 'next/link';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { paths, type LearningPath } from '@/data/lessons/paths';
import { useProgress } from '@/store/progress';
import { useLang } from '@/store/settings';
import { Dialog, Mark } from './ui';

/** The edge of a memory module: gold contacts with the key notch off centre. It closes the page like a seal. */
function Contacts() {
  const N = 72; const key = 40; const cells = Array.from({ length: N }, (_, i) => i).filter((i) => i !== key && i !== key + 1);
  return <svg viewBox={`0 0 ${N * 10} 26`} preserveAspectRatio="none" className="block h-[3.4cqw] w-full" aria-hidden="true"><path d={`M0 0H${N * 10}V26H${(key + 2) * 10}V8a6 6 0 0 0-6-6h-8a6 6 0 0 0-6 6V26H0Z`} fill="#123f2b" />{cells.map((i) => <rect key={i} x={i * 10 + 2} y="7" width="6" height="19" fill="#c79a3b" />)}</svg>;
}

function Sheet({ path, name, date, print }: { path: LearningPath; name: string; date: string; print?: boolean }) {
  const { x, l, lang } = useLang(); const [y, m, d] = date.split('-').map(Number);
  const when = new Intl.DateTimeFormat(lang === 'ms' ? 'ms-MY' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d));
  return (
    <div className="@container"><article data-testid={print ? undefined : 'certificate'} className="flex aspect-[297/210] w-full flex-col justify-between bg-white text-[#0f172a]">
      <div className="flex flex-1 flex-col px-[7cqw] pt-[6cqw]">
        <p className="text-[2.1cqw] font-bold tracking-tight">PC Academy</p>
        <h3 className="mt-[5cqw] text-[2.3cqw] font-medium tracking-normal text-[#4b5a70]">{x('Learning completion certificate', 'Sijil tamat pembelajaran')}</h3>
        <p className="mt-[1.2cqw] min-h-[1.2em] border-b-2 border-[#0f172a] pb-[0.8cqw] text-[5.2cqw] font-bold leading-[1.15] tracking-tight">{name.trim() || '\u00a0'}</p>
        <p className="mt-[2.2cqw] max-w-[70cqw] text-[2.2cqw] leading-snug">{x(`completed the ${l(path.title)} path, with ${path.topics.length} of ${path.topics.length} modules finished.`, `telah menamatkan laluan ${l(path.title)}, dengan ${path.topics.length} daripada ${path.topics.length} modul selesai.`)}</p>
        <p className="mt-[1.6cqw] max-w-[78cqw] text-[1.45cqw] leading-snug text-[#4b5a70]">{path.topics.map((t) => l(t.name)).join(', ')}.</p>
        <div className="mt-auto flex items-end justify-between gap-[4cqw] pb-[3cqw] text-[1.45cqw] leading-snug"><p><span className="block text-[#4b5a70]">{x('Completed on', 'Tarikh tamat')}</span><span className="text-[1.9cqw] font-semibold">{when}</span></p><p className="max-w-[44cqw] text-right text-[#4b5a70]">{x('This is a PC Academy learning completion certificate, not an accredited professional qualification.', 'Ini ialah sijil tamat pembelajaran PC Academy, bukan kelayakan profesional yang bertauliah.')}</p></div>
      </div>
      <Contacts />
    </article></div>
  );
}

export function Certificates() {
  const { x, l } = useLang(); const p = useProgress(); const [open, setOpen] = useState<LearningPath | null>(null); const [name, setName] = useState('');
  return (
    <section id="certificates" className="scroll-mt-24"><h2 className="text-2xl">{x('Certificates', 'Sijil')}</h2><p className="mt-2 max-w-prose text-muted">{x('Finish every lesson of a learning path to print its certificate.', 'Selesaikan setiap pelajaran dalam satu laluan pembelajaran untuk mencetak sijilnya.')}</p>
      <ul className="mt-4 divide-y divide-line border-y border-line">{paths.map((q) => { const n = q.topics.filter((t) => p.lessons.includes(t.lesson)).length; const got = p.finished[q.id];
        return <li key={q.id} data-certificate={q.id} data-ready={!!got} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4"><Mark tone={got ? 'ok' : 'muted'} className="size-5" /><div className="min-w-0 flex-1"><h3 className="text-lg">{l(q.title)}</h3><p className="text-sm text-muted">{x(`${n} of ${q.topics.length} lessons finished`, `${n} daripada ${q.topics.length} pelajaran selesai`)}</p></div>
          {got ? <button type="button" className="btn btn-primary" onClick={() => setOpen(q)}>{x('Open certificate', 'Buka sijil')}<span className="sr-only">: {l(q.title)}</span></button> : <Link href="/academy" className="btn">{n ? x('Continue the path', 'Sambung laluan') : x('See the path', 'Lihat laluan')}<span className="sr-only">: {l(q.title)}</span></Link>}</li>; })}</ul>
      <Dialog open={!!open} onClose={() => setOpen(null)} title={x('Your certificate', 'Sijil anda')} wide>{open && <>
        <form className="mb-5 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (name.trim()) window.print(); }}>
          <label className="min-w-0 flex-1 basis-64 text-sm font-semibold">{x('Name on the certificate', 'Nama pada sijil')}<input className="field mt-1 font-normal" value={name} maxLength={60} autoComplete="name" onChange={(e) => setName(e.target.value)} /></label>
          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>{x('Print or save as PDF', 'Cetak atau simpan sebagai PDF')}</button>
          <p className="w-full text-sm text-muted">{name.trim() ? x('Your name stays on this page and is not stored.', 'Nama anda kekal pada halaman ini dan tidak disimpan.') : x('Enter your name to print. It is not stored.', 'Masukkan nama anda untuk mencetak. Ia tidak disimpan.')}</p>
        </form>
        <div className="overflow-hidden rounded-sm border border-line"><Sheet path={open} name={name} date={p.finished[open.id] ?? ''} /></div>
      </>}</Dialog>
      {open && createPortal(<div className="print-sheet" aria-hidden="true"><Sheet print path={open} name={name} date={p.finished[open.id] ?? ''} /></div>, document.body)}
    </section>
  );
}
