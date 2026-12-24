import { emptyProgress } from './scoring';
import type { UserProgress } from './types';

/** Version of the stored progress. 1: first release. 2: career scores, finished paths and first-answer quiz results. */
export const PROGRESS_VERSION = 2;

type Raw = Record<string, unknown>;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isScore = (v: unknown): v is number => isNum(v) && v <= 100;
const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 80 && v !== '__proto__';
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);

const COUNTS = ['xp', 'boots', 'repairs', 'safetyViolations', 'mistakes', 'correctActions'] as const;
const LISTS = ['lessons', 'stages', 'achievements', 'marks'] as const;
const REPAIRS = ['missions', 'career'] as const;
const pickBy = <T>(v: unknown, ok: (x: unknown) => x is T): Record<string, T> => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([k, x]) => isId(k) && ok(x))) as Record<string, T> : {});
const isRepair = (v: unknown): v is { best: number; hints: number } => isObj(v) && isScore(v.best) && isNum(v.hints);

/** Reads progress of any version. Good values are kept, values that make no sense are dropped, and new fields start empty. */
export function readProgress(raw: unknown): UserProgress {
  const out = emptyProgress(); if (!isObj(raw)) return out;
  for (const k of COUNTS) if (isNum(raw[k])) out[k] = raw[k];
  for (const k of LISTS) if (Array.isArray(raw[k])) out[k] = [...new Set((raw[k] as unknown[]).filter(isId))];
  for (const k of REPAIRS) out[k] = Object.fromEntries(Object.entries(pickBy(raw[k], isRepair)).map(([id, m]) => [id, { best: m.best, hints: m.hints }]));
  out.challenges = pickBy(raw.challenges, isScore); out.quiz = pickBy(raw.quiz, isScore); out.finished = pickBy(raw.finished, isDate);
  if (isObj(raw.demo) && isScore(raw.demo.score)) out.demo = { score: raw.demo.score };
  return out;
}

/** Reads a progress file. Returns null for anything that is not one. A file with a wrong value is refused as a whole. */
export function parseProgress(text: string): UserProgress | null {
  if (text.length > 1_000_000) return null;
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!isObj(raw) || raw.app !== 'pc-academy' || !isObj(raw.progress)) return null;
  const p = raw.progress; const all = (v: unknown, ok: (x: unknown) => boolean) => isObj(v) && Object.values(v).every(ok);
  if (!COUNTS.every((k) => isNum(p[k]))) return null;
  // Lists and tables that came later may be missing in older files, but not malformed.
  for (const k of LISTS) if (!(k === 'marks' && p[k] === undefined) && !(Array.isArray(p[k]) && (p[k] as unknown[]).every(isId))) return null;
  if (!all(p.missions, isRepair) || !all(p.challenges, isScore)) return null;
  if (p.career !== undefined && !all(p.career, isRepair)) return null;
  if (p.quiz !== undefined && !all(p.quiz, isScore)) return null;
  if (p.finished !== undefined && !all(p.finished, isDate)) return null;
  if (p.demo !== null && !(isObj(p.demo) && isScore(p.demo.score))) return null;
  return readProgress(p);
}
