import { findPart } from '@/data/hardware';
import { readyBuild } from './build';
import type { PartsList } from './compat';
import type { BuildConfiguration, StorageSlot } from './types';

export const isComplete = (p: PartsList) => !!(p.cpu && p.motherboard && p.cooler && p.psu && p.case && p.ram.length && p.storage.length);

/** Assembles a finished computer from a complete parts list. */
export function buildFromParts(p: PartsList): BuildConfiguration {
  const mb = findPart(p.motherboard, 'motherboard')!; let bay = 0; let m2 = 0; const storage: Partial<Record<StorageSlot, string>> = {};
  for (const id of p.storage) {
    const d = findPart(id, 'storage')!;
    const slot = d.form === 'M.2' && m2 < mb.m2.length ? `m2_${++m2}` : d.form === '3.5' ? 'bay2' : bay++ ? 'bay2' : 'bay1';
    storage[slot as StorageSlot] = id;
  }
  const b = readyBuild({ cpu: p.cpu, motherboard: p.motherboard, ram: p.ram[0], cooler: p.cooler, gpu: p.gpu ?? null, psu: p.psu, case: p.case, storage });
  if (p.ram.length === 1) delete b.slots.dimm4;
  if (p.ram.length === 4) for (const s of ['dimm1', 'dimm3'] as const) b.slots[s] = { id: p.ram[0], seated: true, secured: true };
  return b;
}
