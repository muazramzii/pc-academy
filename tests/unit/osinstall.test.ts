import { describe, expect, it } from 'vitest';
import { readyBuild } from '@/sim/build';
import { disksOf, layoutProblem, osDone, osReduce, osScore, osStart, type OsAction, type OsPath, type OsState } from '@/sim/osinstall';

const disks = () => disksOf({ ...readyBuild({ storage: { m2_1: 'nvme-1tb', bay1: 'ssd-500' } }), osOn: ['bay1'] }, { bay1: 'Family photos' });
const run = (s: OsState, ...a: OsAction[]) => a.reduce(osReduce, s);
const upTo = (path: OsPath, slot: 'm2_1' | 'bay1') => run(osStart(path, disks()), { type: 'next' }, { type: 'kind', upgrade: false }, { type: 'disk', slot }, { type: 'next' });
const finish = (s: OsState) => run(s, { type: 'tick', by: 1 }, { type: 'booted' }, { type: 'name', computer: 'desk-pc', user: 'Learner', password: true }, { type: 'next' }, { type: 'task', task: 'updates' }, { type: 'task', task: 'drivers' }, { type: 'task', task: 'backup' });

describe('system installation', () => {
  it('sees an old drive with files and a new empty one', () => {
    const [a, b] = disks(); expect(a.parts).toEqual([]); expect(b.parts.some((p) => p.label === 'Family photos')).toBe(true);
  });
  for (const path of ['windows', 'linux'] as const) it(`installs the ${path} path on the empty drive without mistakes`, () => {
    const s = finish(run(upTo(path, 'm2_1'), { type: 'next' }, { type: 'confirm' }));
    expect(osDone(s)).toBe(true); expect(osScore(s)).toBe(100); expect(s.installedOn).toBe('m2_1'); expect(s.lost).toEqual([]);
    expect(s.disks[0].parts.find((p) => p.use === 'system')?.fs).toBe(path === 'windows' ? 'ntfs' : 'ext4');
  });
  it('records the files lost when the wrong drive is erased', () => {
    const s = run(upTo('windows', 'bay1'), { type: 'next' }, { type: 'confirm' }); expect(s.lost).toEqual(['Family photos']); expect(osScore(finish(s))).toBeLessThan(80);
  });
  it('explains an upgrade on an empty drive', () => {
    const s = run(osStart('windows', disks()), { type: 'next' }, { type: 'kind', upgrade: true }); expect(s.phase).toBe('kind'); expect(s.mistakes).toBe(1);
  });
  it('checks a manual layout', () => {
    let s = run(upTo('linux', 'm2_1'), { type: 'mode', manual: true }, { type: 'next' }); expect(s.phase).toBe('layout'); expect(layoutProblem(s)?.en).toContain('EFI');
    s = run(s, { type: 'add', use: 'efi', gb: 0.5, fs: 'ext4' }, { type: 'add', use: 'system', gb: 100, fs: 'ntfs' }); expect(layoutProblem(s)?.en).toContain('FAT32');
    s = run(s, { type: 'format', id: 1, fs: 'fat32' }); expect(layoutProblem(s)?.en).toContain('ext4');
    s = run(s, { type: 'format', id: 2, fs: 'ext4' }); expect(layoutProblem(s)).toBeNull(); expect(run(s, { type: 'next' }).phase).toBe('confirm');
    expect(run(s, { type: 'add', use: 'data', gb: 5000, fs: 'ext4' }).note?.tone).toBe('warn');
  });
  it('opens again when the stick still comes first', () => {
    const s = run(upTo('windows', 'm2_1'), { type: 'next' }, { type: 'confirm' }, { type: 'tick', by: 1 }, { type: 'again' }); expect(s.phase).toBe('restart'); expect(s.mistakes).toBe(1);
  });
  it('asks for a usable name and a password', () => {
    const s = run(upTo('windows', 'm2_1'), { type: 'next' }, { type: 'confirm' }, { type: 'tick', by: 1 }, { type: 'booted' });
    expect(run(s, { type: 'name', computer: '1 bad', user: 'a', password: true }, { type: 'next' }).phase).toBe('setup');
    expect(run(s, { type: 'name', computer: 'ok', user: 'a', password: false }, { type: 'next' }).phase).toBe('setup');
  });
});
