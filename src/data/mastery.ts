import type { Category, L, UserProgress } from '@/sim/types';
import { relatedCases } from './related';

const t = (en: string, ms: string): L => ({ en, ms });

/** A component is mastered when it has been studied, fitted in the guided build, and repaired in at least one case. */
export interface MasteryRow { id: Category; name: L; lesson: string; stage: string }
export const MASTERY: MasteryRow[] = [
  { id: 'cpu', name: t('CPU', 'CPU'), lesson: 'processor', stage: 'cpu' },
  { id: 'motherboard', name: t('Motherboard', 'Papan induk'), lesson: 'motherboard-tour', stage: 'board' },
  { id: 'ram', name: t('Memory (RAM)', 'Memori (RAM)'), lesson: 'ram-basics', stage: 'ram' },
  { id: 'storage', name: t('Storage', 'Storan'), lesson: 'nvme', stage: 'm2' },
  { id: 'gpu', name: t('Graphics card (GPU)', 'Kad grafik (GPU)'), lesson: 'dgpu', stage: 'gpu' },
  { id: 'psu', name: t('Power supply (PSU)', 'Bekalan kuasa (PSU)'), lesson: 'psu', stage: 'psu' },
  { id: 'cooler', name: t('CPU cooler', 'Penyejuk CPU'), lesson: 'air-cooling', stage: 'cooler' },
  { id: 'case', name: t('Case and airflow', 'Casis dan aliran udara'), lesson: 'airflow', stage: 'fans' },
];
const CASES = Object.fromEntries(MASTERY.map((r) => [r.id, relatedCases(r.id, 99).map((c) => c.href)]));

export function masteryOf(r: MasteryRow, p: UserProgress) {
  const learned = p.lessons.includes(r.lesson); const fitted = p.stages.includes(r.stage);
  const repaired = CASES[r.id].some((h) => { const [, page, id] = h.split('/'); return page === 'career' ? !!p.career[id] : !!p.missions[id]; });
  return { job: CASES[r.id][0] ?? '/troubleshoot', learned, fitted, repaired, mastered: learned && fitted && repaired };
}
