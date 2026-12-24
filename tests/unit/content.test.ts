import { describe, expect, it } from 'vitest';
import { drawQuiz, listComplete, listSolved, lists, mystery, QUIZ_LENGTH } from '@/data/challenges';
import { EXPERIMENTS } from '@/data/bootStates';
import { kinds, kindOf } from '@/data/explorer';
import { faults } from '@/data/faults';
import { glossary } from '@/data/glossary';
import { getPart } from '@/data/hardware';
import { courses, getLesson, lessons, OBJECTIVES, paths } from '@/data/lessons';
import { getMission, missions, startMission } from '@/data/missions';
import { stages } from '@/data/stages';
import { diagnose } from '@/sim/boot';
import { checkCompatibility, worstStatus } from '@/sim/compat';

describe('lessons', () => {
  it('has ten courses and unique lesson ids', () => {
    expect(courses).toHaveLength(10);
    expect(new Set(lessons.map((q) => q.id)).size).toBe(lessons.length);
  });
  it.each(lessons.map((q) => [q.id, q] as const))('%s is complete in both languages', (_, q) => {
    const texts = [q.title, q.intro, q.exercise, ...q.points.flatMap((p) => [p.h, p.b]), ...q.quiz.flatMap((z) => [z.q, ...z.options.flatMap((o) => [o.text, o.why])])];
    for (const t of texts) { expect(t.en.trim()).not.toBe(''); expect(t.ms.trim()).not.toBe(''); }
    expect(q.points.length).toBeGreaterThanOrEqual(3);
    expect(q.quiz.length).toBeGreaterThanOrEqual(2);
    for (const z of q.quiz) { expect(z.options.length).toBeGreaterThanOrEqual(3); expect(z.options[z.answer]).toBeDefined(); }
    expect(getPart(q.model.part)).toBeDefined();
  });
  it.each(lessons.map((q) => [q.id, q.href] as const))('%s links to an exercise that exists', (_, href) => {
    const url = new URL(href, 'http://x'); const [, page, id] = url.pathname.split('/');
    expect(['demo', 'build', 'workshop', 'compatibility', 'troubleshoot', 'bios', 'performance', 'explorer', 'glossary', 'challenges', 'os-install', 'budget']).toContain(page);
    if (page === 'troubleshoot') expect(getMission(id)).toBeDefined();
    const part = url.searchParams.get('part'); if (part) expect(kinds.some((k) => k.id === part) || kindOf(part)).toBeTruthy();
    const fault = url.searchParams.get('fault'); if (fault) expect(EXPERIMENTS.flatMap((g) => g.ids)).toContain(fault);
    const example = url.searchParams.get('example'); if (example) expect(Number(example)).toBeLessThan(6);
  });
  it('every lesson has an objective and every path leads to real lessons', () => {
    expect(lessons.filter((q) => !OBJECTIVES[q.id]).map((q) => q.id)).toEqual([]);
    expect(Object.keys(OBJECTIVES)).toHaveLength(lessons.length);
    for (const p of paths) for (const t of p.topics) expect(getLesson(t.lesson), t.lesson).toBeDefined();
  });
  it('every lesson named by faults, parts, stages and terms exists', () => {
    const named = [...Object.values(faults).map((f) => f.lesson), ...kinds.map((k) => k.lesson), ...glossary.map((t) => t.lesson), ...stages.map((s) => (s as { lesson?: string }).lesson)].filter((q): q is string => !!q);
    expect(named.filter((q) => !getLesson(q))).toEqual([]);
  });
});

describe('glossary', () => {
  it('has unique ids and both languages', () => {
    expect(new Set(glossary.map((t) => t.id)).size).toBe(glossary.length);
    for (const t of glossary) for (const s of [t.term.en, t.term.ms, t.def.en, t.def.ms]) expect(s.trim()).not.toBe('');
  });
});

describe('challenges', () => {
  it.each(lists.map((c) => [c.id, c] as const))('%s starts broken and can be solved with the locked parts', (_, c) => {
    expect(worstStatus(checkCompatibility(c.start))).toBe('incompatible');
    const solved = { ...c.start, ...c.solution };
    for (const k of c.locked) expect(solved[k as 'cpu']).toEqual(c.start[k as 'cpu']);
    expect(checkCompatibility(solved).filter((r) => r.status === 'incompatible').map((r) => `${r.rule}: ${r.detail.en}`)).toEqual([]);
    expect(listComplete(solved)).toBe(true);
    expect(listSolved(solved)).toBe(true);
  });
  it('mystery hides a real fault in every variant', () => {
    mystery.variants.forEach((_, i) => { const g = startMission(mystery, i); const now = diagnose(g.build).map((f) => f.id); for (const t of g.targets) { expect(now).toContain(t); expect(g.choices).toContain(t); } });
  });
  it('draws ten different lessons and repeats with the same seed', () => {
    const a = drawQuiz(7); expect(a).toHaveLength(QUIZ_LENGTH); expect(new Set(a.map((q) => q.lesson)).size).toBe(QUIZ_LENGTH);
    expect(drawQuiz(7)).toEqual(a); expect(drawQuiz(8)).not.toEqual(a);
  });
});

it('offers 25 missions', () => expect(missions).toHaveLength(25));

describe('explorer links', () => {
  it('connects every main part to repair cases and to a start without it', async () => {
    const { relatedCases, WITHOUT } = await import('@/data/related'); const { EXPERIMENTS } = await import('@/data/bootStates');
    for (const c of ['cpu', 'motherboard', 'ram', 'gpu', 'storage', 'psu', 'cooler', 'case', 'fan'] as const) expect(relatedCases(c).length, c).toBeGreaterThan(0);
    for (const f of Object.values(WITHOUT)) expect(EXPERIMENTS.some((g) => g.ids.includes(f)), f).toBe(true);
  });
});
