import { describe, expect, it } from 'vitest';
import { ANCHORS, applyAction, availableCables, cableScore, naturalChannel, type Action } from '@/sim/assembly';
import { FAN_SLOTS, emptyBuild, fanRuns, readyBuild } from '@/sim/build';
import { evaluateBoot } from '@/sim/boot';
import { getConnector } from '@/sim/connectors';
import { injectFault } from '@/sim/inject';
import { inspectBuild } from '@/sim/inspect';
import { readBuild } from '@/sim/migrate';
import { DAB, pasteFrom, spreadOf } from '@/sim/paste';
import { allTight, fullTurns, nextScrew, screwPlan } from '@/sim/screws';
import { airflowOf, steadyState } from '@/sim/thermal';
import type { BuildConfiguration, FaultId } from '@/sim/types';

const ready = (): BuildConfiguration => ({ ...readyBuild(), psuSwitch: false });
const inject = (b: BuildConfiguration, ids: FaultId[]) => ids.reduce(injectFault, b);
const on = (b: BuildConfiguration): BuildConfiguration => ({ ...b, psuSwitch: true });
const free = { powered: false, strict: false }; const strict = { powered: false, strict: true };
const go = (b: BuildConfiguration, ...a: Action[]) => a.reduce((q, x) => { const r = applyAction(q, x, free); expect(r.ok, r.message?.en).toBe(true); return r.build; }, b);
const bareCpu = () => { const b = ready(); return go(b, { type: 'remove', slot: 'cooler' }, { type: 'paste', amount: 'none' }); };

describe('thermal paste', () => {
  it('turns a dab into a result by amount and position', () => {
    expect(pasteFrom({ x: 0, y: 0, amount: 0 })).toBe('none');
    for (const [name, dab] of Object.entries(DAB)) if (dab) expect(pasteFrom(dab), name).toBe(name);
    expect(spreadOf({ x: 0, y: 0, amount: 0.9 }).coverage).toBeGreaterThan(spreadOf({ x: 0, y: 0, amount: 0.05 }).coverage);
  });
  it('heats the CPU more when the paste is missing, thin or off centre', () => {
    const t = (paste: BuildConfiguration['paste']) => steadyState({ ...readyBuild(), paste, pasteDab: null }, 'render').cpuC;
    expect(t('uneven')).toBeGreaterThan(t('good')); expect(t('little')).toBeGreaterThan(t('good')); expect(t('none')).toBeGreaterThan(t('uneven'));
  });
  it('is stored by the action and removed by cleaning', () => {
    const b = go(bareCpu(), { type: 'dab', dab: { x: 0.8, y: 0.7, amount: 0.3 } });
    expect(b.paste).toBe('uneven'); expect(b.pasteDab).not.toBeNull();
    const clean = go(b, { type: 'paste', amount: 'none' });
    expect(clean.paste).toBe('none'); expect(clean.pasteDab).toBeNull();
  });
});

describe('screws', () => {
  const loose = () => go(ready(), { type: 'unsecure', slot: 'cooler' });
  it('secures a cooler after every screw, in the suggested order', () => {
    let b = loose(); const plan = screwPlan(b, 'cooler')!;
    for (let i = 0; i < plan.at.length * plan.passes; i++) { const r = applyAction(b, { type: 'tighten', slot: 'cooler', n: nextScrew(plan, b.turns.cooler ?? []) }, strict); expect(r.ok).toBe(true); b = r.build; }
    expect(allTight(plan, b.turns.cooler ?? fullTurns(plan))).toBe(true); expect(b.slots.cooler!.secured).toBe(true); expect(b.unevenPressure).toBe(false);
  });
  it('refuses the wrong order in lessons, and lets free building learn the result', () => {
    const b = loose(); const plan = screwPlan(b, 'cooler')!; const first = applyAction(b, { type: 'tighten', slot: 'cooler', n: 0 }, strict).build;
    expect(applyAction(first, { type: 'tighten', slot: 'cooler', n: 0 }, strict).ok).toBe(false);
    let c = b; for (let i = 0; i < plan.at.length; i++) for (let p = 0; p < plan.passes; p++) c = applyAction(c, { type: 'tighten', slot: 'cooler', n: i }, free).build;
    if (plan.passes > 1) { expect(c.unevenPressure).toBe(true); expect(evaluateBoot(on(c)).faults.map((f) => f.id)).toContain('cooler-uneven'); expect(steadyState(c, 'render').cpuC).toBeGreaterThan(steadyState(readyBuild(), 'render').cpuC); }
    expect(go(c, { type: 'unsecure', slot: 'cooler' }, { type: 'secure', slot: 'cooler' }).unevenPressure).toBe(false);
  });
  it('plans a board screw for each hole of its size', () => {
    const b = readyBuild(); const plan = screwPlan(b, 'motherboard')!;
    expect(plan.at.length).toBeGreaterThanOrEqual(4); expect(plan.even).toBeFalsy();
  });
  it('reports a board that is resting on loose screws', () => {
    expect(evaluateBoot(inject(readyBuild(), ['board-loose'])).faults.map((f) => f.id)).toContain('board-loose');
  });
});

describe('fans and cables', () => {
  it('moves less air at lower speed and none through a hub without power', () => {
    const b = ready(); const slow = go(b, ...FAN_SLOTS.filter((f) => b.slots[f]).map((slot) => ({ type: 'fanSpeed', slot, value: 0.3 }) as Action));
    expect(airflowOf(slow).flow).toBeLessThan(airflowOf(b).flow); expect(steadyState(slow, 'gaming').gpuC).toBeGreaterThan(steadyState(b, 'gaming').gpuC);
    const hub = go(b, { type: 'fanHub', on: true }); const dead = { ...hub, cables: { ...hub.cables, hubPower: undefined } } as BuildConfiguration;
    expect(FAN_SLOTS.filter((f) => b.slots[f]).some((f) => fanRuns(dead, f))).toBe(false);
    expect(evaluateBoot(on(dead)).faults.map((f) => f.id)).toContain('fan-hub');
    const live = go(dead, { type: 'connect', cable: 'hubPower' }); expect(FAN_SLOTS.filter((f) => b.slots[f]).every((f) => fanRuns(live, f))).toBe(true);
  });
  it('scores routing from the path, the ties and what is missing', () => {
    const b = ready(); const best = cableScore(b); const mess = { ...b, routed: [], anchors: [] } as BuildConfiguration;
    expect(cableScore(mess).score).toBeLessThan(best.score); expect(best.ties).toBeLessThanOrEqual(ANCHORS);
    const all = availableCables(mess).filter((c) => getConnector(c).inCase && mess.cables[c] === 'on');
    const tidy = go(mess, ...all.map((cable) => ({ type: 'route', cable, on: true, via: naturalChannel(cable) }) as Action)); const tied = go(tidy, { type: 'anchor', n: 0, on: true });
    expect(cableScore(tidy).score).toBeGreaterThanOrEqual(80); expect(cableScore(tied).score).toBeGreaterThan(cableScore(tidy).score); expect(cableScore(tidy).fanHazard).toEqual([]);
    const long = go(mess, { type: 'route', cable: 'eps1', on: true, via: 'low' }); expect(cableScore(long).detours).toContain('eps1');
  });
});

describe('boot order', () => {
  it('stops at an empty first device only when falling back is off', () => {
    const bad = inject(readyBuild(), ['boot-order']); const r = evaluateBoot(bad);
    expect(r.outcome).toBe('no-boot-device'); expect(r.faults.map((f) => f.id)).toContain('boot-order');
    const fixed = applyAction(bad, { type: 'bios', patch: { bootOrder: ['m2_1', 'm2_2', 'bay1', 'bay2', 'usb'] } }, free).build; expect(evaluateBoot(fixed).outcome).toBe('os');
    expect(evaluateBoot(applyAction(bad, { type: 'bios', patch: { bootFallback: true } }, free).build).outcome).toBe('os');
  });
  it('starts an installer stick once, or whenever it comes first', () => {
    const b = go(readyBuild(), { type: 'usb', value: 'installer' });
    expect(evaluateBoot(b).outcome).toBe('os'); expect(evaluateBoot(b, { bootOnce: 'usb' })).toMatchObject({ outcome: 'installer', bootedFrom: 'usb' });
    expect(evaluateBoot({ ...b, bios: { ...b.bios, bootOrder: ['usb', ...b.bios.bootOrder.filter((d) => d !== 'usb')] } }).outcome).toBe('installer');
  });
  it('needs a keyboard to open the firmware setup', () => {
    const b = readyBuild(); expect(evaluateBoot(b).biosAccessible).toBe(true);
    expect(evaluateBoot(go(b, { type: 'disconnect', cable: 'keyboard' } as Action)).biosAccessible).toBe(false);
  });
});

describe('inspection and saved builds', () => {
  it('separates what stops the start from what can wait', () => {
    expect(inspectBuild(readyBuild()).critical).toEqual([]);
    const r = inspectBuild(inject(readyBuild(), ['atx24', 'fan-hub'])); expect(r.critical.map((f) => f.id)).toContain('atx24'); expect(r.critical.map((f) => f.id)).not.toContain('fan-hub');
    expect(inspectBuild(emptyBuild()).critical.length).toBeGreaterThan(0);
  });
  it('reads builds saved by version 1 and drops what it does not know', () => {
    const now = readyBuild(); const old = JSON.parse(JSON.stringify(now)) as Record<string, unknown>;
    for (const k of ['anchors', 'channels', 'pasteDab', 'turns', 'unevenPressure', 'fanSpeed', 'fanHub', 'usb']) delete old[k];
    old.cableTies = true; (old.bios as Record<string, unknown>).bootOrder = ['m2_1', 'm2_2', 'bay1', 'bay2']; delete (old.bios as Record<string, unknown>).bootFallback; (old.slots as Record<string, unknown>).fanTop = { id: 'not-a-part', secured: true };
    const b = readBuild(old)!; expect(b.anchors).toEqual([0, 1, 2, 3]); expect(b.slots.cpu?.id).toBe(now.slots.cpu?.id); expect(b.slots.fanTop).toBeUndefined(); expect(evaluateBoot(b).outcome).toBe('os');
    expect(readBuild(null)).toBeNull(); expect(readBuild({ slots: { cpu: { id: 'nothing' } } })).toBeNull(); expect(readBuild('x')).toBeNull();
  });
  it('keeps a current build exactly', () => { const b = readyBuild(); expect(readBuild(JSON.parse(JSON.stringify(b)))).toEqual(b); });
});
