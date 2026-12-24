import { part } from './build';
import type { BuildConfiguration, SlotId } from './types';

export type ScrewSlot = 'motherboard' | 'cooler' | 'psu';
export const SCREW_SLOTS: ScrewSlot[] = ['motherboard', 'cooler', 'psu'];
export interface ScrewPlan {
  /** Positions from 0 to 1, left to right and top to bottom. */
  at: [number, number][];
  /** How many times each screw is turned before it is tight. */
  passes: number;
  /** Whether pressure has to build evenly, so the order matters. */
  even: boolean;
}

const BOARD: Record<'ATX' | 'mATX' | 'ITX', [number, number][]> = {
  ATX: [[0.05, 0.05], [0.55, 0.03], [0.95, 0.05], [0.05, 0.49], [0.6, 0.46], [0.95, 0.49], [0.05, 0.95], [0.6, 0.95], [0.95, 0.95]],
  mATX: [[0.05, 0.05], [0.6, 0.03], [0.05, 0.49], [0.65, 0.49], [0.05, 0.95], [0.65, 0.95]],
  ITX: [[0.07, 0.06], [0.95, 0.06], [0.07, 0.95], [0.95, 0.95]],
};

export function screwPlan(b: BuildConfiguration, slot: SlotId): ScrewPlan | null {
  if (slot === 'motherboard') { const mb = part(b, 'motherboard', 'motherboard'); return mb ? { at: BOARD[mb.form], passes: 1, even: false } : null; }
  if (slot === 'cooler') {
    const c = part(b, 'cooler', 'cooler'); if (!c) return null;
    return c.type === 'tower' ? { at: [[0.5, 0.12], [0.5, 0.88]], passes: 2, even: true } : { at: [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]], passes: 1, even: true };
  }
  if (slot === 'psu') return b.slots.psu ? { at: [[0.08, 0.1], [0.9, 0.1], [0.08, 0.9], [0.92, 0.72]], passes: 1, even: false } : null;
  return null;
}

/** Every turn in a good order. */
export function fullTurns(p: ScrewPlan): number[] {
  const round = p.even && p.at.length === 4 ? [0, 3, 1, 2] : p.at.map((_, i) => i);
  return Array.from({ length: p.passes }, () => round).flat();
}

export const turnsOf = (b: BuildConfiguration, slot: SlotId): number[] => {
  const p = screwPlan(b, slot); if (!p) return [];
  return b.turns[slot] ?? (b.slots[slot]?.secured ? fullTurns(p) : []);
};
export const isTight = (p: ScrewPlan, turns: number[], n: number) => turns.filter((x) => x === n).length >= p.passes;
export const allTight = (p: ScrewPlan, turns: number[]) => p.at.every((_, i) => isTight(p, turns, i));

/** Whether turning screw `n` next keeps the pressure even. */
export function keepsEven(p: ScrewPlan, turns: number[], n: number): boolean {
  if (!p.even || !turns.length) return true;
  const last = turns.at(-1)!;
  if (p.at.length === 2) return last !== n;
  return turns.length % 2 === 0 || last + n === 3;
}
export const nextScrew = (p: ScrewPlan, turns: number[]) => p.at.findIndex((_, i) => !isTight(p, turns, i) && keepsEven(p, turns, i));
