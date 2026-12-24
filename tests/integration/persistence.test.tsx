// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { snapshotProgress, useProgress } from '@/store/progress';
import { readSettings, useLang, useSettings } from '@/store/settings';
import { useStorageNotice } from '@/store/storage';
import { paths } from '@/data/lessons/paths';
import { MASTERY, masteryOf } from '@/data/mastery';
import { parseProgress } from '@/sim/progress';
import { emptyProgress } from '@/sim/scoring';
import { faults } from '@/data/faults';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeEach(() => { localStorage.clear(); useProgress.getState().resetAll(); useSettings.getState().set({ lang: 'en' }); });
const file = (progress: unknown) => JSON.stringify({ app: 'pc-academy', version: 1, progress });

describe('guest progress', () => {
  it('survives a reload', async () => {
    useProgress.getState().completeLesson('what-is-a-computer');
    useProgress.getState().completeMission('eps-power', 80, 1);
    useProgress.getState().completeMission('eps-power', 60, 0);
    const before = snapshotProgress();
    expect(before.missions['eps-power']).toEqual({ best: 80, hints: 0 });
    vi.resetModules();
    const again = await import('@/store/progress');
    expect(again.snapshotProgress().xp).toBe(0);
    await again.useProgress.persist.rehydrate();
    expect(again.snapshotProgress()).toEqual(before);
  });

  it('gives XP once per lesson and only for better scores', () => {
    const p = useProgress.getState();
    p.completeLesson('a'); p.completeLesson('a'); expect(useProgress.getState().xp).toBe(40);
    p.completeChallenge('list-1', 70); p.completeChallenge('list-1', 85); p.completeChallenge('list-1', 40);
    expect(useProgress.getState()).toMatchObject({ xp: 40 + 85, challenges: { 'list-1': 85 } });
  });

  it('exports and imports a file, and refuses anything else', () => {
    useProgress.getState().completeChallenge('knowledge', 90);
    const p = snapshotProgress();
    expect(parseProgress(file(p))).toEqual(p);
    for (const bad of ['', '[]', '{}', '{"app":"other","progress":{}}', file({ ...p, xp: -5 }), file({ ...p, xp: '9' }), file({ ...p, lessons: [1] }), file({ ...p, challenges: { a: 500 } }), file({ ...p, demo: 3 })]) expect(parseProgress(bad), bad).toBeNull();
    expect(parseProgress(file({ ...emptyProgress(), extra: 'x' }))).toEqual(emptyProgress());
  });
});

describe('stored data from other versions', () => {
  const KEY = 'pc-academy-progress';
  const v1 = { xp: 320, lessons: ['processor', 'psu'], missions: { 'eps-power': { best: 80, hints: 1 } }, challenges: { knowledge: 90 }, stages: ['prep', 'cpu'], achievements: ['first-boot'], demo: { score: 88 }, boots: 3, repairs: 1, safetyViolations: 0, mistakes: 2, correctActions: 40 };
  beforeEach(() => useStorageNotice.setState({ damaged: null, blocked: false }));

  it('keeps everything a version 1 learner had and adds the new fields', async () => {
    localStorage.setItem(KEY, JSON.stringify({ state: v1, version: 1 })); await useProgress.persist.rehydrate();
    expect(snapshotProgress()).toEqual({ ...emptyProgress(), ...v1 });
    useProgress.getState().completeLesson('airflow');
    expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({ version: 2, state: { xp: 360, lessons: ['processor', 'psu', 'airflow'] } });
  });

  it('drops impossible values and keeps the good ones', async () => {
    localStorage.setItem(KEY, JSON.stringify({ state: { ...v1, xp: 'lots', lessons: ['psu', 7, null, 'psu'], missions: { a: { best: 900, hints: 0 }, b: { best: 50, hints: 2, extra: '<b>' } }, finished: { beginner: 'soon' } }, version: 1 })); await useProgress.persist.rehydrate();
    expect(snapshotProgress()).toMatchObject({ xp: 0, lessons: ['psu'], missions: { b: { best: 50, hints: 2 } }, finished: {}, challenges: { knowledge: 90 } });
  });

  it('restores the last good copy when the stored text is damaged', async () => {
    localStorage.setItem(KEY, JSON.stringify({ state: v1, version: 1 })); await useProgress.persist.rehydrate();
    localStorage.setItem(KEY, '{"state":{"xp":3'); await useProgress.persist.rehydrate();
    expect(snapshotProgress().xp).toBe(320); expect(useStorageNotice.getState().damaged).toBe('restored'); expect(localStorage.getItem(`${KEY}-damaged`)).toBe('{"state":{"xp":3');
  });

  it('starts empty and says so when there is no good copy', async () => {
    localStorage.setItem(KEY, 'null'); await useProgress.persist.rehydrate();
    expect(snapshotProgress()).toEqual(emptyProgress()); expect(useStorageNotice.getState().damaged).toBe('reset');
  });

  it('reads files saved by version 1 and refuses a file with a broken new field', () => {
    expect(parseProgress(file(v1))).toEqual({ ...emptyProgress(), ...v1 });
    for (const bad of [{ career: { a: { best: 101, hints: 0 } } }, { finished: { beginner: 'x' } }, { quiz: { a: -1 } }, { marks: 'bios' }]) expect(parseProgress(file({ ...v1, ...bad }))).toBeNull();
    expect(parseProgress(`{"app":"pc-academy","progress":${' '.repeat(1_000_001)}{}}`)).toBeNull();
  });

  it('replaces settings that no longer make sense', () => {
    const s = readSettings({ lang: 'fr', theme: 'light', quality: 'extreme', volume: 9, textScale: 40, muted: 'yes', captions: false });
    expect(s).toMatchObject({ lang: 'en', theme: 'light', quality: 'auto', volume: 0.6, textScale: 1, muted: false, captions: false, effects: 1, ambient: 0.7 });
  });
});

describe('progression', () => {
  it('dates a path once its last lesson is finished', () => {
    const path = paths[0]; const p = useProgress.getState();
    path.topics.slice(1).forEach((t) => p.completeLesson(t.lesson, 100)); expect(useProgress.getState().finished).toEqual({});
    p.completeLesson(path.topics[0].lesson, 50); expect(useProgress.getState().finished[path.id]).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(useProgress.getState().quiz[path.topics[0].lesson]).toBe(50);
  });

  it('masters a component only after study, fitting and a repair', () => {
    for (const r of MASTERY) {
      useProgress.getState().resetAll(); const p = useProgress.getState(); const now = () => masteryOf(r, useProgress.getState());
      expect(now()).toMatchObject({ learned: false, fitted: false, repaired: false, mastered: false });
      p.completeLesson(r.lesson); p.completeStage(r.stage as never); expect(now().mastered, r.id).toBe(false);
      const [, page, id] = now().job.split('/'); if (page === 'career') p.completeJob(id, 80, 0); else p.completeMission(id, 80, 0);
      expect(now().mastered, r.id).toBe(true);
    }
  });
});

describe('language', () => {
  it('switches the interface and the diagnostics while the page is open', async () => {
    const Probe = () => { const { x, l } = useLang(); return <p>{x('Power on', 'Hidupkan')}|{l(faults.eps.title)}</p>; };
    const el = document.createElement('div'); const root = createRoot(el);
    await act(async () => root.render(<Probe />));
    expect(el.textContent).toBe(`Power on|${faults.eps.title.en}`);
    await act(async () => useSettings.getState().set({ lang: 'ms' }));
    expect(el.textContent).toBe(`Hidupkan|${faults.eps.title.ms}`);
    expect(JSON.parse(localStorage.getItem('pc-academy-settings')!).state.lang).toBe('ms');
    await act(async () => root.unmount());
  });
});
