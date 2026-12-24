import type { Dab, Paste } from './types';

/*
 * A dab of paste flattens into a disc when the cooler presses on it. The CPU lid is a square from -1 to 1,
 * so the overlap of disc and square says how much of the lid is covered and how much squeezes out.
 */
export const discRadius = (amount: number) => 1.9 * Math.sqrt(Math.max(0, Math.min(1, amount)));

export function spreadOf(d: Dab): { radius: number; coverage: number; overflow: number } {
  const radius = discRadius(d.amount); const N = 40; let covered = 0; let total = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = -1 + (2 * (i + 0.5)) / N; const y = -1 + (2 * (j + 0.5)) / N;
    total++; if (Math.hypot(x - d.x, y - d.y) <= radius) covered++;
  }
  const coverage = covered / total;
  return { radius, coverage, overflow: Math.max(0, (Math.PI * radius * radius) / 4 - coverage) };
}

export function pasteFrom(d: Dab): Paste {
  if (d.amount <= 0.01) return 'none';
  const { coverage, overflow } = spreadOf(d); const off = Math.hypot(d.x, d.y);
  if (d.amount > 0.58 || (off < 0.3 && overflow > 0.45)) return 'excess';
  if (coverage < 0.7) return off > 0.28 && d.amount >= 0.2 ? 'uneven' : 'little';
  return off > 0.62 ? 'uneven' : 'good';
}

/** A typical dab for each result, used when a build is changed without the applicator. */
export const DAB: Record<Exclude<Paste, 'none'>, Dab> = {
  little: { x: 0, y: 0, amount: 0.07 }, good: { x: 0, y: 0, amount: 0.36 }, excess: { x: 0, y: 0, amount: 0.9 }, uneven: { x: 0.62, y: -0.5, amount: 0.32 },
};
