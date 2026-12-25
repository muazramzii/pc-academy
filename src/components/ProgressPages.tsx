'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { getList, handsOn, knowledge, lists } from '@/data/challenges';
import { courses, lessons } from '@/data/lessons';
import { career } from '@/data/career';
import { MASTERY, masteryOf } from '@/data/mastery';
import { missions } from '@/data/missions';
import { stages } from '@/data/stages';
import { accuracy, achievements, levelOf, safetyScore, troubleshootingAccuracy } from '@/sim/scoring';
import { PROGRESS_VERSION, parseProgress } from '@/sim/progress';
import { snapshotProgress, useProgress } from '@/store/progress';
import { useStorageNotice } from '@/store/storage';
import { useLang } from '@/store/settings';
import { Certificates } from './Certificate';
import { SettingsForm } from './SettingsForm';
import { Dialog, Mark, Meter, PageHead } from './ui';

const GO: Record<string, string> = {
  'first-boot': '/demo', 'cable-master': '/challenges/tidy-cables', 'cpu-specialist': '/academy#processor', 'memory-expert': '/academy#memory', 'thermal-engineer': '/troubleshoot/fan-warning', 'hardware-detective': '/troubleshoot',
  'zero-mistakes': '/challenges/flawless-build', 'compat-champion': '/challenges', 'master-technician': '/troubleshoot', 'guided-graduate': '/build',
  'cpu-installer': '/build', 'bios-explorer': '/academy/bios-boot', 'system-installer': '/os-install', 'fault-finder': '/career', 'master-builder': '/challenges/flawless-build',
};

function Earned({ r }: { r: (typeof achievements)[number] & { n: number; of: number; got: boolean } }) {
  const { x, l } = useLang();
  return (
    <li data-achievement={r.id} data-earned={r.got} className="grid items-center gap-x-10 gap-y-3 py-5 sm:grid-cols-[1fr_14rem]">
      <div className="flex gap-3"><Mark tone={r.got ? 'ok' : 'muted'} className="size-5" /><div><h3 className="text-lg">{l(r.title)}</h3><p className="text-muted">{l(r.desc)}</p></div></div>
      {r.got ? <p className="text-sm sm:text-right">{x('Earned', 'Diperoleh')}</p> : <div><Meter label={x('Progress', 'Kemajuan')} value={r.n} max={r.of} text={`${r.n}/${r.of}`} /><Link href={GO[r.id]} className="link mt-2 inline-block text-sm">{x('Work on this', 'Usahakan ini')}<span className="sr-only">: {l(r.title)}</span></Link></div>}
    </li>
  );
}

export function Achievements() {
  const { x } = useLang(); const p = useProgress(); const rows = achievements.map((a) => { const [n, of] = a.progress(p); return { ...a, n, of, got: p.achievements.includes(a.id) }; }); const got = rows.filter((r) => r.got); const open = rows.filter((r) => !r.got);
  return (
    <>
      <PageHead title={x('Achievements', 'Pencapaian')}><p>{x('Each one stands for something you can now do.', 'Setiap satu mewakili sesuatu yang kini anda boleh lakukan.')}</p><p className="mt-3 text-base">{x(`${got.length} of ${rows.length} earned`, `${got.length} daripada ${rows.length} diperoleh`)}</p></PageHead>
      <div className="wrap space-y-12 pb-24">
        {got.length > 0 && <section><h2 className="text-2xl">{x('Earned', 'Diperoleh')}</h2><ul className="mt-4 divide-y divide-line border-y border-line">{got.map((r) => <Earned key={r.id} r={r} />)}</ul></section>}
        {open.length > 0 && <section><h2 className="text-2xl">{got.length ? x('Still to earn', 'Belum diperoleh') : x('What you can earn', 'Apa yang boleh diperoleh')}</h2><ul className="mt-4 divide-y divide-line border-y border-line">{open.map((r) => <Earned key={r.id} r={r} />)}</ul></section>}
      </div>
    </>
  );
}

export function ProgressPage() {
  const { x, l } = useLang(); const p = useProgress(); const lv = levelOf(p.xp); const [ask, setAsk] = useState(false); const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null); const file = useRef<HTMLInputElement>(null);
  const started = p.xp > 0 || p.correctActions > 0; const all = [...handsOn, knowledge, ...lists]; const compat = lists.map((c) => p.challenges[c.id]).filter((n) => n !== undefined);
  const firsts = Object.values(p.quiz); const jobs = Object.values(p.career); const notice = useStorageNotice();
  const scores: [string, number | null, string][] = [
    [x('Assembly accuracy', 'Ketepatan pemasangan'), accuracy(p), x('Correct actions out of all actions in the workshop.', 'Tindakan betul daripada semua tindakan dalam bengkel.')],
    [x('Troubleshooting accuracy', 'Ketepatan penyelesaian masalah'), troubleshootingAccuracy(p), x('Average best score of your missions.', 'Purata skor terbaik misi anda.')],
    [x('Safety', 'Keselamatan'), safetyScore(p), x('How rarely you did something unsafe.', 'Betapa jarang anda melakukan sesuatu yang tidak selamat.')],
    [x('Compatibility', 'Keserasian'), compat.length ? Math.round(compat.reduce((a, b) => a + b, 0) / compat.length) : null, x('Average best score of the broken parts lists.', 'Purata skor terbaik senarai bahagian bermasalah.')],
    [x('Lesson questions', 'Soalan pelajaran'), firsts.length ? Math.round(firsts.reduce((a, b) => a + b, 0) / firsts.length) : null, x('Questions you answered right at the first try.', 'Soalan yang anda jawab betul pada cubaan pertama.')],
  ];
  const records = [...(p.demo ? [{ href: '/demo', name: x('Interactive demo', 'Demo interaktif'), score: p.demo.score }] : []), ...missions.filter((m) => p.missions[m.id]).map((m) => ({ href: `/troubleshoot/${m.id}`, name: l(m.title), score: p.missions[m.id].best })), ...career.filter((m) => p.career[m.id]).map((m) => ({ href: `/career/${m.id}`, name: l(m.title), score: p.career[m.id].best })), ...all.filter((c) => p.challenges[c.id] !== undefined).map((c) => ({ href: `/challenges/${c.id}`, name: l((getList(c.id) ?? c).title), score: p.challenges[c.id] }))];
  const save = () => { const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'pc-academy', version: PROGRESS_VERSION, progress: snapshotProgress() }, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'pc-academy-progress.json'; a.click(); URL.revokeObjectURL(url); setNote({ ok: true, text: x('File created. Open it on another device to continue there.', 'Fail dicipta. Buka pada peranti lain untuk menyambung di sana.') }); };
  const load = async (f?: File) => {
    if (!f) return;
    // The file can be gone or locked by the time it is read, for example on a drive that was unplugged.
    const text = await f.text().catch(() => null);
    if (text === null) { setNote({ ok: false, text: x('This file could not be read. It may have been moved or deleted. Nothing was changed.', 'Fail ini tidak dapat dibaca. Ia mungkin telah dialihkan atau dipadam. Tiada apa yang diubah.') }); return; }
    const next = parseProgress(text); if (next) p.replace(next); setNote(next ? { ok: true, text: x('Progress restored from the file.', 'Kemajuan dipulihkan daripada fail.') } : { ok: false, text: x('This is not a PC Academy progress file. Nothing was changed.', 'Ini bukan fail kemajuan PC Academy. Tiada apa yang diubah.') });
  };
  return (
    <>
      <PageHead title={x('Learning progress', 'Kemajuan pembelajaran')}><p>{x('Saved in this browser only. No account is needed.', 'Disimpan dalam pelayar ini sahaja. Akaun tidak diperlukan.')}</p></PageHead>
      <div className="wrap space-y-16 pb-24">
        {(notice.damaged || notice.blocked) && <p role="alert" className="flex gap-3 border-y border-line py-4"><Mark tone="warn" className="mt-1" />{notice.blocked ? x('This browser does not allow storage, so your progress is lost when you close the page. Save it to a file before you leave.', 'Pelayar ini tidak membenarkan storan, jadi kemajuan anda hilang apabila halaman ditutup. Simpan ke fail sebelum keluar.') : notice.damaged === 'restored' ? x('Your stored progress was damaged. The last good copy was restored.', 'Kemajuan tersimpan anda rosak. Salinan baik terakhir telah dipulihkan.') : x('Your stored progress was damaged and there was no good copy to restore. If you saved a file, restore it at the bottom of this page.', 'Kemajuan tersimpan anda rosak dan tiada salinan baik untuk dipulihkan. Jika anda ada fail simpanan, pulihkannya di bahagian bawah halaman ini.')}</p>}
        {!started && <section className="border-y border-line py-10"><h2 className="text-2xl">{x('Nothing recorded yet', 'Belum ada rekod')}</h2><p className="mt-2 text-muted">{x('Finish a lesson or the demo and your results appear here.', 'Selesaikan satu pelajaran atau demo dan keputusan anda akan muncul di sini.')}</p><Link href="/demo" className="btn btn-primary mt-5">{x('Start the interactive demo', 'Mulakan demo interaktif')}</Link></section>}
        <section className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
          <div><h2 className="text-4xl" data-testid="level">{x(`Level ${lv.level}`, `Tahap ${lv.level}`)}</h2><div className="mt-5"><Meter label={x('To the next level', 'Ke tahap seterusnya')} value={lv.into} max={lv.need} text={`${lv.into}/${lv.need} XP`} /></div><p className="mt-3 text-sm text-muted" data-testid="xp">{x(`${p.xp} XP in total. You earn XP for lessons, stages, missions and challenges, never for speed.`, `${p.xp} XP keseluruhan. XP diperoleh daripada pelajaran, peringkat, misi dan cabaran, bukan kepantasan.`)}</p></div>
          <div className="space-y-5"><h2 className="text-2xl">{x('How far you are', 'Sejauh mana anda')}</h2>
            <Meter label={x('Lessons', 'Pelajaran')} value={p.lessons.length} max={lessons.length} text={`${p.lessons.length}/${lessons.length}`} /><Meter label={x('Guided build stages', 'Peringkat binaan berpandu')} value={p.stages.length} max={stages.length} text={`${p.stages.length}/${stages.length}`} /><Meter label={x('Missions', 'Misi')} value={Object.keys(p.missions).length} max={missions.length} text={`${Object.keys(p.missions).length}/${missions.length}`} /><Meter label={x('Repair shop jobs', 'Tugas kedai pembaikan')} value={jobs.length} max={career.length} text={`${jobs.length}/${career.length}`} /><Meter label={x('Challenges', 'Cabaran')} value={Object.keys(p.challenges).length} max={all.length} text={`${Object.keys(p.challenges).length}/${all.length}`} /></div>
        </section>
        <section><h2 className="text-2xl">{x('Components', 'Komponen')}</h2><p className="mt-2 max-w-prose text-muted">{x('You master a component when you have studied it, fitted it in the guided build and repaired a computer in which it matters.', 'Anda menguasai komponen apabila anda telah mempelajarinya, memasangnya dalam binaan berpandu dan membaiki komputer yang melibatkannya.')}</p>
          <div className="mt-4 relative overflow-x-auto"><table className="w-full min-w-[34rem] text-left" data-testid="mastery"><thead><tr className="border-y border-line text-sm"><th scope="col" className="py-2.5 pr-4 font-semibold">{x('Component', 'Komponen')}</th><th scope="col" className="py-2.5 pr-4 font-semibold">{x('Studied', 'Dipelajari')}</th><th scope="col" className="py-2.5 pr-4 font-semibold">{x('Fitted', 'Dipasang')}</th><th scope="col" className="py-2.5 font-semibold">{x('Repaired', 'Dibaiki')}</th></tr></thead>
            <tbody>{MASTERY.map((r) => { const m = masteryOf(r, p); const cell = (ok: boolean, href: string, todo: string) => ok ? <span className="flex items-center gap-2 text-sm"><Mark tone="ok" />{x('Done', 'Selesai')}</span> : <Link href={href} className="link text-sm">{todo}<span className="sr-only">: {l(r.name)}</span></Link>;
              return <tr key={r.id} data-part={r.id} data-mastered={m.mastered} className="border-b border-line"><th scope="row" className="py-3 pr-4 font-semibold">{l(r.name)}{m.mastered && <span className="block text-sm font-normal text-muted">{x('Mastered', 'Dikuasai')}</span>}</th><td className="py-3 pr-4">{cell(m.learned, `/academy/${r.lesson}`, x('Open the lesson', 'Buka pelajaran'))}</td><td className="py-3 pr-4">{cell(m.fitted, '/build', x('Guided build', 'Binaan berpandu'))}</td><td className="py-3">{cell(m.repaired, m.job, x('Take a case', 'Ambil kes'))}</td></tr>; })}</tbody></table></div></section>
        <Certificates />
        <section><h2 className="text-2xl">{x('Scores', 'Skor')}</h2><dl className="mt-4 divide-y divide-line border-y border-line">{scores.map(([k, v, about]) => <div key={k} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-4"><dt><span className="font-semibold">{k}</span><span className="block text-sm text-muted">{about}</span></dt><dd className="text-2xl font-bold tabular-nums">{v === null ? <span className="text-sm font-normal text-muted">{x('No data yet', 'Belum ada data')}</span> : `${v}%`}</dd></div>)}</dl></section>
        <section className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
          <div><h2 className="text-2xl">{x('Courses', 'Kursus')}</h2><ul className="mt-4 divide-y divide-line border-y border-line">{courses.map((c) => { const n = c.lessons.filter((q) => p.lessons.includes(q.id)).length; return <li key={c.id}><Link href={`/academy#${c.id}`} className="flex gap-3 py-3 hover:underline"><Mark tone={n === c.lessons.length ? 'ok' : 'muted'} /><span className="flex-1">{l(c.title)}</span><span className="tabular-nums text-muted">{n}/{c.lessons.length}</span></Link></li>; })}</ul></div>
          <div><h2 className="text-2xl">{x('Personal bests', 'Rekod peribadi')}</h2>{records.length ? <ul className="mt-4 divide-y divide-line border-y border-line">{records.map((r) => <li key={r.href}><Link href={r.href} className="flex justify-between gap-4 py-3 hover:underline"><span>{r.name}</span><span className="font-semibold tabular-nums">{r.score}</span></Link></li>)}</ul> : <p className="mt-4 text-muted">{x('Scores from the demo, missions and challenges are listed here.', 'Skor daripada demo, misi dan cabaran disenaraikan di sini.')}</p>}</div>
        </section>
        <section className="border-t border-line pt-10"><h2 className="text-2xl">{x('Your data', 'Data anda')}</h2><p className="mt-2 max-w-prose text-muted">{x('Clearing the browser data removes your progress. Save a file to keep it or to move it to another device.', 'Mengosongkan data pelayar akan memadam kemajuan anda. Simpan fail untuk mengekalkannya atau memindahkannya ke peranti lain.')}</p>
          <div className="mt-5 flex flex-wrap gap-2"><button type="button" className="btn" onClick={save}>{x('Save to a file', 'Simpan ke fail')}</button><button type="button" className="btn" onClick={() => file.current?.click()}>{x('Restore from a file', 'Pulihkan daripada fail')}</button><input ref={file} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label={x('Progress file', 'Fail kemajuan')} onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} /><button type="button" className="btn btn-danger" onClick={() => setAsk(true)}>{x('Erase my progress', 'Padam kemajuan saya')}</button></div>
          {note && <p role="status" className="mt-4 flex gap-2 text-sm"><Mark tone={note.ok ? 'ok' : 'err'} />{note.text}</p>}</section>
      </div>
      <Dialog open={ask} onClose={() => setAsk(false)} title={x('Erase all progress?', 'Padam semua kemajuan?')}><p>{x('Lessons, scores, achievements and XP in this browser are deleted. This cannot be undone.', 'Pelajaran, skor, pencapaian dan XP dalam pelayar ini akan dipadam. Ini tidak boleh dibatalkan.')}</p><div className="mt-5 flex gap-2"><button type="button" className="btn btn-danger" data-testid="erase" onClick={() => { p.resetAll(); setAsk(false); setNote({ ok: true, text: x('Your progress was erased.', 'Kemajuan anda telah dipadam.') }); }}>{x('Erase', 'Padam')}</button><button type="button" className="btn" onClick={() => setAsk(false)}>{x('Keep it', 'Kekalkan')}</button></div></Dialog>
    </>
  );
}

export function SettingsPage() {
  const { x } = useLang();
  return <><PageHead title={x('Settings', 'Tetapan')}>{x('Changes apply at once and stay in this browser.', 'Perubahan berkuat kuasa serta-merta dan kekal dalam pelayar ini.')}</PageHead><div className="wrap pb-24"><div className="max-w-3xl"><SettingsForm page /></div></div></>;
}

const H = ({ children }: { children: string }) => <h2 className="text-2xl">{children}</h2>;

export function About() {
  const { x } = useLang();
  const LIBS: [string, string, string][] = [['Next.js', 'MIT', 'nextjs.org'], ['React', 'MIT', 'react.dev'], ['Three.js', 'MIT', 'threejs.org'], ['React Three Fiber', 'MIT', 'github.com/pmndrs/react-three-fiber'], ['Drei', 'MIT', 'github.com/pmndrs/drei'], ['GSAP', x('Standard “no charge” licence', 'Lesen standard “tanpa bayaran”'), 'gsap.com/standard-license'], ['Zustand', 'MIT', 'github.com/pmndrs/zustand'], ['Tailwind CSS', 'MIT', 'tailwindcss.com'], ['Manrope', 'SIL Open Font License 1.1', 'github.com/davelab6/manrope']];
  return (
    <><PageHead title={x('About PC Academy', 'Perihal PC Academy')}>{x('A place to learn how a computer is built, how it starts and how to find out why it does not.', 'Tempat belajar cara komputer dibina, cara ia hidup dan cara mengetahui sebab ia tidak hidup.')}</PageHead>
      <div className="wrap pb-24"><div className="max-w-3xl space-y-12">
        <section><H>{x('How the simulation works', 'Bagaimana simulasi berfungsi')}</H><p className="mt-3 text-muted">{x('Fixed rules decide whether parts fit, whether the computer starts and which fault you see. The same build always gives the same result. No artificial intelligence is involved and nothing is sent to a server.', 'Peraturan tetap menentukan sama ada bahagian sepadan, sama ada komputer hidup dan kerosakan yang anda lihat. Binaan yang sama sentiasa memberi hasil yang sama. Tiada kecerdasan buatan terlibat dan tiada apa-apa dihantar ke pelayan.')}</p></section>
        <section><H>{x('What is simplified', 'Apa yang dipermudahkan')}</H><ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
          <li>{x('Every product is fictional. Sizes, sockets, plugs and limits follow common industry standards, but no part copies a real model.', 'Setiap produk adalah rekaan. Saiz, soket, palam dan had mengikut piawaian industri, tetapi tiada bahagian meniru model sebenar.')}</li>
          <li>{x('The 3D models are simplified shapes generated in code. They are not photorealistic and not accurate for any manufacturer.', 'Model 3D ialah bentuk ringkas yang dijana dalam kod. Ia tidak fotorealistik dan tidak tepat untuk mana-mana pengeluar.')}</li>
          <li>{x('Temperatures, power, frame rates and speeds are estimates for learning, not measurements and not benchmarks.', 'Suhu, kuasa, kadar bingkai dan kelajuan ialah anggaran untuk pembelajaran, bukan ukuran dan bukan penanda aras.')}</li>
          <li>{x('Real motherboards differ in how they show faults. The boards here show typical behaviour.', 'Papan induk sebenar berbeza dalam cara menunjukkan kerosakan. Papan di sini menunjukkan kelakuan biasa.')}</li></ul></section>
        <section><H>{x('Working on real computers', 'Bekerja dengan komputer sebenar')}</H><p className="mt-3 text-muted">{x('Follow the manual of your own parts. Unplug the computer before you open it. Never open a power supply. Never run a computer without a CPU cooler. If you are not sure, ask a technician.', 'Ikuti manual bahagian anda sendiri. Cabut kuasa komputer sebelum membukanya. Jangan sesekali buka bekalan kuasa. Jangan sesekali jalankan komputer tanpa penyejuk CPU. Jika tidak pasti, tanya juruteknik.')}</p></section>
        <section><H>{x('Privacy', 'Privasi')}</H><p className="mt-3 text-muted">{x('Settings, progress and one saved build stay in the storage of your browser. There are no accounts, no cookies for tracking and no analytics.', 'Tetapan, kemajuan dan satu binaan tersimpan kekal dalam storan pelayar anda. Tiada akaun, tiada kuki penjejakan dan tiada analitik.')}</p></section>
        <section><H>{x('Credits', 'Kredit')}</H><p className="mt-3 text-muted">{x('Models, textures, diagrams, sounds and texts were made for this project. It uses these open source components.', 'Model, tekstur, rajah, bunyi dan teks dibuat untuk projek ini. Ia menggunakan komponen sumber terbuka berikut.')}</p>
          <table className="mt-5 w-full text-left text-sm"><caption className="sr-only">{x('Components and licences', 'Komponen dan lesen')}</caption><thead><tr className="border-b border-line"><th scope="col" className="py-2 pr-4 font-semibold">{x('Component', 'Komponen')}</th><th scope="col" className="py-2 pr-4 font-semibold">{x('Licence', 'Lesen')}</th><th scope="col" className="py-2 font-semibold">{x('Source', 'Sumber')}</th></tr></thead><tbody>{LIBS.map(([n, c, u]) => <tr key={n} className="border-b border-line"><th scope="row" className="py-2 pr-4 font-normal">{n}</th><td className="py-2 pr-4 text-muted">{c}</td><td className="py-2"><a className="link" href={`https://${u}`} rel="noreferrer" target="_blank">{u}</a></td></tr>)}</tbody></table></section>
      </div></div></>
  );
}
