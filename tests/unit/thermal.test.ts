import { describe, expect, it } from 'vitest';
import { readyBuild } from '@/sim/build';
import { coldState, estimatePerformance, steadyState, stepThermal, THROTTLE_C } from '@/sim/thermal';
import type { BuildConfiguration } from '@/sim/types';

const mod = (fn: (b: BuildConfiguration) => void, opts = {}) => { const b = readyBuild(opts); b.sidePanel = true; fn(b); return b; };
const ok = mod(() => {});

describe('thermal model', () => {
  it('keeps a healthy build below the limit', () => {
    const s = steadyState(ok, 'cpuStress');
    expect(s.cpuC).toBeLessThan(75);
    expect(s.throttled).toBe(false);
  });
  it('gets hotter with each cooling fault', () => {
    const base = steadyState(ok, 'cpuStress').cpuC;
    for (const fn of [
      (b: BuildConfiguration) => { b.paste = 'none'; },
      (b: BuildConfiguration) => { b.paste = 'little'; },
      (b: BuildConfiguration) => { b.coolerFilm = true; },
      (b: BuildConfiguration) => { b.cables.cpuFan = 'off'; },
      (b: BuildConfiguration) => { b.hidden = ['dust']; },
      (b: BuildConfiguration) => { b.cables.fanRear = 'off'; b.cables.fanFront1 = 'off'; b.cables.fanFront2 = 'off'; },
    ]) expect(steadyState(mod(fn), 'cpuStress').cpuC).toBeGreaterThan(base + 1);
  });
  it('throttles a hot CPU when paste is missing, without destroying it', () => {
    const s = steadyState(mod((b) => { b.paste = 'none'; }, { cpu: 'kestrel-9-990x' }), 'cpuStress');
    expect([s.throttled, s.shutdown, s.cpuC]).toEqual([true, null, THROTTLE_C]);
  });
  it('shuts down without a cooler', () => expect(steadyState(mod((b) => { delete b.slots.cooler; }), 'cpuStress').shutdown).toBe('thermal'));
  it('trips a small power supply only under load', () => {
    const b = mod(() => {}, { cpu: 'meridian-i9-149k', motherboard: 'summit-z790', gpu: 'vantage-g5', psu: 'volt-350', cooler: 'breeze-aio-360' });
    expect(steadyState(b, 'idle').shutdown).toBeNull();
    expect(steadyState(b, 'render').shutdown).toBe('psu');
  });
  it('approaches the steady state over time', () => {
    let s = coldState(ok);
    for (let i = 0; i < 200; i++) s = stepThermal(ok, 'gaming', s, 1);
    expect(s.cpuC).toBeCloseTo(steadyState(ok, 'gaming').cpuC, 0);
  });
  it('names the part that limits performance', () => {
    expect(estimatePerformance(mod(() => {}, { gpu: 'vantage-g3' }), 'gaming').limit).toBe('gpu');
    expect(estimatePerformance(mod(() => {}, { cpu: 'meridian-i3-121f', motherboard: 'summit-h610m', ram: 'ddr4-16-3600', gpu: 'vantage-g9', psu: 'volt-1200' }), 'gaming').limit).toBe('cpu');
    expect(estimatePerformance(mod((b) => { b.paste = 'none'; }, { cpu: 'kestrel-9-990x' }), 'render').limit).toBe('thermal');
    expect(estimatePerformance(mod((b) => { delete b.slots.dimm4; }), 'render').limit).toBe('memory');
  });
});
