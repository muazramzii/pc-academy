import { emptyProgress } from './scoring';
import type { UserProgress } from './types';

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isIds = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string' && s.length < 80);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Reads a progress file. Returns null for anything that is not one, and drops unknown fields. */
export function parseProgress(text: string): UserProgress | null {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!isObj(raw) || raw.app !== 'pc-academy' || !isObj(raw.progress)) return null;
  const p = raw.progress; const out = emptyProgress();
  for (const k of ['xp', 'boots', 'repairs', 'safetyViolations', 'mistakes', 'correctActions'] as const) { if (!isNum(p[k])) return null; out[k] = p[k]; }
  for (const k of ['lessons', 'stages', 'achievements'] as const) { const v = p[k]; if (!isIds(v)) return null; out[k] = [...new Set(v)]; }
  if (p.marks !== undefined) { if (!isIds(p.marks)) return null; out.marks = [...new Set(p.marks)]; }
  if (!isObj(p.challenges) || !Object.values(p.challenges).every((n) => isNum(n) && n <= 100)) return null;
  out.challenges = { ...(p.challenges as Record<string, number>) };
  for (const k of ['missions', 'career'] as const) {
    if (k === 'career' && p.career === undefined) continue; // Version 1 files have no repair shop.
    const v = p[k]; if (!isObj(v)) return null;
    for (const [id, m] of Object.entries(v)) { if (!isObj(m) || !isNum(m.best) || m.best > 100 || !isNum(m.hints)) return null; out[k][id] = { best: m.best, hints: m.hints }; }
  }
  if (p.demo !== null) { if (!isObj(p.demo) || !isNum(p.demo.score) || p.demo.score > 100) return null; out.demo = { score: p.demo.score }; }
  return out;
}
