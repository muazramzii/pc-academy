// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { snapshotProgress, useProgress } from '@/store/progress';
import { useLang, useSettings } from '@/store/settings';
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
