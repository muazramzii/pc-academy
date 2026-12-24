import { applyAction, assemblyGraph, type Action } from './assembly';
import { emptyBuild, isLive } from './build';
import type { BuildConfiguration, CableId, FaultId, L, Outcome, SlotId } from './types';

export interface TaskOption { t: L; ok: boolean; why: L }
/** What the power button has done so far in this session. */
export interface RunState { outcome: Outcome | null; goodBoots: number; settled: boolean; running?: boolean; looking?: { slot?: SlotId; cable?: CableId } | null }

export interface Task {
  id: string;
  label: L;
  help?: L;
  /** A question to answer. The task is done when every right option is chosen. */
  ask?: TaskOption[];
  /** A state of the build that completes the task, however the user gets there. */
  done?: (b: BuildConfiguration, run: RunState) => boolean;
  /** Actions that complete the task. Used by the demonstration, the shortcut and the tests. */
  solve?: Action[];
  /** Part to take from the bench. */
  part?: string;
  /** Where to look. */
  at?: { slot?: SlotId; cable?: CableId };
  /** Label for one button that performs `solve`, for steps with several small actions. */
  button?: L;
  power?: boolean;
  /** Hands-on control shown for the task. */
  tool?: 'paste' | 'screws' | 'cables' | 'inspect';
  /** Stays done once it has been done, because the state it reads does not last. */
  sticky?: boolean;
}

export interface Stage {
  id: string;
  title: L;
  objective: L;
  tools: L[];
  safety: L;
  explain: { h: L; b: L }[];
  tasks: Task[];
  mistakes: { what: L; result: L; fault?: FaultId }[];
  lesson: string;
}

export const noRun: RunState = { outcome: null, goodBoots: 0, settled: false };

export const taskDone = (t: Task, b: BuildConfiguration, run: RunState, answered: string[]) =>
  answered.includes(t.id) || (!t.ask && !!t.done?.(b, run));

/** False for a step the build no longer needs: a part that is already there, or routing a cable that is not in use. */
export const isNeeded = (b: BuildConfiguration, a: Action) =>
  a.type === 'install' ? b.slots[a.slot]?.id !== a.id : a.type === 'route' ? !a.on || b.cables[a.cable] === 'on' : true;

/** Applies a list of actions, switching the power supply off first when an action needs it. */
export function applyAll(b: BuildConfiguration, actions: Action[]): BuildConfiguration {
  return actions.reduce((n, a) => {
    if (!isNeeded(n, a)) return n;
    let r = applyAction(n, a, { powered: false, strict: true });
    if (r.code === 'live' && isLive(n)) r = applyAction(applyAction(n, { type: 'psuSwitch', on: false }, { powered: false, strict: true }).build, a, { powered: false, strict: true });
    return r.ok ? r.build : n;
  }, b);
}

export const guidedStart = (): BuildConfiguration => ({ ...emptyBuild(), m2Heatsink: true, sidePanel: true });

/** Every stage that has to come before this one, in a workable order. */
export function prerequisites(id: string): string[] {
  const out: string[] = [];
  const walk = (x: string) => assemblyGraph.find((s) => s.id === x)!.requires.forEach((r) => { walk(r); if (!out.includes(r)) out.push(r); });
  walk(id);
  return out;
}

export const solveStage = (stage: Stage, b: BuildConfiguration): BuildConfiguration =>
  stage.tasks.reduce((n, t) => (t.solve && !t.done?.(n, noRun) ? applyAll(n, t.solve) : n), b);

/** A build with everything finished that the stage depends on. */
export const buildBefore = (id: string, stages: Stage[]): BuildConfiguration =>
  prerequisites(id).reduce((n, x) => solveStage(stages.find((s) => s.id === x)!, n), guidedStart());
