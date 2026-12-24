import type { L, WorkloadId } from '@/sim/types';

export const WORKLOAD_LABEL: Record<WorkloadId, L> = {
  idle: { en: 'Idle', ms: 'Melahu' },
  web: { en: 'Web browsing', ms: 'Melayari web' },
  gaming: { en: 'Gaming', ms: 'Permainan' },
  render: { en: 'Video rendering', ms: 'Rendering video' },
  multitask: { en: 'Multitasking', ms: 'Berbilang tugas' },
  cpuStress: { en: 'CPU stress test', ms: 'Ujian tekanan CPU' },
  gpuStress: { en: 'Graphics stress test', ms: 'Ujian tekanan grafik' },
};
