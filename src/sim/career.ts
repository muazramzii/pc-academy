import type { BuildConfiguration, FaultId, L, SlotId, UserProgress } from './types';

const t = (en: string, ms: string): L => ({ en, ms });

/** Jobs finished in each level that open the next one. */
export const RANKS: { name: L; opens: 'beginner' | 'intermediate' | 'advanced' | null; need: number }[] = [
  { name: t('Trainee', 'Pelatih'), opens: 'beginner', need: 0 },
  { name: t('Technician', 'Juruteknik'), opens: 'intermediate', need: 3 },
  { name: t('Senior technician', 'Juruteknik kanan'), opens: 'advanced', need: 4 },
  { name: t('Master technician', 'Juruteknik pakar'), opens: null, need: 6 },
];

export function rankOf(done: UserProgress['career'], jobs: { id: string; level: string }[]) {
  const n = (level: string) => jobs.filter((j) => j.level === level && done[j.id]).length;
  const have = [n('beginner'), n('intermediate'), n('advanced')];
  let rank = 0; while (rank < 3 && have[rank] >= RANKS[rank + 1].need) rank++;
  return { rank, have: rank < 3 ? have[rank] : have[2], need: rank < 3 ? RANKS[rank + 1].need : 6 };
}

/** Parts that a fault gives a good reason to replace or add. */
const REPLACES: Partial<Record<FaultId, SlotId[]>> = {
  'psu-weak': ['psu'], 'psu-dead': ['psu'], 'no-psu': ['psu'], 'm2-protocol': ['m2_1', 'm2_2'], 'no-storage': ['m2_1', 'm2_2', 'bay1', 'bay2'],
  'no-ram': ['dimm1', 'dimm2', 'dimm3', 'dimm4'], 'ram-generation': ['dimm1', 'dimm2', 'dimm3', 'dimm4'], 'ram-defective': ['dimm1', 'dimm2', 'dimm3', 'dimm4'], 'ram-slots': ['dimm1', 'dimm2', 'dimm3', 'dimm4'], 'ram-single': ['dimm1', 'dimm2', 'dimm3', 'dimm4'],
  'no-cpu': ['cpu', 'cooler'], 'cpu-socket': ['cpu', 'cooler'], 'no-cooler': ['cooler'], 'no-graphics': ['pcie1'], 'cpu-firmware': [],
};

/** Positions where the customer pays for a different part that the fault did not call for. */
export function needlessSwaps(before: BuildConfiguration, after: BuildConfiguration, targets: FaultId[]): SlotId[] {
  const fair = new Set(targets.flatMap((f) => REPLACES[f] ?? []));
  return (Object.keys(after.slots) as SlotId[]).filter((s) => after.slots[s] && after.slots[s]!.id !== before.slots[s]?.id && !fair.has(s));
}

export interface JobRun { wrong: number; reproduced: boolean; evidence: number; tools: number; mistakes: number; swaps: number; failedProofs: number; unsafe: number; advice: boolean; hints: number }
export interface ScoreLine { id: 'diagnosis' | 'steps' | 'repair' | 'proof' | 'safety' | 'report' | 'hints'; got: number; of: number }

/** Points for each part of the job. Time, camera use and the 2D view never count. */
export function jobScore(r: JobRun): { total: number; lines: ScoreLine[] } {
  const line = (id: ScoreLine['id'], of: number, got: number): ScoreLine => ({ id, of, got: Math.max(0, got) });
  const lines = [
    line('diagnosis', 30, 30 - r.wrong * 10),
    line('steps', 20, (r.reproduced ? 8 : 0) + Math.min(3, r.evidence) * 2 + (r.tools > 0 ? 6 : 0)),
    line('repair', 20, 20 - r.mistakes * 4 - r.swaps * 10),
    line('proof', 15, 15 - r.failedProofs * 5),
    line('safety', 10, 10 - r.unsafe * 5),
    line('report', 5, r.advice ? 5 : 0),
  ];
  const lost = r.hints * 6; lines.push({ id: 'hints', of: 0, got: lost ? -lost : 0 });
  return { total: Math.max(20, lines.reduce((n, l) => n + l.got, 0)), lines };
}
