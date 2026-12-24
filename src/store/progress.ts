'use client';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { paths } from '@/data/lessons/paths';
import { PROGRESS_VERSION, readProgress } from '@/sim/progress';
import { achievements, earnedAchievements, emptyProgress } from '@/sim/scoring';
import type { L, UserProgress } from '@/sim/types';
import { guarded } from './storage';

interface ProgressStore extends UserProgress {
  /** Achievements to announce, oldest first. */
  toasts: { id: string; title: L }[];
  update: (fn: (p: UserProgress) => Partial<UserProgress>) => void;
  mark: (id: string) => void;
  /** `first` is the share of questions answered right at the first try, 0 to 100. */
  completeLesson: (id: string, first?: number) => void;
  completeStage: (id: string) => void;
  completeMission: (id: string, score: number, hints: number) => void;
  completeJob: (id: string, score: number, hints: number) => void;
  completeChallenge: (id: string, score: number) => void;
  completeDemo: (score: number) => void;
  dismissToast: () => void;
  replace: (p: UserProgress) => void;
  resetAll: () => void;
}

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** Adds the date to every path whose lessons are now complete. */
const finish = (p: Pick<UserProgress, 'lessons' | 'finished'>): Record<string, string> => ({ ...Object.fromEntries(paths.filter((q) => q.topics.every((t) => p.lessons.includes(t.lesson))).map((q) => [q.id, today()])), ...p.finished });

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => {
      const update: ProgressStore['update'] = (fn) => {
        const before = get();
        const next = { ...before, ...fn(before) };
        const earned = earnedAchievements(next);
        const fresh = earned.filter((a) => !before.achievements.includes(a));
        set({
          ...fn(before),
          achievements: [...before.achievements, ...fresh],
          xp: next.xp + fresh.length * 100,
          toasts: [...before.toasts, ...fresh.map((id) => ({ id, title: achievements.find((a) => a.id === id)!.title }))],
        });
      };
      const repair = (kind: 'missions' | 'career', id: string, score: number, hints: number) => update((p) => {
        const old = p[kind][id];
        return {
          [kind]: { ...p[kind], [id]: { best: Math.max(old?.best ?? 0, score), hints: old ? Math.min(old.hints, hints) : hints } },
          xp: p.xp + (old ? Math.max(0, score - old.best) : score), repairs: p.repairs + 1,
        };
      });
      return {
        ...emptyProgress(),
        toasts: [],
        update,
        mark: (id) => { if (!get().marks.includes(id)) update((p) => ({ marks: [...p.marks, id] })); },
        completeLesson: (id, first) => update((p) => {
          const quiz = first === undefined ? p.quiz : { ...p.quiz, [id]: Math.max(p.quiz[id] ?? 0, Math.round(first)) };
          if (p.lessons.includes(id)) return { quiz };
          const lessons = [...p.lessons, id]; return { quiz, lessons, xp: p.xp + 40, finished: finish({ lessons, finished: p.finished }) };
        }),
        completeStage: (id) => update((p) => (p.stages.includes(id) ? {} : { stages: [...p.stages, id], xp: p.xp + 50 })),
        completeMission: (id, score, hints) => repair('missions', id, score, hints),
        completeJob: (id, score, hints) => repair('career', id, score, hints),
        completeChallenge: (id, score) => update((p) => {
          const old = p.challenges[id] ?? 0;
          return { challenges: { ...p.challenges, [id]: Math.max(old, score) }, xp: p.xp + Math.max(0, score - old) };
        }),
        completeDemo: (score) => update((p) => ({ demo: { score: Math.max(p.demo?.score ?? 0, score) }, xp: p.xp + (p.demo ? 0 : 150) })),
        dismissToast: () => set((s) => ({ toasts: s.toasts.slice(1) })),
        replace: (p) => set({ ...emptyProgress(), ...p, finished: finish(p) }),
        resetAll: () => set({ ...emptyProgress(), toasts: [] }),
      };
    },
    {
      name: 'pc-academy-progress', version: PROGRESS_VERSION, skipHydration: true, storage: createJSONStorage(() => guarded(true)), partialize: ({ toasts: _t, ...s }) => s,
      // Every version is read by the same function, which fills in what an older one did not have.
      migrate: (raw) => readProgress(raw) as ProgressStore,
      merge: (raw, now) => { const p = raw === undefined ? emptyProgress() : readProgress(raw); return { ...now, ...p, finished: finish(p) }; },
    },
  ),
);

export const snapshotProgress = (): UserProgress => {
  const s = useProgress.getState();
  return Object.fromEntries(Object.keys(emptyProgress()).map((k) => [k, s[k as keyof UserProgress]])) as unknown as UserProgress;
};
