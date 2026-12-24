import { describe, expect, it } from 'vitest';
import { applyAction, type Action } from '@/sim/assembly';
import { readyBuild } from '@/sim/build';
import { soundOf } from '@/sim/sounds';

const off = () => { const b = readyBuild(); b.psuSwitch = false; b.sidePanel = false; return b; };
const hear = (a: Action, b = off()) => soundOf(a, applyAction(b, a, { powered: false, strict: false }));

describe('sounds follow what really happened', () => {
  it('a refused action sounds like an error', () => {
    expect(hear({ type: 'install', slot: 'dimm4', id: 'ddr5-16-5600' })).toBe('error');
    expect(soundOf({ type: 'remove', slot: 'cpu' }, applyAction(readyBuild(), { type: 'remove', slot: 'cpu' }, { powered: true, strict: false }))).toBe('error');
  });
  it('memory clicks, the graphics slot locks and cables plug', () => {
    const b = off(); b.slots.dimm4!.secured = b.slots.dimm4!.seated = false; b.slots.pcie1!.secured = b.slots.pcie1!.seated = false; b.cables.atx24 = 'off';
    expect(hear({ type: 'secure', slot: 'dimm4' }, b)).toBe('ram');
    expect(hear({ type: 'secure', slot: 'pcie1' }, b)).toBe('pcie');
    expect(hear({ type: 'connect', cable: 'atx24' }, b)).toBe('plug');
    expect(hear({ type: 'disconnect', cable: 'eps1' }, b)).toBe('unplug');
  });
  it('the last screw sounds tight, the ones before it do not', () => {
    const b = off(); b.slots.psu!.secured = false; delete b.turns.psu; let now = b; const heard: string[] = [];
    for (let i = 0; i < 4; i++) { const r = applyAction(now, { type: 'tighten', slot: 'psu', n: i }, { powered: false, strict: false }); heard.push(soundOf({ type: 'tighten', slot: 'psu', n: i }, r)); now = r.build; }
    expect(heard).toEqual(['screw', 'screw', 'screw', 'tight']);
  });
  it('switches, panels and paste have their own sound', () => {
    expect(hear({ type: 'psuSwitch', on: true })).toBe('switch');
    expect(hear({ type: 'sidePanel', on: true })).toBe('panel');
  });
});
