import { describe, expect, it } from 'vitest';
import { demoScenes, demoStart } from '@/data/demo';
import { applyAction } from '@/sim/assembly';
import { evaluateBoot } from '@/sim/boot';
import type { BuildConfiguration } from '@/sim/types';

const run = (b: BuildConfiguration, upTo: string) => {
  for (const scene of demoScenes) {
    if (scene.id === upTo) break;
    for (const task of scene.tasks) for (const a of task.solve ?? []) {
      const r = applyAction(b, a, { powered: false, strict: true });
      expect(r.ok, `${scene.id}/${task.id}: ${r.message.en}`).toBe(true);
      b = r.build;
    }
  }
  return b;
};

describe('demo script', () => {
  it('fails at the CPU stage because only the EPS cable is missing', () => {
    const b = { ...run(demoStart(), 'failure'), psuSwitch: true };
    const r = evaluateBoot(b);
    expect(r.outcome).toBe('post-fail');
    expect(r.led).toBe('CPU');
    expect(r.faults.map((f) => f.id)).toEqual(['eps']);
  });

  it('reaches the operating system once the cable is connected', () => {
    let b = run(demoStart(), 'failure');
    b = applyAction(b, { type: 'connect', cable: 'eps1', with: 'eps' }, { powered: false, strict: true }).build;
    expect(evaluateBoot({ ...b, psuSwitch: true }).outcome).toBe('os');
  });

  it('every task that has a solution is finished by it', () => {
    let b = demoStart();
    for (const scene of demoScenes.filter((s) => !['failure', 'repair', 'boot'].includes(s.id))) for (const task of scene.tasks) {
      for (const a of task.solve ?? []) b = applyAction(b, a, { powered: false, strict: true }).build;
      expect(task.done?.(b, { outcome: null, goodBoots: 0, settled: false }), task.id).toBe(true);
    }
  });
});
