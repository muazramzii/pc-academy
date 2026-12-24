// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyAction, type Action } from '@/sim/assembly';
import { emptyBuild, readyBuild } from '@/sim/build';
import { diagnose, evaluateBoot } from '@/sim/boot';
import { checkCompatibility, partsFromBuild } from '@/sim/compat';
import { steadyState } from '@/sim/thermal';
import { isSettled, loadSavedBuild, saveBuild, useWorkshop } from '@/store/workshop';
import { useProgress } from '@/store/progress';
import { fullBuild } from '../helpers/full-build';

const w = () => useWorkshop.getState();
const must = (...a: Action[]) => a.forEach((x) => { const r = w().act(x); expect(r.ok, `${JSON.stringify(x)}: ${r.message.en}`).toBe(true); });

window.matchMedia = ((q: string) => ({ matches: false, media: q })) as unknown as typeof window.matchMedia;

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); useProgress.getState().resetAll(); w().start('free'); });
afterEach(() => { w().shutDown(); vi.useRealTimers(); });
const press = () => { const r = w().power(); vi.runAllTimers(); return r; };

describe('workshop', () => {
  it('builds a whole computer from an empty bench and starts it', () => {
    must(...fullBuild());
    expect(diagnose(w().build)).toEqual([]);
    expect(w().stats).toMatchObject({ mistakes: 0, unsafe: 0 });
    press();
    expect(isSettled(w())).toBe(true);
    expect(w().report!.outcome).toBe('os');
    expect(w().running).toBe(true);
    expect(useProgress.getState().boots).toBe(1);
    expect(useProgress.getState().achievements).toContain('first-boot');
    useWorkshop.getState().shutDown(); useWorkshop.getState().power({ demo: true }); vi.runAllTimers();
    expect(useProgress.getState().boots, 'a lab that starts by itself does not count').toBe(1);
  });

  it('accepts the same steps in guided mode', () => {
    let b = emptyBuild();
    for (const a of fullBuild()) { const r = applyAction(b, a, { powered: false, strict: true }); expect(r.ok, `${JSON.stringify(a)}: ${r.message.en}`).toBe(true); b = r.build; }
    expect(evaluateBoot(b).outcome).toBe('os');
  });

  it('recovers from an invalid installation without losing work', () => {
    must({ type: 'install', slot: 'motherboard', id: 'aurora-b650' });
    const before = w().build;
    expect(w().act({ type: 'install', slot: 'cpu', id: 'kestrel-5-760', turns: 0 }).code).toBe('needs-step');
    expect(w().build).toBe(before);
    must({ type: 'socket', open: true });
    expect(w().act({ type: 'install', slot: 'cpu', id: 'kestrel-5-760', turns: 1 }).code).toBe('misaligned');
    expect(w().act({ type: 'install', slot: 'cpu', id: 'meridian-i5-136k', turns: 0 }).code).toBe('incompatible');
    expect(w().stats.mistakes).toBeGreaterThanOrEqual(2);
    must({ type: 'install', slot: 'cpu', id: 'kestrel-5-760', turns: 0 }, { type: 'secure', slot: 'cpu' });
    expect(w().build.slots.cpu?.secured).toBe(true);
  });

  it('undoes and redoes every step', () => {
    must({ type: 'install', slot: 'case', id: 'frame-mid' }, { type: 'install', slot: 'motherboard', id: 'aurora-b650' });
    w().undo(); expect(w().build.slots.motherboard).toBeUndefined();
    w().redo(); expect(w().build.slots.motherboard?.id).toBe('aurora-b650');
  });

  it('moves from failed POST to the desktop after a repair with the power off', () => {
    const b = readyBuild(); b.cables.eps1 = 'off'; w().start('free', b);
    press();
    expect(w().report).toMatchObject({ outcome: 'post-fail', stoppedBy: 'eps' });
    expect(w().act({ type: 'connect', cable: 'eps1' }).ok).toBe(false);
    w().isolatePower();
    must({ type: 'connect', cable: 'eps1' }, { type: 'psuSwitch', on: true });
    press();
    expect(w().report!.outcome).toBe('os');
    const states = w().report!.events.map((e) => e.state);
    expect(states.indexOf('CPU_INIT')).toBeLessThan(states.indexOf('MEMORY_INIT'));
    expect(states.at(-1)).toBe('OPERATIONAL');
  });

  it('shows hardware changes to the BIOS', () => {
    const b = readyBuild();
    expect(evaluateBoot(b).detected.ramGb).toBe(32);
    const one = structuredClone(b); delete one.slots.dimm4;
    expect(evaluateBoot(one).detected).toMatchObject({ ramGb: 16, channels: 1 });
    const none = structuredClone(b); delete none.slots.m2_1;
    expect(evaluateBoot(none)).toMatchObject({ outcome: 'no-boot-device', biosAccessible: true });
    const fan = structuredClone(b); fan.cables.cpuFan = 'off';
    expect(steadyState(b, 'idle').cpuFanRpm).toBeGreaterThan(0);
    expect(steadyState(fan, 'idle').cpuFanRpm).toBe(0);
  });

  it('applies BIOS settings and recovers with a CMOS reset', () => {
    w().start('free', readyBuild());
    press();
    must({ type: 'bios', patch: { memoryProfile: 'overclock' } });
    w().shutDown(); press();
    expect(w().report!.outcome).toBe('post-fail');
    w().isolatePower();
    must({ type: 'clearCmos' }, { type: 'psuSwitch', on: true });
    press();
    expect(w().report!.outcome).toBe('os');
  });

  it('reports compatibility warnings for the current parts', () => {
    const r = checkCompatibility(partsFromBuild(readyBuild({ psu: 'volt-350', gpu: 'vantage-g7' })));
    expect(r.filter((x) => x.status === 'incompatible').map((x) => x.rule)).toEqual(expect.arrayContaining(['psu-power']));
  });

  it('saves a build and restores exactly the same one', () => {
    must(...fullBuild().slice(0, 12));
    const saved = structuredClone(w().build);
    expect(saveBuild()).toBe(true);
    w().start('free');
    w().load(loadSavedBuild()!);
    expect(w().build).toEqual(saved);
  });

  it('ignores a damaged save', () => {
    localStorage.setItem('pc-academy-build', '{"slots":{"cpu":{"id":"nothing"}},"cables":{},"bios":{}}'); expect(loadSavedBuild()).toBeNull();
    localStorage.setItem('pc-academy-build', 'not json'); expect(loadSavedBuild()).toBeNull();
  });
});
