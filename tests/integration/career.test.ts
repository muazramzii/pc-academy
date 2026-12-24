import { describe, expect, it } from 'vitest';
import { career, jobBuild } from '@/data/career';
import { faults } from '@/data/faults';
import { missions, startMission } from '@/data/missions';
import { applyAction } from '@/sim/assembly';
import { diagnose, evaluateBoot } from '@/sim/boot';
import { jobScore, needlessSwaps, rankOf } from '@/sim/career';
import { TOOLS } from '@/sim/diagnostics';
import { steadyState } from '@/sim/thermal';
import type { BuildConfiguration } from '@/sim/types';
import { repairSteps, run } from '../helpers/repair';

const plays = career.flatMap((j) => j.variants.map((v, seed) => ({ name: `${j.n} ${j.id} (${[...v, ...(j.builtIn ?? [])].join(', ')})`, j, seed })));

describe('repair shop', () => {
  it('has jobs for every level and does not repeat a troubleshooting mission', () => {
    expect(['beginner', 'intermediate', 'advanced'].map((l) => career.filter((j) => j.level === l).length)).toEqual([5, 6, 6]);
    expect(new Set([...career, ...missions].map((m) => m.id)).size).toBe(career.length + missions.length);
    expect(new Set([...career, ...missions].map((m) => m.complaint.en)).size).toBe(career.length + missions.length);
  });

  it.each(plays)('$name shows the fault, can be repaired closed and then passes', ({ j, seed }) => {
    const { targets, choices } = startMission(j, seed); const build = jobBuild(j, seed);
    const before = diagnose(build).map((f) => f.id);
    expect(build.sidePanel).toBe(true);
    for (const t of targets) expect(before).toContain(t);
    for (const c of choices) { expect(faults[c], c).toBeTruthy(); if (!targets.includes(c)) expect(before).not.toContain(c); }
    expect(choices.length).toBeGreaterThanOrEqual(4);
    const first = evaluateBoot(build, { attempt: 1 }); const hot = j.verifyLoad ? steadyState(build, j.verifyLoad) : null;
    expect(first.outcome !== 'os' || !!hot?.throttled || !!hot?.shutdown || (targets.includes('ram-slots') && first.detected.channels === 1)).toBe(true);

    let b = build;
    if (b.psuSwitch && !targets.includes('psu-switch')) b = run(b, [{ type: 'psuSwitch', on: false }]);
    // The switch at the back needs no open case. A new power supply goes in first, because its cables come with it.
    if (!targets.includes('psu-switch')) b = run(b, [{ type: 'sidePanel', on: false }]);
    for (const t of [...targets].sort((p, q) => Number(q === 'psu-weak') - Number(p === 'psu-weak'))) b = run(b, repairSteps(t, b));
    if (!targets.includes('psu-switch')) b = run(b, [{ type: 'sidePanel', on: true }, { type: 'psuSwitch', on: true }]);
    const after = diagnose(b).map((f) => f.id);
    for (const t of targets) expect(after).not.toContain(t);
    for (let attempt = 1; attempt <= (j.verifyBoots ?? 1); attempt++) expect(evaluateBoot(b, { attempt }).outcome).toBe('os');
    if (j.verifyLoad) { const s = steadyState(b, j.verifyLoad); expect({ throttled: s.throttled, shutdown: s.shutdown }).toEqual({ throttled: false, shutdown: null }); }
    expect(needlessSwaps(build, b, targets)).toEqual([]);
  });

  it('counts good parts that were replaced, and nothing else', () => {
    const j = career.find((q) => q.id === 'dust-day')!; const b = jobBuild(j, 0); const n: BuildConfiguration = { ...b, slots: { ...b.slots, psu: { ...b.slots.psu!, id: 'volt-1200' } } };
    expect(needlessSwaps(b, n, ['gpu-power'])).toEqual(['psu']); expect(needlessSwaps(b, n, ['psu-weak'])).toEqual([]);
  });

  it('scores each part of the job', () => {
    const best = { wrong: 0, reproduced: true, evidence: 3, tools: 1, mistakes: 0, swaps: 0, failedProofs: 0, unsafe: 0, advice: true, hints: 0 };
    expect(jobScore(best).total).toBe(100); expect(jobScore({ ...best, wrong: 1 }).total).toBe(90); expect(jobScore({ ...best, swaps: 1, hints: 1 }).total).toBe(84);
    expect(jobScore({ wrong: 9, reproduced: false, evidence: 0, tools: 0, mistakes: 9, swaps: 3, failedProofs: 9, unsafe: 9, advice: false, hints: 3 }).total).toBe(20);
  });

  it('moves up a rank after enough jobs', () => {
    const done = (n: number, level: string) => Object.fromEntries(career.filter((j) => j.level === level).slice(0, n).map((j) => [j.id, { best: 80, hints: 0 }]));
    expect(rankOf({}, career).rank).toBe(0); expect(rankOf(done(3, 'beginner'), career).rank).toBe(1);
    expect(rankOf({ ...done(3, 'beginner'), ...done(4, 'intermediate') }, career).rank).toBe(2);
    expect(rankOf({ ...done(5, 'beginner'), ...done(6, 'intermediate'), ...done(6, 'advanced') }, career).rank).toBe(3);
  });
});

describe('diagnostic tools', () => {
  const read = (b: BuildConfiguration, id: string, running = true) => { const report = evaluateBoot(b); return TOOLS.find((q) => q.id === id)!.read({ b, report, settled: true, running, thermal: steadyState(b, 'idle') }); };
  const values = (b: BuildConfiguration, id: string) => { const r = read(b, id); return Array.isArray(r) ? r.map((q) => q.v.en).join('|') : r.en; };
  it('follow the real state of the computer', () => {
    const job = (id: string, seed = 0) => jobBuild(career.find((j) => j.id === id)!, seed);
    expect(values(job('long-holiday'), 'power')).toContain('240 V|0.0 V|0.0 V'); expect(values(job('new-front-panel'), 'power')).toContain('5.0 V|5.0 V'); expect(values(job('new-front-panel'), 'power')).toContain('No change');
    expect(values(job('lan-party'), 'led')).toBe('DRAM light on'); expect(values(job('half-speed'), 'post')).toContain('32 GB, 1 ch');
    expect(values(job('slow-exports'), 'fans')).toMatch(/^0 rpm/); expect(values(job('monday-morning'), 'drives')).toContain('CRC');
    const fixed = applyAction({ ...job('long-holiday') }, { type: 'psuSwitch', on: true }, { powered: false, strict: false }).build; expect(values(fixed, 'power')).toContain('240 V|5.0 V|5.0 V');
  });
  it('never name a fault', () => {
    const names = Object.values(faults).map((f) => f.title.en);
    for (const { j, seed } of plays) for (const tool of TOOLS) { const text = values(jobBuild(j, seed), tool.id); for (const n of names) expect(text).not.toContain(n); }
  });
});
