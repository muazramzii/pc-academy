import type { FaultId, L, UserProgress } from './types';

export interface MissionRun { hints: number; wrongDiagnoses: number; unsafe: number; mistakes: number; /** Good parts that were replaced anyway. */ swaps?: number }

/** Rewards understanding and safe work. Time never counts. */
export const missionScore = (r: MissionRun) =>
  Math.max(20, 100 - r.hints * 10 - r.wrongDiagnoses * 15 - r.unsafe * 10 - r.mistakes * 3 - (r.swaps ?? 0) * 10);

export const buildScore = (r: { mistakes: number; unsafe: number }) => Math.max(20, 100 - r.mistakes * 5 - r.unsafe * 10);

export const levelOf = (xp: number) => {
  let level = 1;
  let need = 200;
  let rest = xp;
  while (rest >= need) { rest -= need; level++; need = 200 + (level - 1) * 100; }
  return { level, into: rest, need };
};

export const emptyProgress = (): UserProgress => ({
  xp: 0, lessons: [], missions: {}, challenges: {}, career: {}, stages: [], achievements: [], marks: [], demo: null,
  boots: 0, repairs: 0, safetyViolations: 0, mistakes: 0, correctActions: 0,
});

export interface AchievementDef { id: string; title: L; desc: L; progress: (p: UserProgress) => [number, number] }
const has = (list: string[], ids: string[]): [number, number] => [ids.filter((x) => list.includes(x)).length, ids.length];

export const achievements: AchievementDef[] = [
  { id: 'first-boot', title: { en: 'First successful boot', ms: 'But pertama yang berjaya' }, desc: { en: 'Start a computer all the way to the desktop.', ms: 'Mulakan komputer sehingga ke desktop.' }, progress: (p) => [Math.min(p.boots, 1), 1] },
  { id: 'cable-master', title: { en: 'Cable master', ms: 'Pakar kabel' }, desc: { en: 'Score 90 or more in the cable routing challenge.', ms: 'Dapatkan 90 atau lebih dalam cabaran susunan kabel.' }, progress: (p) => [Math.min(p.challenges['tidy-cables'] ?? 0, 90), 90] },
  { id: 'cpu-specialist', title: { en: 'CPU specialist', ms: 'Pakar CPU' }, desc: { en: 'Finish every lesson in CPU and motherboard.', ms: 'Selesaikan setiap pelajaran CPU dan papan induk.' }, progress: (p) => has(p.lessons, ['processor', 'sockets', 'chipsets', 'cpu-power', 'integrated-graphics', 'motherboard-tour']) },
  { id: 'memory-expert', title: { en: 'Memory expert', ms: 'Pakar memori' }, desc: { en: 'Finish every memory lesson.', ms: 'Selesaikan setiap pelajaran memori.' }, progress: (p) => has(p.lessons, ['ram-basics', 'ddr', 'capacity', 'channels', 'speed-latency', 'memory-compat']) },
  { id: 'thermal-engineer', title: { en: 'Thermal engineer', ms: 'Jurutera haba' }, desc: { en: 'Repair three cooling faults in the troubleshooting lab.', ms: 'Baiki tiga kerosakan penyejukan dalam makmal penyelesaian masalah.' }, progress: (p) => has(Object.keys(p.missions), ['fan-warning', 'hot-build', 'still-water']) },
  { id: 'hardware-detective', title: { en: 'Hardware detective', ms: 'Detektif perkakasan' }, desc: { en: 'Complete ten missions.', ms: 'Selesaikan sepuluh misi.' }, progress: (p) => [Math.min(Object.keys(p.missions).length, 10), 10] },
  { id: 'zero-mistakes', title: { en: 'Zero mistakes build', ms: 'Binaan tanpa kesilapan' }, desc: { en: 'Finish the flawless build challenge with a score of 100.', ms: 'Selesaikan cabaran binaan sempurna dengan skor 100.' }, progress: (p) => [(p.challenges['flawless-build'] ?? 0) >= 100 ? 1 : 0, 1] },
  { id: 'compat-champion', title: { en: 'Compatibility champion', ms: 'Juara keserasian' }, desc: { en: 'Fix every broken parts list.', ms: 'Betulkan setiap senarai bahagian yang bermasalah.' }, progress: (p) => has(Object.keys(p.challenges), ['list-1', 'list-2', 'list-3', 'list-4', 'list-5', 'list-6']) },
  { id: 'master-technician', title: { en: 'Master technician', ms: 'Juruteknik utama' }, desc: { en: 'Complete all 25 missions.', ms: 'Selesaikan semua 25 misi.' }, progress: (p) => [Object.keys(p.missions).length, 25] },
  { id: 'guided-graduate', title: { en: 'Guided graduate', ms: 'Graduan berpandu' }, desc: { en: 'Finish all 17 guided build stages.', ms: 'Selesaikan semua 17 peringkat binaan berpandu.' }, progress: (p) => [p.stages.length, 17] },
];

export const earnedAchievements = (p: UserProgress) =>
  achievements.filter((a) => { const [n, of] = a.progress(p); return n >= of; }).map((a) => a.id);

export const accuracy = (p: UserProgress) => {
  const total = p.correctActions + p.mistakes;
  return total ? Math.round((p.correctActions / total) * 100) : null;
};
export const troubleshootingAccuracy = (p: UserProgress) => {
  const all = Object.values(p.missions);
  return all.length ? Math.round(all.reduce((n, x) => n + x.best, 0) / all.length) : null;
};
export const safetyScore = (p: UserProgress) => {
  const total = p.correctActions + p.safetyViolations;
  return total ? Math.round((p.correctActions / total) * 100) : null;
};
export type { FaultId };
