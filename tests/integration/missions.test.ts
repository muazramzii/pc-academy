import { describe, expect, it } from 'vitest';
import { missions, startMission } from '@/data/missions';
import { faults } from '@/data/faults';
import { diagnose, evaluateBoot } from '@/sim/boot';
import { steadyState } from '@/sim/thermal';
import { repairSteps, run } from '../helpers/repair';

const plays = missions.flatMap((m) => m.variants.map((v, seed) => ({ name: `${m.n} ${m.id} (${v.join(', ') || m.builtIn?.join(', ')})`, m, seed })));

describe('troubleshooting missions', () => {
  it('offers at least 25 missions with several plausible causes each', () => {
    expect(missions.length).toBeGreaterThanOrEqual(25);
    expect(new Set(missions.map((m) => m.id)).size).toBe(missions.length);
    for (const p of plays) {
      const g = startMission(p.m, p.seed);
      expect(g.choices.length, p.name).toBeGreaterThanOrEqual(4);
      expect(new Set(g.choices).size, p.name).toBe(g.choices.length);
      for (const t of g.targets) expect(g.choices, p.name).toContain(t);
      for (const c of g.choices) expect(faults[c], c).toBeTruthy();
    }
  });

  it.each(plays)('$name shows the fault, can be repaired and then passes', ({ m, seed }) => {
    const { build, targets } = startMission(m, seed);
    const before = diagnose(build).map((f) => f.id);
    for (const t of targets) expect(before).toContain(t);
    // The hidden fault has to show somewhere: at start-up, under load, or as reduced performance.
    const first = evaluateBoot(build, { attempt: 1 });
    const hot = m.verifyLoad ? steadyState(build, m.verifyLoad) : null;
    const slow = targets.includes('ram-slots') && first.detected.channels === 1;
    expect(first.outcome !== 'os' || !!hot?.throttled || !!hot?.shutdown || slow).toBe(true);
    // Wrong answers must be genuinely wrong.
    for (const d of startMission(m, seed).choices) if (!targets.includes(d)) expect(before).not.toContain(d);

    let b = build;
    if (b.psuSwitch && !targets.includes('psu-switch')) b = run(b, [{ type: 'psuSwitch', on: false }]);
    for (const t of targets) b = run(b, repairSteps(t, b));
    b = run(b, [{ type: 'psuSwitch', on: true }]);
    const after = diagnose(b).map((f) => f.id);
    for (const t of targets) expect(after).not.toContain(t);
    for (let attempt = 1; attempt <= (m.verifyBoots ?? 1); attempt++) expect(evaluateBoot(b, { attempt }).outcome).toBe('os');
    if (m.verifyLoad) { const s = steadyState(b, m.verifyLoad); expect({ throttled: s.throttled, shutdown: s.shutdown }).toEqual({ throttled: false, shutdown: null }); }
  });
});
