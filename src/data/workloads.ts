import type { L, WorkloadId } from '@/sim/types';

export const WORKLOAD_LABEL: Record<WorkloadId, L> = {
  idle: { en: 'Idle', ms: 'Melahu' },
  web: { en: 'Web browsing', ms: 'Melayari web' },
  office: { en: 'Office work', ms: 'Kerja pejabat' },
  code: { en: 'Programming', ms: 'Pengaturcaraan' },
  gaming: { en: 'Gaming', ms: 'Permainan' },
  render: { en: 'Video editing', ms: 'Penyuntingan video' },
  render3d: { en: '3D rendering', ms: 'Rendering 3D' },
  multitask: { en: 'Multitasking', ms: 'Berbilang tugas' },
  ai: { en: 'Local AI model', ms: 'Model AI setempat' },
  cpuStress: { en: 'CPU stress test', ms: 'Ujian tekanan CPU' },
  gpuStress: { en: 'Graphics stress test', ms: 'Ujian tekanan grafik' },
};
