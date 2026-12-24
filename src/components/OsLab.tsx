'use client';
import { useEffect, useState } from 'react';
import { readyBuild } from '@/sim/build';
import { disksOf, osDone, osScore, type OsPath } from '@/sim/osinstall';
import type { BuildConfiguration, L } from '@/sim/types';
import { useOs } from '@/store/osinstall';
import { useProgress } from '@/store/progress';
import { useHydrated, useLang } from '@/store/settings';
import { isSettled, useWorkshop } from '@/store/workshop';
import { DiagnosisPanel, SelectionPanel } from './sim/Panels';
import { PowerButton, Simulator } from './sim/Simulator';
import { Mark, Segmented } from './ui';

const t = (en: string, ms: string): L => ({ en, ms });
const FILES = { bay1: 'Family photos' };

/** An older drive with a system and photos on it, and a new empty drive for the new system. */
function labBuild(): BuildConfiguration {
  const b = readyBuild({ storage: { m2_1: 'nvme-1tb', bay1: 'ssd-500' } });
  return { ...b, osOn: ['bay1'], usb: 'none' };
}

/** Opens the setup program or the first run when the computer reaches it. Shared with the free workshop. */
export function useOsFlow(files: Parameters<typeof disksOf>[1] = {}, path: OsPath = 'windows', fixed = false) {
  const s = useWorkshop(); const settled = isSettled(s); const r = s.report;
  useEffect(() => {
    if (!settled || !r || !s.running) return;
    const os = useOs.getState(); const w = useWorkshop.getState();
    if (r.outcome === 'installer') { if (os.state?.installedOn) os.send({ type: 'again' }); else os.begin(path, disksOf(w.build, files), fixed); w.set({ osOpen: true }); }
    else if (r.outcome === 'os' && os.state?.installedOn && r.bootedFrom === os.state.installedOn) { os.send({ type: 'booted' }); w.set({ osOpen: true }); }
  }, [settled, s.attempt, r?.outcome]); // eslint-disable-line react-hooks/exhaustive-deps
}

interface Media { path: OsPath; method: 'image' | 'copy'; stick: 'spare' | 'photos'; checked: boolean }

export function OsLab() {
  const { x, l } = useLang(); const s = useWorkshop(); const ready = useHydrated((h) => h.ready); const os = useOs((q) => q.state);
  const [media, setMedia] = useState<Media>({ path: 'windows', method: 'copy', stick: 'spare', checked: false }); const [made, setMade] = useState<Media | null>(null); const [tab, setTab] = useState('steps');
  useOsFlow(FILES, made?.path ?? 'windows', true);
  const begin = () => { useOs.getState().clear(); setMade(null); useWorkshop.getState().start('free', labBuild()); };
  useEffect(() => { if (ready) { useOs.getState().clear(); useWorkshop.getState().start('free', labBuild()); } return () => useOs.getState().clear(); }, [ready]);
  useEffect(() => { if (s.selected) setTab('part'); }, [s.selected]);
  useEffect(() => { if (s.attempt > 0) setTab('steps'); }, [s.attempt]);
  const done = !!os && osDone(os);
  useEffect(() => { if (done && os) { const p = useProgress.getState(); p.completeChallenge(`os-${os.path}`, osScore(os)); p.mark(`os-${os.path}`); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const b = s.build; const settled = isSettled(s) && s.running; const r = s.report; const oldSystem = settled && r?.outcome === 'os' && r.bootedFrom === 'bay1' && os?.installedOn !== 'bay1';
  const steps: { name: L; done: boolean }[] = [
    { name: t('Make an installer stick', 'Buat pemacu USB pemasang'), done: !!made && made.method === 'image' }, { name: t('Plug it in and start the computer', 'Palam dan hidupkan komputer'), done: !!os || (b.usb === 'installer' && s.attempt > 0) },
    { name: t('Start from the stick', 'Bermula dari pemacu USB'), done: !!os }, { name: t('Install to the right drive', 'Pasang pada pemacu yang betul'), done: !!os?.installedOn },
    { name: t('Restart from the drive', 'Mula semula dari pemacu'), done: !!os && ['setup', 'desktop'].includes(os.phase) }, { name: t('Set it up and update it', 'Sediakan dan kemas kini'), done },
  ];
  const now = steps.findIndex((q) => !q.done);
  const choice = <K extends 'method' | 'stick'>(k: K, v: Media[K], name: string, about: string) => <label className={`flex cursor-pointer items-start gap-2.5 rounded-sm px-2 py-1.5 text-sm ${media[k] === v ? 'bg-surface' : 'hover:bg-surface'}`}><input type="radio" name={k} value={v} checked={media[k] === v} onChange={() => setMedia({ ...media, [k]: v })} className="mt-1 accent-[var(--accent)]" /><span><span className="block font-semibold">{name}</span><span className="block text-muted">{about}</span></span></label>;
  const guide = (
    <div className="space-y-5 p-4" data-testid="os-lab" data-step={now}>
      <div><h2 className="text-2xl">{x('Install an operating system', 'Pasang sistem pengendalian')}</h2><p className="mt-2 text-sm text-muted">{x('This computer has an old drive with a system and photos on it, and a new empty drive. Put a new system on the new drive and keep the photos.', 'Komputer ini mempunyai pemacu lama yang berisi sistem dan gambar, serta pemacu baharu yang kosong. Pasang sistem baharu pada pemacu baharu dan simpan gambar.')}</p></div>
      <ol className="divide-y divide-line border-y border-line">
        {steps.map((q, i) => <li key={q.name.en} aria-current={i === now ? 'step' : undefined} className="space-y-3 py-2.5"><p className={`flex gap-2 ${i === now ? 'font-semibold' : 'text-muted'}`}><Mark tone={q.done ? 'ok' : 'muted'} />{l(q.name)}</p>
          {i === now && i === 0 && <div className="space-y-4">
            <Segmented label={x('System', 'Sistem')} value={media.path} onChange={(path) => setMedia({ ...media, path })} options={[{ value: 'windows', label: x('Windows ideas', 'Konsep Windows') }, { value: 'linux', label: x('Linux ideas', 'Konsep Linux') }]} />
            <fieldset><legend className="text-sm font-semibold">{x('Which stick?', 'Pemacu USB yang mana?')}</legend>{choice('stick', 'spare', x('16 GB, empty', '16 GB, kosong'), x('Nothing on it.', 'Tiada apa padanya.'))}{choice('stick', 'photos', x('64 GB, wedding video', '64 GB, video perkahwinan'), x('The only copy, according to the label.', 'Satu-satunya salinan, menurut labelnya.'))}</fieldset>
            <fieldset><legend className="text-sm font-semibold">{x('How do you put the download on it?', 'Bagaimana memindahkan muat turun ke situ?')}</legend>{choice('method', 'copy', x('Copy the image file onto the stick', 'Salin fail imej ke pemacu USB'), x('Like any other file.', 'Seperti fail lain.'))}{choice('method', 'image', x('Write the image with a USB tool', 'Tulis imej dengan alat USB'), x('The tool unpacks it and makes the stick bootable.', 'Alat membukanya dan menjadikan pemacu USB boleh but.'))}</fieldset>
            <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" className="mt-1 size-4 accent-[var(--accent)]" checked={media.checked} onChange={(e) => setMedia({ ...media, checked: e.target.checked })} /><span>{x('Compare the checksum with the one on the official site', 'Banding jumlah semak dengan yang di laman rasmi')}<span className="block text-muted">{x('A match shows that the download is complete and unchanged.', 'Padanan menunjukkan muat turun lengkap dan tidak diubah.')}</span></span></label>
            {made?.method === 'copy' && <p className="flex gap-2 text-sm" role="status"><Mark tone="err" />{x('The stick holds one big file. The firmware cannot start a file, so this stick will never show up as an installer. Write the image instead.', 'Pemacu USB hanya menyimpan satu fail besar. Perisian tegar tidak boleh memulakan fail, jadi ia tidak akan muncul sebagai pemasang. Tulis imej itu.')}</p>}
            <button type="button" className="btn btn-primary w-full" data-act="make-stick" onClick={() => { setMade(media); if (media.stick === 'photos') s.say({ en: 'Writing an installer erases the whole stick. The wedding video would be gone. The simulator used the empty stick instead.', ms: 'Menulis pemasang memadam keseluruhan pemacu USB. Video perkahwinan akan hilang. Simulator menggunakan pemacu USB kosong.' }, 'warn'); else if (media.method === 'image' && !media.checked) s.say({ en: 'The stick is ready. Next time, compare the checksum first. It catches a damaged or altered download.', ms: 'Pemacu USB sudah sedia. Lain kali, banding jumlah semak dahulu. Ia mengesan muat turun yang rosak atau diubah.' }, 'info'); }}>{x('Make the stick', 'Buat pemacu USB')}</button></div>}
          {i === now && i === 1 && <div className="space-y-2">{b.usb === 'none' ? <button type="button" className="btn btn-primary w-full" data-act="plug" onClick={() => s.act({ type: 'usb', value: 'installer' })}>{x('Plug the stick into a rear port', 'Palam pemacu USB ke port belakang')}</button> : <PowerButton wide />}</div>}
          {i === now && i === 2 && <div className="space-y-2 text-sm">{oldSystem ? <><p>{x('The old system started, because its drive comes before the USB port in the boot order. Restart, open the BIOS, and start once from the stick.', 'Sistem lama bermula kerana pemacunya berada sebelum port USB dalam susunan but. Mulakan semula, buka BIOS, dan mula sekali dari pemacu USB.')}</p><button type="button" className="btn btn-primary w-full" data-act="open-bios" onClick={() => s.set({ biosOpen: true })}>{x('Restart into the BIOS', 'Mula semula ke BIOS')}</button><p className="text-muted">{x('Look under Storage and boot.', 'Lihat di bawah Storan dan but.')}</p></> : s.running ? <p className="text-muted">{x('Watch the start-up.', 'Perhatikan permulaan.')}</p> : <PowerButton wide />}</div>}
          {i === now && i >= 3 && <div className="space-y-2 text-sm">{s.running && settled && (r?.outcome === 'installer' || (r?.outcome === 'os' && r.bootedFrom === os?.installedOn)) ? <button type="button" className="btn btn-primary w-full" data-act="open-setup" onClick={() => s.set({ osOpen: true })}>{x('Show the monitor', 'Tunjuk monitor')}</button> : oldSystem ? <><p>{x('The old system started again. The new drive has to come first in the boot order.', 'Sistem lama bermula semula. Pemacu baharu mesti berada paling atas dalam susunan but.')}</p><button type="button" className="btn w-full" onClick={() => s.set({ biosOpen: true })}>{x('Restart into the BIOS', 'Mula semula ke BIOS')}</button></> : !s.running && <PowerButton wide />}</div>}
        </li>)}
      </ol>
      {done && os && <div className="space-y-3 rounded-md border border-line p-4" data-testid="os-done"><p className="flex gap-2 font-semibold"><Mark tone="ok" />{x('System installed', 'Sistem dipasang')}</p><p className="text-sm">{x('Score', 'Skor')}: <b className="font-semibold tabular-nums">{osScore(os)}/100</b>. {os.lost.length ? x('The photos were erased along the way.', 'Gambar terpadam dalam proses ini.') : x('The photos are still on the old drive.', 'Gambar masih ada pada pemacu lama.')}</p><p className="text-sm text-muted">{os.path === 'windows' ? x('Try the Linux ideas next, and compare the partitions.', 'Cuba konsep Linux pula, dan bandingkan partisyennya.') : x('Try the Windows ideas next, and compare the partitions.', 'Cuba konsep Windows pula, dan bandingkan partisyennya.')}</p></div>}
      <button type="button" className="btn btn-sm" onClick={begin}>{x('Start over', 'Mula semula')}</button>
    </div>
  );
  return <Simulator mode={x('System installation', 'Pemasangan sistem')} exit="/" progress={{ value: steps.filter((q) => q.done).length / steps.length, label: x(`${steps.filter((q) => q.done).length} of ${steps.length} steps`, `${steps.filter((q) => q.done).length} daripada ${steps.length} langkah`) }} tab={tab} onTab={setTab}
    tabs={[{ id: 'steps', label: x('Steps', 'Langkah'), content: guide }, { id: 'result', label: x('Power-on', 'Kuasa'), content: <DiagnosisPanel /> }, { id: 'part', label: x('Selection', 'Pilihan'), content: <SelectionPanel /> }]} />;
}
