'use client';
import { useEffect, useState } from 'react';
import { getPart } from '@/data/hardware';
import { COPY_STEPS, FS_NAME, USE_NAME, atRisk, autoLayout, free, osDone, systemFs, type Fs, type Partition, type Phase, type Task, type Use } from '@/sim/osinstall';
import type { L } from '@/sim/types';
import { prefersReducedMotion, useLang } from '@/store/settings';
import { useOs } from '@/store/osinstall';
import { useWorkshop } from '@/store/workshop';
import { Mark, Segmented } from '../ui';

const t = (en: string, ms: string): L => ({ en, ms });
const STEPS: { id: Phase; name: L }[] = [
  { id: 'welcome', name: t('Welcome', 'Selamat datang') }, { id: 'kind', name: t('Type of installation', 'Jenis pemasangan') }, { id: 'disk', name: t('Drive', 'Pemacu') }, { id: 'layout', name: t('Partitions', 'Partisyen') },
  { id: 'confirm', name: t('Check', 'Semakan') }, { id: 'copy', name: t('Copy files', 'Salin fail') }, { id: 'restart', name: t('Restart', 'Mula semula') },
];
const HUE: Record<Use, string> = { efi: '#5fa8f5', system: '#59c4a0', swap: '#c3a4f0', data: '#e8b64c', recovery: '#9aa7ba' };

/** Bar of one drive, to scale except that tiny partitions stay visible. The names stand below it, where the narrowest partition has room for its own. */
function DiskBar({ gb, parts }: { gb: number; parts: Partition[] }) {
  const { l, x } = useLang(); const rest = Math.max(0, gb - parts.reduce((n, p) => n + p.gb, 0));
  const cells = parts.map((p) => ({ key: String(p.id), size: p.gb, color: HUE[p.use], name: p.label ?? l(USE_NAME[p.use]), info: `${p.gb} GB${p.fs ? ` ${FS_NAME[p.fs]}` : ''}` }));
  if (rest > 0.05) cells.push({ key: 'free', size: rest, color: 'var(--raised)', name: x('Free', 'Kosong'), info: `${Math.round(rest * 10) / 10} GB` });
  return (
    <div data-testid="disk-bar">
      <div className="flex gap-0.5" aria-hidden="true">{cells.map((c) => <div key={c.key} className="h-3 rounded-sm" style={{ flexGrow: c.size, flexBasis: 0, minWidth: '0.75rem', background: c.color }} />)}</div>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs">{cells.map((c) => <li key={c.key} className="flex items-baseline gap-1.5"><span aria-hidden="true" className="size-2.5 shrink-0 self-center rounded-sm border border-line" style={{ background: c.color }} /><span><b className="font-semibold">{c.name}</b> <span className="text-muted">{c.info}</span></span></li>)}</ul>
    </div>
  );
}

/** The setup program of an invented installer, shown on the simulated monitor. It never touches a real drive. */
export function OsInstaller({ onClose }: { onClose: () => void }) {
  const { state: s, send } = useOs(); const w = useWorkshop(); const { x, l } = useLang();
  const phase = s?.phase;
  useEffect(() => {
    if (phase !== 'copy') return;
    const quick = prefersReducedMotion(); const id = setInterval(() => send({ type: 'tick', by: quick ? 0.2 : 0.035 }), 200);
    return () => clearInterval(id);
  }, [phase, send]);
  useEffect(() => { if (phase === 'restart' && s?.installedOn && !w.build.osOn.includes(s.installedOn)) w.act({ type: 'installOs', slot: s.installedOn }); }, [phase, s?.installedOn]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s) return null;
  const disk = s.disks.find((d) => d.slot === s.target); const at = STEPS.findIndex((q) => q.id === s.phase); const name = s.path === 'windows' ? x('Windows-style setup', 'Persediaan gaya Windows') : x('Linux-style setup', 'Persediaan gaya Linux');
  const reboot = () => { onClose(); w.shutDown(); setTimeout(() => useWorkshop.getState().power(), 350); };
  const next = (label: string, act?: () => void) => <button type="button" className="btn btn-primary" data-os="next" onClick={act ?? (() => send({ type: 'next' }))}>{label}</button>;
  const back = () => <button type="button" className="btn" onClick={() => send({ type: 'back' })}>{x('Back', 'Kembali')}</button>;
  const step = COPY_STEPS[s.path].find((q) => s.progress <= q.until) ?? COPY_STEPS[s.path].at(-1)!;

  if (s.phase === 'desktop') return <Desktop onClose={onClose} />;
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-panel text-text" role="region" aria-label={x('Simulated system setup', 'Persediaan sistem simulasi')} data-testid="os-setup" data-phase={s.phase}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3"><div><p className="font-semibold">{name}</p><p className="text-sm text-muted">{x('Original teaching screens. Nothing on your own computer changes.', 'Skrin pengajaran asli. Tiada apa pada komputer anda berubah.')}</p></div><button type="button" className="btn btn-sm" onClick={onClose}>{x('Look at the computer', 'Lihat komputer')}</button></div>
      <div className="flex min-h-0 flex-1">
        {s.phase !== 'setup' && <ol className="hidden w-52 shrink-0 space-y-1 border-r border-line p-4 text-sm md:block">{STEPS.map((q, i) => <li key={q.id} aria-current={i === at ? 'step' : undefined} className={`flex gap-2 rounded-sm px-2 py-1.5 ${i === at ? 'bg-surface font-semibold' : 'text-muted'}`}><Mark tone={i < at ? 'ok' : 'muted'} />{l(q.name)}</li>)}</ol>}
        <div className="scroll-thin min-w-0 flex-1 overflow-y-auto p-5 md:p-7"><div className="mx-auto max-w-2xl space-y-5">
          {s.phase === 'welcome' && <><h2 className="text-2xl">{x('Install a new system', 'Pasang sistem baharu')}</h2><p className="text-muted">{s.path === 'windows' ? x('This path teaches the ideas behind Windows: drive letters, NTFS, and a recovery partition.', 'Laluan ini mengajar konsep Windows: huruf pemacu, NTFS dan partisyen pemulihan.') : x('This path teaches the ideas behind Linux: one folder tree that starts at /, ext4, and swap space.', 'Laluan ini mengajar konsep Linux: satu pokok folder yang bermula di /, ext4 dan ruang swap.')}</p><p className="text-muted">{x('You started from the USB stick, so the drives inside are idle and safe to change.', 'Anda bermula dari pemacu USB, jadi pemacu di dalam tidak digunakan dan selamat untuk diubah.')}</p>{w.mode === 'free' && !s.fixed && <Segmented label={x('Kind of system', 'Jenis sistem')} value={s.path} onChange={(path) => send({ type: 'path', path })} options={[{ value: 'windows', label: x('Windows ideas', 'Konsep Windows') }, { value: 'linux', label: x('Linux ideas', 'Konsep Linux') }]} />}<div>{next(x('Start', 'Mula'))}</div></>}
          {s.phase === 'kind' && <><h2 className="text-2xl">{x('Which kind of installation?', 'Jenis pemasangan yang mana?')}</h2><div className="grid gap-3">
            <button type="button" data-os="clean" className="btn h-auto justify-start whitespace-normal py-3 text-left" onClick={() => send({ type: 'kind', upgrade: false })}><span><span className="block font-semibold">{x('Clean installation', 'Pemasangan bersih')}</span><span className="block text-sm font-normal text-muted">{x('Starts with an empty system on a drive you choose.', 'Bermula dengan sistem kosong pada pemacu pilihan anda.')}</span></span></button>
            <button type="button" data-os="upgrade" className="btn h-auto justify-start whitespace-normal py-3 text-left" onClick={() => send({ type: 'kind', upgrade: true })}><span><span className="block font-semibold">{x('Upgrade', 'Naik taraf')}</span><span className="block text-sm font-normal text-muted">{x('Keeps the files and programs of a system that is already on the drive.', 'Mengekalkan fail dan program sistem yang sudah ada pada pemacu.')}</span></span></button></div>{back()}</>}
          {s.phase === 'disk' && <><h2 className="text-2xl">{x('Where should it go?', 'Di mana ia patut dipasang?')}</h2><p className="text-muted">{x('Look at the size and at what is already there. The names of real drives are often this unhelpful.', 'Lihat saiz dan apa yang sudah ada. Nama pemacu sebenar selalunya sesukar ini.')}</p>
            <div role="radiogroup" aria-label={x('Drive', 'Pemacu')} className="space-y-2">{s.disks.map((d, i) => <label key={d.slot} data-disk={d.slot} className={`block cursor-pointer rounded-md border p-3 ${s.target === d.slot ? 'border-accent bg-surface' : 'border-line hover:bg-surface'}`}><span className="mb-2 flex items-center gap-2.5 font-semibold"><input type="radio" name="disk" checked={s.target === d.slot} onChange={() => send({ type: 'disk', slot: d.slot })} className="accent-[var(--accent)]" />{x('Drive', 'Pemacu')} {i}, {getPart(d.id).name}, {d.gb} GB</span><DiskBar gb={d.gb} parts={d.parts} /></label>)}</div><div className="flex gap-2">{back()}{next(x('Continue', 'Teruskan'))}</div></>}
          {s.phase === 'layout' && disk && <><h2 className="text-2xl">{x('How should the drive be divided?', 'Bagaimana pemacu patut dibahagikan?')}</h2><Segmented label={x('Partitioning', 'Pembahagian')} value={s.manual ? 'manual' : 'auto'} onChange={(v) => send({ type: 'mode', manual: v === 'manual' })} options={[{ value: 'auto', label: x('Do it for me', 'Buat untuk saya') }, { value: 'manual', label: x('I will divide it', 'Saya bahagikan') }]} />
            {s.manual ? <Manual /> : <><p className="text-muted">{x('The installer uses the whole drive and creates what the system needs.', 'Pemasang menggunakan seluruh pemacu dan mencipta apa yang diperlukan oleh sistem.')}</p><DiskBar gb={disk.gb} parts={autoLayout(s.path, disk)} /></>}<div className="flex gap-2">{back()}{next(x('Continue', 'Teruskan'))}</div></>}
          {s.phase === 'confirm' && disk && <><h2 className="text-2xl">{x('Check before you write', 'Semak sebelum menulis')}</h2><DiskBar gb={disk.gb} parts={s.manual ? disk.parts : autoLayout(s.path, disk)} />
            {!s.manual && atRisk(s).length > 0 ? <p className="flex gap-2" role="alert"><Mark tone="err" />{x(`This erases ${atRisk(s).map((p) => p.label).join(', ')}. Go back if you want to keep it.`, `Ini memadam ${atRisk(s).map((p) => p.label).join(', ')}. Kembali jika anda mahu menyimpannya.`)}</p> : <p className="flex gap-2 text-muted"><Mark tone="ok" />{x('No files you know about are on this drive.', 'Tiada fail yang anda ketahui pada pemacu ini.')}</p>}
            <p className="text-muted">{x('After this step, the old contents of the drive cannot be read back.', 'Selepas langkah ini, kandungan lama pemacu tidak boleh dibaca semula.')}</p><div className="flex gap-2">{back()}{next(x('Erase the drive and install', 'Padam pemacu dan pasang'), () => send({ type: 'confirm' }))}</div></>}
          {s.phase === 'copy' && <><h2 className="text-2xl">{x('Copying the system', 'Menyalin sistem')}</h2><div role="progressbar" aria-label={x('Installation', 'Pemasangan')} aria-valuenow={Math.round(s.progress * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${s.progress * 100}%` }} /></div><p aria-live="polite">{l(step.text)}</p><p className="text-sm text-muted">{x('A real installation takes ten to thirty minutes. Leave the power on until it finishes.', 'Pemasangan sebenar mengambil masa sepuluh hingga tiga puluh minit. Biarkan kuasa hidup sehingga selesai.')}</p></>}
          {s.phase === 'restart' && <><h2 className="text-2xl">{x('The files are in place', 'Fail sudah tersedia')}</h2><p className="text-muted">{x('The computer has to restart from the drive. If the USB stick is still first in line, this installer opens again.', 'Komputer perlu bermula semula dari pemacu. Jika pemacu USB masih yang pertama, pemasang ini akan dibuka semula.')}</p>
            <div className="flex flex-wrap gap-2">{w.build.usb !== 'none' && <button type="button" className="btn" data-os="unplug" onClick={() => w.act({ type: 'usb', value: 'none' })}>{x('Unplug the USB stick', 'Cabut pemacu USB')}</button>}{next(x('Restart now', 'Mula semula sekarang'), reboot)}</div>{w.build.usb === 'none' && <p className="flex gap-2 text-sm"><Mark tone="ok" />{x('The stick is out.', 'Pemacu USB sudah dicabut.')}</p>}</>}
          {s.phase === 'setup' && <><h2 className="text-2xl">{x('Make it yours', 'Jadikan ia milik anda')}</h2><p className="text-muted">{s.path === 'windows' ? x('The first account can change everything on the computer. Use a normal account for daily work.', 'Akaun pertama boleh mengubah segala-galanya pada komputer. Gunakan akaun biasa untuk kerja harian.') : x('Your account works without full rights. It asks for your password when a command needs them.', 'Akaun anda bekerja tanpa hak penuh. Ia meminta kata laluan apabila arahan memerlukannya.')}</p>
            <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm"><span className="font-semibold">{x('Computer name', 'Nama komputer')}</span><input className="field mt-1" autoComplete="off" maxLength={24} placeholder={x('for example desk-pc', 'contohnya pc-meja')} value={s.computer} onChange={(e) => send({ type: 'name', computer: e.target.value })} /></label><label className="block text-sm"><span className="font-semibold">{x('Account name', 'Nama akaun')}</span><input className="field mt-1" autoComplete="off" maxLength={24} placeholder={x('any name', 'sebarang nama')} value={s.user} onChange={(e) => send({ type: 'name', user: e.target.value })} /></label></div>
            <label className="flex items-center gap-2.5"><input type="checkbox" className="size-4 accent-[var(--accent)]" checked={s.password} onChange={(e) => send({ type: 'name', password: e.target.checked })} />{x('Protect the account with a password (you do not type one here)', 'Lindungi akaun dengan kata laluan (anda tidak menaipnya di sini)')}</label>{next(x('Finish', 'Selesai'))}</>}
          {s.note && <p role="status" data-testid="os-note" className="flex gap-2 rounded-md bg-surface p-3 text-sm"><Mark tone={s.note.tone} />{l(s.note.text)}</p>}
        </div></div>
      </div>
    </div>
  );
}

function Manual() {
  const { state: s, send } = useOs(); const { x, l } = useLang(); const [use, setUse] = useState<Use>('efi'); const [gb, setGb] = useState('0.5'); const [fs, setFs] = useState<Fs>('fat32');
  const disk = s!.disks.find((d) => d.slot === s!.target)!; const uses: Use[] = s!.path === 'linux' ? ['efi', 'system', 'swap', 'data'] : ['efi', 'system', 'recovery', 'data'];
  const pick = (u: Use) => { setUse(u); setGb(String(u === 'efi' ? 0.5 : u === 'swap' ? 8 : u === 'recovery' ? 1 : Math.max(0, free(disk) - (u === 'system' && s!.path === 'linux' ? 8 : 0)))); };
  return (
    <div className="space-y-4" data-testid="partitions">
      <DiskBar gb={disk.gb} parts={disk.parts} />
      {disk.parts.length > 0 && <ul className="divide-y divide-line border-y border-line text-sm">{disk.parts.map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><b className="font-semibold">{p.label ?? l(USE_NAME[p.use])}</b> {p.gb} GB, {p.fs ? FS_NAME[p.fs] : ''}</span><span className="flex items-center gap-2"><label className="flex items-center gap-1.5"><span className="sr-only">{x('File system', 'Sistem fail')}</span><select className="field py-1" value={p.fs ?? ''} onChange={(e) => send({ type: 'format', id: p.id, fs: e.target.value as Fs })}>{(Object.keys(FS_NAME) as Fs[]).map((f) => <option key={f} value={f}>{FS_NAME[f]}</option>)}</select></label><button type="button" className="btn btn-sm btn-danger" onClick={() => send({ type: 'delete', id: p.id })} aria-label={x(`Delete ${p.label ?? l(USE_NAME[p.use])}`, `Padam ${p.label ?? l(USE_NAME[p.use])}`)}>{x('Delete', 'Padam')}</button></span></li>)}</ul>}
      <div className="grid items-end gap-2 sm:grid-cols-[1fr_6rem_8rem_auto]">
        <label className="block text-sm"><span className="font-semibold">{x('Purpose', 'Tujuan')}</span><select className="field mt-1" data-os="use" value={use} onChange={(e) => pick(e.target.value as Use)}>{uses.map((u) => <option key={u} value={u}>{l(USE_NAME[u])}</option>)}</select></label>
        <label className="block text-sm"><span className="font-semibold">GB</span><input className="field mt-1" inputMode="decimal" value={gb} onChange={(e) => setGb(e.target.value)} /></label>
        <label className="block text-sm"><span className="font-semibold">{x('File system', 'Sistem fail')}</span><select className="field mt-1" data-os="fs" value={fs} onChange={(e) => setFs(e.target.value as Fs)}>{(Object.keys(FS_NAME) as Fs[]).map((f) => <option key={f} value={f}>{FS_NAME[f]}</option>)}</select></label>
        <button type="button" className="btn" data-os="add" onClick={() => send({ type: 'add', use, gb: Number(gb), fs })}>{x('Add', 'Tambah')}</button>
      </div>
      <p className="text-sm text-muted">{x(`The firmware needs a small FAT32 boot partition. The system goes on ${FS_NAME[systemFs(s!.path)]}.`, `Perisian tegar memerlukan partisyen but FAT32 yang kecil. Sistem diletakkan pada ${FS_NAME[systemFs(s!.path)]}.`)}</p>
    </div>
  );
}

const TASKS: Record<'windows' | 'linux', { id: Task; name: L; why: L; act: L }[]> = {
  windows: [
    { id: 'updates', name: t('Install updates', 'Pasang kemas kini'), why: t('The installer is older than the newest security fixes.', 'Pemasang lebih lama daripada pembaikan keselamatan terkini.'), act: t('Check for updates', 'Semak kemas kini') },
    { id: 'drivers', name: t('Install the graphics driver', 'Pasang pemacu grafik'), why: t('The screen runs in a basic mode until the card has its own driver.', 'Skrin berjalan dalam mod asas sehingga kad mempunyai pemacunya sendiri.'), act: t('Install the driver', 'Pasang pemacu') },
    { id: 'backup', name: t('Create a restore point', 'Cipta titik pemulihan'), why: t('It gives you a way back if a later change goes wrong.', 'Ia memberi jalan pulang jika perubahan kemudian gagal.'), act: t('Create it now', 'Cipta sekarang') },
  ],
  linux: [
    { id: 'updates', name: t('Refresh the package list and upgrade', 'Segarkan senarai pakej dan naik taraf'), why: t('One package manager updates the system and every program from the same source.', 'Satu pengurus pakej mengemas kini sistem dan setiap program dari sumber yang sama.'), act: t('Run the upgrade', 'Jalankan naik taraf') },
    { id: 'drivers', name: t('Check the graphics driver', 'Semak pemacu grafik'), why: t('Many cards work with the driver in the kernel. Some need an extra package for full speed.', 'Banyak kad berfungsi dengan pemacu dalam kernel. Sesetengahnya memerlukan pakej tambahan untuk kelajuan penuh.'), act: t('Install the package', 'Pasang pakej') },
    { id: 'backup', name: t('Take a system snapshot', 'Ambil syot kilat sistem'), why: t('It gives you a way back if a later change goes wrong.', 'Ia memberi jalan pulang jika perubahan kemudian gagal.'), act: t('Take it now', 'Ambil sekarang') },
  ],
};

function Desktop({ onClose }: { onClose: () => void }) {
  const { state: s, send } = useOs(); const { x, l } = useLang(); const list = TASKS[s!.path]; const crisp = s!.tasks.includes('drivers');
  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[linear-gradient(160deg,#1d4f6b,#12283c)] text-text" role="region" aria-label={x('Simulated desktop', 'Desktop simulasi')} data-testid="os-desktop" data-done={osDone(s!)}>
      <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto p-5"><div className="w-full max-w-lg rounded-md bg-panel p-5 shadow-lg">
        <h2 className="text-xl">{x('First jobs on a new system', 'Tugas pertama pada sistem baharu')}</h2><p className="mt-1 text-sm text-muted">{crisp ? x('The screen now runs at its full resolution.', 'Skrin kini berjalan pada resolusi penuh.') : x('Basic display, 1024 × 768. The graphics driver is missing.', 'Paparan asas, 1024 × 768. Pemacu grafik belum dipasang.')}</p>
        <ul className="mt-4 divide-y divide-line">{list.map((q) => { const ok = s!.tasks.includes(q.id); return <li key={q.id} className="flex items-start justify-between gap-4 py-3"><div className="flex gap-2.5"><Mark tone={ok ? 'ok' : 'muted'} /><div><p className="font-semibold">{l(q.name)}</p><p className="text-sm text-muted">{l(q.why)}</p></div></div>{!ok && <button type="button" className="btn btn-sm shrink-0" data-os-task={q.id} onClick={() => send({ type: 'task', task: q.id })}>{l(q.act)}</button>}</li>; })}</ul>
        {osDone(s!) && <p className="mt-4 flex gap-2 font-semibold" role="status"><Mark tone="ok" />{x('The computer is ready to use.', 'Komputer sedia untuk digunakan.')}</p>}
      </div></div>
      <div className="flex items-center justify-between gap-3 bg-black/45 px-4 py-2 text-sm text-white"><span>{s!.user}@{s!.computer}</span><button type="button" className="btn btn-sm" onClick={onClose}>{x('Look at the computer', 'Lihat komputer')}</button></div>
    </div>
  );
}
