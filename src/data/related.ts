import type { Category, FaultId, L } from '@/sim/types';
import { career } from './career';
import { faults } from './faults';
import { missions } from './missions';

export interface RelatedCase { href: string; title: L; quote: L }

/** Repair cases in which this kind of part plays a role. Cases with the part as their only cause come first. */
export function relatedCases(c: Category, limit = 4): RelatedCase[] {
  const hit = (ids: FaultId[]) => ids.some((f) => faults[f].affects.includes(c)); const main = (ids: FaultId[]) => ids.some((f) => faults[f].affects[0] === c);
  const all = [...missions.map((m) => ({ m, href: `/troubleshoot/${m.id}` })), ...career.map((m) => ({ m, href: `/career/${m.id}` }))].filter(({ m }) => m.variants.some(hit));
  return all.map((q) => ({ ...q, rank: q.m.variants.every(main) ? 0 : q.m.variants.some(main) ? 1 : 2 })).sort((a, b) => a.rank - b.rank).slice(0, limit).map(({ m, href }) => ({ href, title: m.title, quote: m.complaint }));
}

/** Experiment in the boot simulator that shows a computer without this part. */
export const WITHOUT: Partial<Record<Category, FaultId>> = { cpu: 'no-cpu', ram: 'no-ram', gpu: 'no-graphics', storage: 'no-storage', psu: 'no-psu', cooler: 'no-cooler' };
