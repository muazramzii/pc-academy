import { describe, expect, it } from 'vitest';
import { getStage, stages } from '@/data/stages';
import { applyAction, assemblyGraph, type Action } from '@/sim/assembly';
import { diagnose, evaluateBoot } from '@/sim/boot';
import { guidedStart, isNeeded, noRun, taskDone, type RunState } from '@/sim/guide';
import type { BuildConfiguration } from '@/sim/types';

const on: RunState = { outcome: 'os', goodBoots: 1, settled: true, running: true };

/** Orders in which every stage comes after the stages it needs. */
function order(pick: (open: string[]) => string): string[] {
  const done: string[] = [];
  while (done.length < stages.length) {
    const open = assemblyGraph.filter((s) => !done.includes(s.id) && s.requires.every((r) => done.includes(r))).map((s) => s.id);
    expect(open.length, `stuck after ${done.join()}`).toBeGreaterThan(0);
    done.push(pick(open));
  }
  return done;
}

/** Like a person at the bench: when the power supply is live, switch it off and try again. Any other refusal fails the test. */
function act(b: BuildConfiguration, a: Action, where: string) {
  const ctx = { powered: false, strict: true };
  let r = applyAction(b, a, ctx);
  if (r.code === 'live') r = applyAction(applyAction(b, { type: 'psuSwitch', on: false }, ctx).build, a, ctx);
  expect(r.ok, `${where} ${JSON.stringify(a)}: ${r.message?.en}`).toBe(true);
  return r.build;
}

function play(ids: string[]) {
  let b = guidedStart();
  for (const id of ids) {
    for (const t of getStage(id)!.tasks) {
      if (!t.done?.(b, noRun)) for (const a of t.solve ?? []) if (isNeeded(b, a)) b = act(b, a, `${id}/${t.id}`);
      expect(taskDone(t, b, { ...on, looking: t.at }, t.ask ? [t.id] : []), `${id}/${t.id} is complete after its own steps`).toBe(true);
    }
  }
  return b;
}

describe('guided build', () => {
  const routes: [string, string[]][] = [['listed order', order((o) => o[0])], ['last open stage first', order((o) => o[o.length - 1])], ['middle first', order((o) => o[o.length >> 1])]];
  it.each(routes)('all 17 stages can be finished without a refused step: %s', (_, ids) => {
    expect(ids).toHaveLength(17);
    const b = play(ids);
    expect(evaluateBoot(b).outcome).toBe('os');
    expect(diagnose(b).map((f) => f.id)).toEqual([]);
  });
});
