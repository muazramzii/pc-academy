import { describe, expect, it } from 'vitest';
import { AIR_PRESETS, airBuild, airDefault, readAirflow, type AirConfig } from '@/sim/airlab';
import { evaluateBoot } from '@/sim/boot';
import { airflowOf, steadyState } from '@/sim/thermal';

const at = (p: Partial<AirConfig>) => airBuild({ ...airDefault, ...p }); const preset = (id: string) => at(AIR_PRESETS.find((p) => p.id === id)!.set);
const cpu = (b: ReturnType<typeof at>) => steadyState(b, 'gaming').cpuC; const gpu = (b: ReturnType<typeof at>) => steadyState(b, 'gaming').gpuC; const air = (b: ReturnType<typeof at>) => steadyState(b, 'gaming').caseC;

describe('airflow lab', () => {
  it('starts to the desktop in every set-up', () => { for (const p of AIR_PRESETS) expect(evaluateBoot(at(p.set)).outcome, p.id).toBe('os'); });
  it('orders the set-ups the way moving air does', () => {
    const good = preset('front-back');
    expect(air(preset('none'))).toBeGreaterThan(air(preset('all-in'))); expect(air(preset('all-in'))).toBeGreaterThan(air(good));
    expect(cpu(preset('rear-in'))).toBeGreaterThan(cpu(good)); expect(gpu(preset('quiet'))).toBeGreaterThan(gpu(good));
  });
  it('an open side helps a hot case and not a good one', () => {
    const none = AIR_PRESETS.find((p) => p.id === 'none')!.set.fans!;
    expect(air(at({ fans: none, panel: false }))).toBeLessThan(air(at({ fans: none }))); expect(air(at({ panel: false }))).toBeGreaterThanOrEqual(air(at({})));
  });
  it('names the path and the pressure', () => {
    expect(readAirflow(preset('front-back')).path).toBe('through'); expect(readAirflow(preset('none')).path).toBe('still'); expect(readAirflow(preset('all-in')).path).toBe('in-only'); expect(readAirflow(at({ panel: false })).path).toBe('open');
    expect(airflowOf(preset('front-back')).pressure).toBeGreaterThan(0); expect(readAirflow(preset('front-back')).pressure.en).toContain('Positive');
  });
  it('dust and loose cables cost some degrees', () => { expect(cpu(at({ dust: true }))).toBeGreaterThan(cpu(at({}))); expect(air(at({ tidy: false }))).toBeGreaterThan(air(at({}))); });
  it('a hot set-up slows the CPU down', () => { const b = at({ fans: AIR_PRESETS.find((p) => p.id === 'none')!.set.fans!, cooler: 'breeze-stock-am', dust: true, gpu: 'vantage-g9' }); expect(steadyState(b, 'render').throttled).toBe(true); });
});
