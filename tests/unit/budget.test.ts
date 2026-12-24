import { describe, expect, it } from 'vitest';
import { allHardware } from '@/data/hardware';
import { PRICES } from '@/data/prices';
import { evaluateBoot } from '@/sim/boot';
import { PURPOSES, reviewBudget, spending, suggest, totalOf, tradeoffs, upgrades } from '@/sim/budget';
import { checkCompatibility, worstStatus } from '@/sim/compat';
import { buildFromParts, isComplete } from '@/sim/parts';

describe('budget builder', () => {
  it('has a price for every part that can be bought here', () => {
    const missing = allHardware.filter((p) => p.category !== 'peripheral' && !PRICES[p.id]).map((p) => p.id);
    expect(missing).toEqual([]);
  });
  it.each(PURPOSES.flatMap((p) => [p.min, p.start, p.max].map((b) => [p.id, b] as const)))('%s at RM %i gets a complete computer that boots', (id, budget) => {
    const list = suggest(id, budget)!;
    expect(list).not.toBeNull(); expect(isComplete(list)).toBe(true); expect(totalOf(list)).toBeLessThanOrEqual(budget);
    expect(['ok', 'info', 'unverified', 'warning']).toContain(worstStatus(checkCompatibility(list)));
    expect(reviewBudget(list, id, budget).passed).toBe(true);
    expect(evaluateBoot(buildFromParts(list)).outcome).toBe('os');
  });
  it('spends more on graphics for games than for programming', () => {
    const share = (id: 'gaming' | 'code') => { const p = suggest(id, 5000)!; return (spending(p).find((r) => r.id === 'gpu')?.cost ?? 0) / totalOf(p); };
    expect(share('gaming')).toBeGreaterThan(0.25); expect(share('code')).toBeLessThan(share('gaming'));
  });
  it('returns nothing when the money cannot buy a whole computer', () => expect(suggest('gaming', 700)).toBeNull());
  it('offers upgrades that still fit and says what they cost', () => {
    const u = PURPOSES[2]; const p = suggest(u.id, u.start)!; const next = upgrades(p, u);
    expect(next.length).toBeGreaterThan(1);
    for (const n of next) { expect(totalOf(n.parts) - totalOf(p)).toBe(n.extra); expect(worstStatus(checkCompatibility(n.parts))).not.toBe('incompatible'); }
  });
  it('names what a cheap computer gives up', () => expect(tradeoffs(suggest('office', 1700)!, PURPOSES[0]).length).toBeGreaterThan(0));
});
