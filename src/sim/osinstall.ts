import { findPart } from '@/data/hardware';
import { STORAGE_SLOTS } from './build';
import type { BuildConfiguration, L, StorageSlot } from './types';

const t = (en: string, ms: string): L => ({ en, ms });

/*
 * The idea behind installing an operating system, for two families of system. The screens are original and
 * nothing here can reach a real drive: every disk is an entry in this file's own state.
 */
export type OsPath = 'windows' | 'linux';
export type Fs = 'fat32' | 'ntfs' | 'ext4' | 'swap';
export type Use = 'efi' | 'system' | 'swap' | 'data' | 'recovery';
export interface Partition { id: number; gb: number; use: Use; fs: Fs | null; label?: string }
export interface Disk { slot: StorageSlot; id: string; gb: number; parts: Partition[] }
export type Phase = 'welcome' | 'kind' | 'disk' | 'layout' | 'confirm' | 'copy' | 'restart' | 'setup' | 'desktop';
export type Task = 'updates' | 'drivers' | 'backup';

export interface OsState {
  path: OsPath;
  /** The stick was made for this path, so it cannot be changed here. */
  fixed: boolean;
  phase: Phase;
  disks: Disk[];
  target: StorageSlot | null;
  manual: boolean;
  /** 0 to 1 while files are copied. */
  progress: number;
  installedOn: StorageSlot | null;
  computer: string;
  user: string;
  password: boolean;
  tasks: Task[];
  mistakes: number;
  /** Labels of partitions with files that were erased. */
  lost: string[];
  note: { text: L; tone: 'ok' | 'warn' | 'err' | 'info' } | null;
}

export type OsAction =
  | { type: 'next' } | { type: 'back' }
  | { type: 'path'; path: OsPath }
  | { type: 'kind'; upgrade: boolean }
  | { type: 'disk'; slot: StorageSlot }
  | { type: 'mode'; manual: boolean }
  | { type: 'add'; use: Use; gb: number; fs: Fs }
  | { type: 'format'; id: number; fs: Fs }
  | { type: 'delete'; id: number }
  | { type: 'confirm' }
  | { type: 'tick'; by: number }
  | { type: 'again' }
  | { type: 'booted' }
  | { type: 'name'; computer?: string; user?: string; password?: boolean }
  | { type: 'task'; task: Task };

export const osStart = (path: OsPath, disks: Disk[], fixed = false): OsState => ({
  path, fixed, phase: 'welcome', disks: structuredClone(disks), target: null, manual: false, progress: 0, installedOn: null,
  computer: '', user: '', password: false, tasks: [], mistakes: 0, lost: [], note: null,
});

/** The drives of a build as the installer sees them. `files` names partitions that hold someone's work. */
export const disksOf = (b: BuildConfiguration, files: Partial<Record<StorageSlot, string>> = {}): Disk[] => STORAGE_SLOTS.flatMap((slot) => {
  const d = findPart(b.slots[slot]?.id, 'storage'); if (!d) return [];
  const old = b.osOn.includes(slot); const label = files[slot]; const parts: Partition[] = [];
  if (old) parts.push({ id: 1, gb: 0.1, use: 'efi', fs: 'fat32' }, { id: 2, gb: Math.round(d.gb * (label ? 0.36 : 0.99)), use: 'system', fs: 'ntfs' });
  if (label) parts.push({ id: 3, gb: Math.round(d.gb * 0.62), use: 'data', fs: 'ntfs', label });
  return [{ slot, id: d.id, gb: d.gb, parts }];
});

export const FS_NAME: Record<Fs, string> = { fat32: 'FAT32', ntfs: 'NTFS', ext4: 'ext4', swap: 'swap' };
export const USE_NAME: Record<Use, L> = {
  efi: t('Boot (EFI)', 'But (EFI)'), system: t('System', 'Sistem'), swap: t('Swap', 'Swap'), data: t('Files', 'Fail'), recovery: t('Recovery', 'Pemulihan'),
};
const MIN_SYSTEM = { windows: 64, linux: 25 };
export const systemFs = (p: OsPath): Fs => (p === 'windows' ? 'ntfs' : 'ext4');
export const used = (d: Disk) => d.parts.reduce((n, p) => n + p.gb, 0);
export const free = (d: Disk) => Math.max(0, Math.round((d.gb - used(d)) * 10) / 10);

/** What the installer would do on its own with the free space of an empty disk. */
export function autoLayout(path: OsPath, d: Disk): Partition[] {
  return path === 'windows'
    ? [{ id: 1, gb: 0.1, use: 'efi', fs: 'fat32' }, { id: 2, gb: d.gb - 1.1, use: 'system', fs: 'ntfs', label: 'C:' }, { id: 3, gb: 1, use: 'recovery', fs: 'ntfs' }]
    : [{ id: 1, gb: 0.5, use: 'efi', fs: 'fat32' }, { id: 2, gb: d.gb - 8.5, use: 'system', fs: 'ext4', label: '/' }, { id: 3, gb: 8, use: 'swap', fs: 'swap' }];
}

/** Why a disk cannot take the system yet, or null when it can. */
export function layoutProblem(s: OsState): L | null {
  const d = s.disks.find((q) => q.slot === s.target);
  if (!d) return t('Choose a drive first.', 'Pilih pemacu dahulu.');
  const efi = d.parts.find((p) => p.use === 'efi'); const sys = d.parts.find((p) => p.use === 'system');
  if (!efi) return t('There is no boot (EFI) partition. The firmware needs a small FAT32 one to find the bootloader.', 'Tiada partisyen but (EFI). Perisian tegar memerlukan partisyen FAT32 yang kecil untuk mencari pemuat but.');
  if (efi.fs !== 'fat32') return t('The boot partition must be FAT32. The firmware cannot read other file systems.', 'Partisyen but mesti FAT32. Perisian tegar tidak dapat membaca sistem fail lain.');
  if (efi.gb < 0.1) return t('The boot partition needs at least 0.1 GB.', 'Partisyen but memerlukan sekurang-kurangnya 0.1 GB.');
  if (!sys) return t('There is no system partition to install to.', 'Tiada partisyen sistem untuk dipasang.');
  if (sys.fs !== systemFs(s.path)) return s.path === 'windows'
    ? t('This family of system installs to NTFS. Format the system partition again.', 'Keluarga sistem ini dipasang pada NTFS. Format semula partisyen sistem.')
    : t('Use ext4 for the system partition. It stores the file permissions that this family of system relies on.', 'Gunakan ext4 untuk partisyen sistem. Ia menyimpan kebenaran fail yang diperlukan oleh keluarga sistem ini.');
  if (sys.gb < MIN_SYSTEM[s.path]) return t(`The system partition needs at least ${MIN_SYSTEM[s.path]} GB.`, `Partisyen sistem memerlukan sekurang-kurangnya ${MIN_SYSTEM[s.path]} GB.`);
  return null;
}

/** Files that will be gone if the installation goes ahead. */
export const atRisk = (s: OsState) => (s.disks.find((q) => q.slot === s.target)?.parts ?? []).filter((p) => p.use === 'data' && p.label);

const ORDER: Phase[] = ['welcome', 'kind', 'disk', 'layout', 'confirm', 'copy', 'restart'];

export function osReduce(s: OsState, a: OsAction): OsState {
  const say = (tone: 'ok' | 'warn' | 'err' | 'info', text: L): OsState['note'] => ({ tone, text });
  const disk = s.disks.find((d) => d.slot === s.target);
  const edit = (parts: Partition[]): OsState => ({ ...s, note: null, disks: s.disks.map((d) => (d.slot === s.target ? { ...d, parts } : d)) });
  switch (a.type) {
    case 'next': {
      if (s.phase === 'welcome') return { ...s, phase: 'kind', note: null };
      if (s.phase === 'disk') return s.target ? { ...s, phase: 'layout', note: null } : { ...s, note: say('warn', t('Choose the drive that should hold the system.', 'Pilih pemacu yang akan menyimpan sistem.')) };
      if (s.phase === 'layout') {
        if (!s.manual) return { ...s, phase: 'confirm', note: null };
        const bad = layoutProblem(s);
        return bad ? { ...s, mistakes: s.mistakes + 1, note: say('err', bad) } : { ...s, phase: 'confirm', note: null };
      }
      if (s.phase === 'setup') {
        const plain = /^[a-z][a-z0-9-]{0,14}$/i;
        if (!plain.test(s.computer)) return { ...s, note: say('warn', t('Give the computer a name of 1 to 15 letters, numbers or hyphens. It must start with a letter.', 'Beri komputer nama 1 hingga 15 huruf, nombor atau tanda sempang. Ia mesti bermula dengan huruf.')) };
        if (!s.user.trim()) return { ...s, note: say('warn', t('Type a name for your account.', 'Taip nama untuk akaun anda.')) };
        if (!s.password) return { ...s, note: say('warn', t('Turn on a password. Without one, anyone who sits down here owns the computer.', 'Hidupkan kata laluan. Tanpanya, sesiapa yang duduk di sini menguasai komputer.')) };
        return { ...s, phase: 'desktop', note: null };
      }
      return s;
    }
    case 'path': return s.phase === 'welcome' ? { ...s, path: a.path } : s;
    case 'back': { const i = ORDER.indexOf(s.phase); return i > 0 && i < 5 ? { ...s, phase: ORDER[i - 1], note: null } : s; }
    case 'kind':
      if (s.phase !== 'kind') return s;
      return a.upgrade
        ? { ...s, mistakes: s.mistakes + 1, note: say('warn', t('An upgrade needs an older version on the same drive. The new drive is empty, so choose a clean installation.', 'Naik taraf memerlukan versi lama pada pemacu yang sama. Pemacu baharu kosong, jadi pilih pemasangan bersih.')) }
        : { ...s, phase: 'disk', note: null };
    case 'disk': return s.phase === 'disk' ? { ...s, target: a.slot, note: null } : s;
    case 'mode': return { ...s, manual: a.manual, note: null };
    case 'add': {
      if (!disk) return s;
      const gb = Math.round(a.gb * 10) / 10;
      if (!(gb > 0) || gb > free(disk)) return { ...s, note: say('warn', t(`Only ${free(disk)} GB is free on this drive.`, `Hanya ${free(disk)} GB kosong pada pemacu ini.`)) };
      return edit([...disk.parts, { id: Math.max(0, ...disk.parts.map((p) => p.id)) + 1, gb, use: a.use, fs: a.fs, label: a.use === 'system' ? (s.path === 'windows' ? 'C:' : '/') : undefined }]);
    }
    case 'format': return disk ? edit(disk.parts.map((p) => (p.id === a.id ? { ...p, fs: a.fs } : p))) : s;
    case 'delete': {
      const p = disk?.parts.find((q) => q.id === a.id); if (!disk || !p) return s;
      const next = edit(disk.parts.filter((q) => q.id !== a.id));
      return p.use === 'data' && p.label ? { ...next, lost: [...s.lost, p.label], mistakes: s.mistakes + 1, note: say('err', t(`${p.label} was on that partition, and it is gone. On a real computer, only a backup brings it back.`, `${p.label} berada pada partisyen itu, dan kini hilang. Pada komputer sebenar, hanya sandaran dapat mengembalikannya.`)) } : next;
    }
    case 'confirm': {
      if (s.phase !== 'confirm' || !disk) return s;
      const gone = s.manual ? [] : atRisk(s).map((p) => p.label!);
      return {
        ...s, phase: 'copy', progress: 0, lost: [...s.lost, ...gone], mistakes: s.mistakes + (gone.length ? 1 : 0), note: null,
        disks: s.manual ? s.disks : s.disks.map((d) => (d.slot === s.target ? { ...d, parts: autoLayout(s.path, d) } : d)),
      };
    }
    case 'tick': {
      if (s.phase !== 'copy') return s;
      const progress = Math.min(1, s.progress + a.by);
      return progress >= 1 ? { ...s, progress, phase: 'restart', installedOn: s.target } : { ...s, progress };
    }
    case 'again': return s.installedOn && s.phase !== 'restart' ? s : { ...s, phase: s.installedOn ? 'restart' : 'welcome', mistakes: s.mistakes + (s.installedOn ? 1 : 0),
      note: s.installedOn ? say('warn', t('The installer started again because the USB stick still comes first. The system is already on the drive. Unplug the stick, or move the drive above it in the boot order.', 'Pemasang bermula semula kerana pemacu USB masih yang pertama. Sistem sudah ada pada pemacu. Cabut pemacu USB, atau alihkan pemacu ke atasnya dalam susunan but.')) : null };
    case 'booted': return s.installedOn && s.phase === 'restart' ? { ...s, phase: 'setup', note: null } : s;
    case 'name': return { ...s, computer: a.computer ?? s.computer, user: a.user ?? s.user, password: a.password ?? s.password, note: null };
    case 'task': return s.phase === 'desktop' && !s.tasks.includes(a.task) ? { ...s, tasks: [...s.tasks, a.task] } : s;
  }
}

export const osDone = (s: OsState) => s.phase === 'desktop' && (['updates', 'drivers', 'backup'] as Task[]).every((k) => s.tasks.includes(k));
export const osScore = (s: OsState) => Math.max(20, 100 - s.mistakes * 10 - s.lost.length * 15);

export const COPY_STEPS: Record<OsPath, { until: number; text: L }[]> = {
  windows: [
    { until: 0.08, text: t('Writing the partition table', 'Menulis jadual partisyen') }, { until: 0.16, text: t('Formatting', 'Memformat') }, { until: 0.7, text: t('Unpacking system files', 'Membuka fail sistem') },
    { until: 0.85, text: t('Adding built-in drivers', 'Menambah pemacu peranti terbina dalam') }, { until: 1, text: t('Writing the bootloader to the EFI partition', 'Menulis pemuat but ke partisyen EFI') },
  ],
  linux: [
    { until: 0.08, text: t('Writing the partition table', 'Menulis jadual partisyen') }, { until: 0.16, text: t('Creating file systems', 'Mencipta sistem fail') }, { until: 0.6, text: t('Unpacking the base system', 'Membuka sistem asas') },
    { until: 0.85, text: t('Installing packages and the kernel', 'Memasang pakej dan kernel') }, { until: 1, text: t('Writing the bootloader to the EFI partition', 'Menulis pemuat but ke partisyen EFI') },
  ],
};
