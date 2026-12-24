import { describe, expect, it } from 'vitest';
import { applyAction, candidateSlots, cableScore, type Action } from '@/sim/assembly';
import { emptyBuild, readyBuild } from '@/sim/build';
import type { BuildConfiguration } from '@/sim/types';

const free = { powered: false, strict: false };
const strict = { powered: false, strict: true };
const off = (b: BuildConfiguration) => ({ ...b, psuSwitch: false });
const run = (b: BuildConfiguration, actions: Action[], ctx = free) => actions.reduce((acc, a) => {
  const r = applyAction(acc, a, ctx);
  if (!r.ok) throw new Error(`${JSON.stringify(a)}: ${r.message.en}`);
  return r.build;
}, b);
const withBoard = () => run(emptyBuild(), [{ type: 'install', slot: 'case', id: 'frame-mid' }, { type: 'install', slot: 'motherboard', id: 'aurora-b650' }]);

describe('attachment validation', () => {
  it('enforces the dependency graph', () => {
    expect(applyAction(emptyBuild(), { type: 'install', slot: 'cpu', id: 'kestrel-5-760' }, free).code).toBe('dependency');
    expect(applyAction(withBoard(), { type: 'install', slot: 'pcie1', id: 'vantage-g5' }, free).code).toBe('dependency');
  });
  it('needs the socket open and the CPU aligned', () => {
    const b = withBoard();
    expect(applyAction(b, { type: 'install', slot: 'cpu', id: 'kestrel-5-760', turns: 1 }, free).code).toBe('misaligned');
    expect(applyAction(b, { type: 'install', slot: 'cpu', id: 'kestrel-5-760', turns: 0 }, free).code).toBe('needs-step');
    const open = run(b, [{ type: 'socket', open: true }]);
    const r = applyAction(open, { type: 'install', slot: 'cpu', id: 'kestrel-5-760', turns: 0 }, free);
    expect(r.ok).toBe(true);
    expect(r.build.slots.cpu?.secured).toBe(false);
    expect(run(r.build, [{ type: 'secure', slot: 'cpu' }]).slots.cpu?.secured).toBe(true);
  });
  it('refuses parts that cannot physically fit, in every mode', () => {
    const b = run(withBoard(), [{ type: 'socket', open: true }]);
    expect(applyAction(b, { type: 'install', slot: 'cpu', id: 'meridian-i5-136k' }, free).code).toBe('incompatible');
    expect(applyAction(b, { type: 'install', slot: 'dimm2', id: 'ddr4-8-3200' }, free).code).toBe('incompatible');
    expect(applyAction(b, { type: 'install', slot: 'dimm2', id: 'vantage-g5' }, free).code).toBe('wrong-type');
  });
  it('needs a second press before memory counts as seated', () => {
    const b = run(withBoard(), [{ type: 'install', slot: 'dimm2', id: 'ddr5-16-5600' }]);
    expect(b.slots.dimm2?.seated).toBe(false);
    expect(run(b, [{ type: 'secure', slot: 'dimm2' }]).slots.dimm2?.seated).toBe(true);
  });
  it('stops cooler mistakes in guided mode and only warns in free mode', () => {
    const b = run(withBoard(), [{ type: 'socket', open: true }, { type: 'install', slot: 'cpu', id: 'kestrel-5-760' }, { type: 'secure', slot: 'cpu' }]);
    const a: Action = { type: 'install', slot: 'cooler', id: 'breeze-tower-120' };
    expect(applyAction(b, a, strict).ok).toBe(false);
    const r = applyAction(b, a, free);
    expect(r.ok).toBe(true);
    expect(r.code).toBe('warning');
  });
  it('blocks internal work while the system is live', () => {
    const b = readyBuild();
    const a: Action = { type: 'disconnect', cable: 'eps1' };
    expect(applyAction(b, a, { powered: true, strict: false }).code).toBe('powered');
    expect(applyAction(b, a, free).code).toBe('live');
    expect(applyAction(off(b), a, free).ok).toBe(true);
    expect(applyAction(b, { type: 'disconnect', cable: 'display' }, { powered: true, strict: false }).ok).toBe(true);
  });
  it('never accepts a PCIe cable in the EPS connector', () => {
    const b = off(readyBuild());
    b.cables.eps1 = 'off';
    const r = applyAction(b, { type: 'connect', cable: 'eps1', with: 'pcie' }, free);
    expect(r.ok).toBe(false);
    expect(r.unsafe).toBe(true);
  });
  it('unplugs dependent cables when a part comes out, and respects blockers', () => {
    const b = off(readyBuild());
    expect(applyAction(b, { type: 'remove', slot: 'cpu' }, free).code).toBe('blocked-by');
    expect(run(b, [{ type: 'remove', slot: 'pcie1' }]).cables.gpuPower).toBe('off');
  });
  it('does not change the original build', () => {
    const b = off(readyBuild());
    const copy = structuredClone(b);
    applyAction(b, { type: 'remove', slot: 'pcie1' }, free);
    expect(b).toEqual(copy);
  });
  it('lists valid and invalid slots for highlighting', () => {
    expect(candidateSlots(withBoard(), 'ddr5-16-5600').valid).toEqual(['dimm1', 'dimm2', 'dimm3', 'dimm4']);
    expect(candidateSlots(withBoard(), 'ddr4-8-3200').invalid.length).toBe(4);
  });
  it('scores cable management', () => {
    const b = readyBuild();
    expect(cableScore(b).score).toBeGreaterThan(cableScore({ ...b, routed: [], cableTies: false }).score);
  });
});
