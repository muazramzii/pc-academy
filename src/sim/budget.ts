import { cases, coolers, cpus, findPart, gpus, motherboards, psus, rams, storages } from '@/data/hardware';
import { priceOf } from '@/data/prices';
import { checkCompatibility, estimatePeakWatts, worstStatus, type PartsList } from './compat';
import { isComplete } from './parts';
import type { L, WorkloadId } from './types';

const t = (en: string, ms: string): L => ({ en, ms });

export type PurposeId = 'office' | 'student' | 'gaming' | 'creation' | 'code' | 'workstation';
export interface Purpose { id: PurposeId; name: L; about: L; min: number; max: number; start: number; ramGb: number; storageGb: number; /** How much each part matters for this work. */ weight: { cpu: number; gpu: number }; loads: WorkloadId[] }

export const PURPOSES: Purpose[] = [
  { id: 'office', name: t('Office PC', 'PC pejabat'), about: t('Documents, web pages and video calls. Quiet and simple beats fast.', 'Dokumen, laman web dan panggilan video. Senyap dan ringkas lebih penting daripada laju.'), min: 1800, max: 3500, start: 2300, ramGb: 16, storageGb: 500, weight: { cpu: 0.5, gpu: 0 }, loads: ['web', 'office', 'multitask'] },
  { id: 'student', name: t('Student PC', 'PC pelajar'), about: t('Assignments, coding classes and a little play after school.', 'Tugasan, kelas pengaturcaraan dan sedikit permainan selepas sekolah.'), min: 1800, max: 4500, start: 2900, ramGb: 16, storageGb: 1000, weight: { cpu: 0.55, gpu: 0.25 }, loads: ['office', 'code', 'gaming'] },
  { id: 'gaming', name: t('Entry-level gaming PC', 'PC permainan peringkat awal'), about: t('Most of the money belongs in the graphics card.', 'Sebahagian besar wang patut dibelanjakan untuk kad grafik.'), min: 2600, max: 7000, start: 4300, ramGb: 16, storageGb: 1000, weight: { cpu: 0.4, gpu: 1 }, loads: ['gaming', 'multitask', 'web'] },
  { id: 'creation', name: t('Content creation PC', 'PC penciptaan kandungan'), about: t('Video editing needs many cores, memory and fast storage.', 'Penyuntingan video memerlukan banyak teras, memori dan storan pantas.'), min: 4500, max: 13000, start: 7800, ramGb: 32, storageGb: 2000, weight: { cpu: 0.85, gpu: 0.7 }, loads: ['render', 'render3d', 'multitask'] },
  { id: 'code', name: t('Software development workstation', 'Stesen kerja pembangunan perisian'), about: t('Compiling loves CPU cores and memory. Graphics hardly matter.', 'Mengompil memerlukan teras CPU dan memori. Grafik kurang penting.'), min: 3000, max: 9000, start: 5000, ramGb: 32, storageGb: 1000, weight: { cpu: 1, gpu: 0.04 }, loads: ['code', 'multitask', 'office'] },
  { id: 'workstation', name: t('High-performance workstation', 'Stesen kerja berprestasi tinggi'), about: t('3D scenes and local AI models. Every part has to keep up.', 'Adegan 3D dan model AI setempat. Setiap bahagian mesti mampu mengikut.'), min: 9000, max: 22000, start: 16500, ramGb: 64, storageGb: 2000, weight: { cpu: 0.8, gpu: 1 }, loads: ['render3d', 'ai', 'render'] },
];
export const getPurpose = (id: PurposeId) => PURPOSES.find((p) => p.id === id)!;

export type SpendId = 'cpu' | 'motherboard' | 'cooler' | 'ram' | 'gpu' | 'storage' | 'psu' | 'case' | 'fan';
/** What each group of parts costs, in the order of the parts list. */
export function spending(p: PartsList): { id: SpendId; cost: number }[] {
  const sum = (ids: (string | undefined)[]) => ids.reduce((n, id) => n + (id ? priceOf(id) : 0), 0);
  const rows: { id: SpendId; cost: number }[] = [
    { id: 'cpu', cost: sum([p.cpu]) }, { id: 'motherboard', cost: sum([p.motherboard]) }, { id: 'cooler', cost: sum([p.cooler]) }, { id: 'ram', cost: sum(p.ram) }, { id: 'gpu', cost: sum([p.gpu]) },
    { id: 'storage', cost: sum(p.storage) }, { id: 'psu', cost: sum([p.psu]) }, { id: 'case', cost: sum([p.case]) }, { id: 'fan', cost: p.fans * priceOf('breeze-fan-120') },
  ];
  return rows.filter((r) => r.cost > 0);
}
export const totalOf = (p: PartsList) => spending(p).reduce((n, r) => n + r.cost, 0);
const gbOf = (ids: string[]) => ids.reduce((n, id) => n + ((findPart(id, 'ram') ?? findPart(id, 'storage'))?.gb ?? 0), 0);

/** Notes that do not stop a sensible purchase: a snug fit, a slower slot or one memory module. */
const MILD = ['gpu-length', 'm2-', 'ram-channel'];
/** Problems that a buyer has to solve before the parts work together. */
const bad = (p: PartsList, rules?: string[]) => checkCompatibility(p).some((r) => (r.status === 'incompatible' || r.status === 'firmware' || (r.status === 'warning' && !MILD.some((k) => r.rule.startsWith(k)))) && (!rules || rules.some((k) => r.rule.startsWith(k))));
const cheap = <T extends { id: string }>(list: T[]) => [...list].sort((a, b) => priceOf(a.id) - priceOf(b.id));

/** How well a list serves the purpose, from 0 to about 200. Used only to rank suggestions. */
export function usefulness(p: PartsList, u: Purpose): number {
  const cpu = findPart(p.cpu, 'cpu')?.score ?? 0; const gpu = findPart(p.gpu, 'gpu')?.score ?? (findPart(p.cpu, 'cpu')?.igpu ? 9 : 0);
  const enough = (have: number, want: number) => Math.min(1, have / want);
  // Extra memory and storage beyond the need still help a little.
  const spare = (have: number, want: number) => Math.min(1, Math.max(0, have / want - 1));
  // A card with too little of its own memory slows down in 3D and AI work.
  const heavy = u.loads.includes('ai') ? Math.min(1, 0.25 + 0.75 * ((findPart(p.gpu, 'gpu')?.vramGb ?? 0) / 16)) : 1;
  const gb = gbOf(p.ram); const disk = gbOf(p.storage); const fast = findPart(p.storage[0], 'storage')?.protocol === 'nvme' ? 6 : 0;
  return cpu * u.weight.cpu + gpu * heavy * u.weight.gpu + 45 * enough(gb, u.ramGb) + 4 * spare(gb, u.ramGb) + 25 * enough(disk, u.storageGb) + 0.5 * spare(disk, u.storageGb) + fast + (p.ram.length === 2 ? 4 : 0);
}

/** The most useful compatible computer within the budget. Returns null when nothing fits. */
export function suggest(id: PurposeId, budget: number): PartsList | null {
  const u = getPurpose(id); let best: PartsList | null = null; let top = -Infinity;
  // Money that buys almost nothing is better kept.
  const value = (score: number, cost: number) => score - (14 * cost) / budget;
  const kits = rams.filter((r) => r.id !== 'ddr5-16-7600').flatMap((r) => [1, 2].map((n) => Array<string>(n).fill(r.id)));
  const drives = [...storages.filter((d) => d.form !== '3.5').map((d) => [d.id]), ['nvme-1tb', 'hdd-4tb'], ['nvme-2tb', 'hdd-4tb']];
  for (const cpu of cpus) for (const mb of cheap(motherboards)) {
    if (mb.socket !== cpu.socket || bad({ cpu: cpu.id, motherboard: mb.id, ram: [], storage: [], fans: 0 }, ['cpu-'])) continue;
    for (const ram of kits) {
      if (findPart(ram[0], 'ram')!.gen !== mb.memory) continue;
      for (const gpu of [undefined, ...gpus]) {
        if (!gpu && !cpu.igpu) continue;
        const rough = priceOf(cpu.id) + priceOf(mb.id) + ram.length * priceOf(ram[0]) + (gpu ? priceOf(gpu.id) : 0);
        if (rough > budget) continue;
        for (const storage of drives) {
          const base: PartsList = { cpu: cpu.id, motherboard: mb.id, ram, gpu: gpu?.id, storage, fans: 3 };
          const score = usefulness(base, u); const known = rough + storage.reduce((n, d) => n + priceOf(d), 0);
          // Finishing the list is the slow part, so skip lists that cannot win.
          if (known > budget || value(score, known) <= top) continue;
          const box = cheap(cases).find((c) => !bad({ ...base, case: c.id }, ['board-case', 'gpu-', 'bays'])); if (!box) continue;
          const fan = cheap(coolers).find((c) => c.sockets.includes(cpu.socket) && !bad({ ...base, case: box.id, cooler: c.id }, ['cooler', 'radiator'])); if (!fan) continue;
          const psu = cheap(psus).find((s) => !bad({ ...base, case: box.id, cooler: fan.id, psu: s.id }, ['psu', 'sata'])); if (!psu) continue;
          const list = { ...base, case: box.id, cooler: fan.id, psu: psu.id }; const cost = totalOf(list);
          if (cost > budget || bad(list)) continue;
          if (value(score, cost) > top) { best = list; top = value(score, cost); }
        }
      }
    }
  }
  return best;
}

/** Swaps the power supply, cooler or case when a new part has outgrown them. */
function support(p: PartsList): PartsList | null {
  const q = { ...p }; const socket = findPart(p.cpu, 'cpu')!.socket;
  if (bad(q, ['board-case', 'gpu-thickness', 'gpu-length', 'bays'])) { const c = cheap(cases).find((k) => !bad({ ...q, case: k.id }, ['board-case', 'gpu-thickness', 'gpu-length', 'bays'])); if (!c) return null; q.case = c.id; }
  if (bad(q, ['cooler', 'radiator'])) { const c = cheap(coolers).find((k) => k.sockets.includes(socket) && !bad({ ...q, cooler: k.id }, ['cooler', 'radiator'])); if (!c) return null; q.cooler = c.id; }
  if (bad(q, ['psu', 'sata'])) { const c = cheap(psus).find((k) => !bad({ ...q, psu: k.id }, ['psu', 'sata'])); if (!c) return null; q.psu = c.id; }
  return bad(q) ? null : q;
}

export interface Upgrade { part: SpendId; to: string; /** Other parts that have to change with it. */ also: string[]; extra: number; parts: PartsList; gain: L }
/** The next sensible step for the parts that matter, checked against the rest of the list. */
export function upgrades(p: PartsList, u: Purpose): Upgrade[] {
  if (!isComplete(p)) return [];
  const now = totalOf(p); const out: Upgrade[] = [];
  const gpu = findPart(p.gpu, 'gpu'); const cpu = findPart(p.cpu, 'cpu')!; const mb = findPart(p.motherboard, 'motherboard')!; const gb = gbOf(p.ram);
  const step = (part: SpendId, options: { id: string; parts: PartsList; gain: L }[]) => {
    for (const o of options) {
      const q = support(o.parts); if (!q) continue;
      const extra = totalOf(q) - now; if (extra <= 0) continue;
      out.push({ part, to: o.id, also: (['case', 'cooler', 'psu'] as const).filter((k) => q[k] !== p[k]).map((k) => q[k]!), extra, parts: q, gain: o.gain }); return;
    }
  };
  step('cpu', cheap(cpus).filter((c) => c.socket === cpu.socket && c.score > cpu.score + 5).map((c) => ({ id: c.id, parts: { ...p, cpu: c.id }, gain: t('Shorter waiting in work that uses many cores.', 'Masa menunggu lebih singkat untuk kerja yang menggunakan banyak teras.') })));
  if (u.weight.gpu > 0.05) step('gpu', cheap(gpus).filter((g) => g.score > (gpu?.score ?? 0)).map((g) => ({ id: g.id, parts: { ...p, gpu: g.id }, gain: t(`Faster graphics with ${g.vramGb} GB of its own memory.`, `Grafik lebih laju dengan ${g.vramGb} GB memori sendiri.`) })));
  step('ram', cheap(rams).filter((r) => r.gen === mb.memory && r.id !== 'ddr5-16-7600' && r.gb * 2 > gb).map((r) => ({ id: r.id, parts: { ...p, ram: [r.id, r.id] }, gain: t(`${r.gb * 2} GB lets more programs stay open.`, `${r.gb * 2} GB membolehkan lebih banyak program kekal terbuka.`) })));
  if (p.storage.length === 1) step('storage', [{ id: 'hdd-4tb', parts: { ...p, storage: [p.storage[0], 'hdd-4tb'] }, gain: t('4 TB more room for video, photos and backups.', '4 TB ruang tambahan untuk video, foto dan sandaran.') }]);
  return out.sort((a, b) => a.extra - b.extra);
}

/** What the buyer gives up with this list, in plain sentences. */
export function tradeoffs(p: PartsList, u: Purpose): L[] {
  const out: L[] = []; const cpu = findPart(p.cpu, 'cpu'); const gpu = findPart(p.gpu, 'gpu'); const psu = findPart(p.psu, 'psu'); const cooler = findPart(p.cooler, 'cooler'); const mb = findPart(p.motherboard, 'motherboard'); const box = findPart(p.case, 'case');
  if (cpu && !gpu && cpu.igpu) out.push(t('No graphics card: fine for desktop work, too slow for modern games and 3D.', 'Tiada kad grafik: sesuai untuk kerja desktop, terlalu perlahan untuk permainan moden dan 3D.'));
  if (gpu && u.loads.some((w) => w === 'ai' || w === 'render3d') && gpu.vramGb < 16) out.push(t(`${gpu.vramGb} GB of video memory limits large 3D scenes and AI models.`, `${gpu.vramGb} GB memori video mengehadkan adegan 3D besar dan model AI.`));
  if (p.ram.length === 1) out.push(t('One memory module uses one channel. A matching second module later makes it faster.', 'Satu modul memori menggunakan satu saluran. Modul kedua yang sepadan kemudian menjadikannya lebih laju.'));
  if (p.ram.length && gbOf(p.ram) < u.ramGb) out.push(t(`${gbOf(p.ram)} GB of memory is below the ${u.ramGb} GB this work likes.`, `${gbOf(p.ram)} GB memori kurang daripada ${u.ramGb} GB yang sesuai untuk kerja ini.`));
  if (p.storage.length && gbOf(p.storage) < u.storageGb) out.push(t(`${gbOf(p.storage)} GB of storage fills up quickly with this work.`, `${gbOf(p.storage)} GB storan cepat penuh dengan kerja ini.`));
  if (mb && (mb.socket === 'AM4' || mb.memory === 'DDR4')) out.push(t(`${mb.memory} costs less today, but the memory cannot move to a newer board.`, `${mb.memory} lebih murah kini, tetapi memorinya tidak boleh dipindahkan ke papan lebih baharu.`));
  if (cooler?.type === 'stock') out.push(t('The simple cooler is loud under long loads.', 'Penyejuk ringkas berbunyi kuat semasa beban panjang.'));
  if (psu && estimatePeakWatts(p) > psu.watts * 0.7) out.push(t('The power supply leaves little room for a bigger graphics card.', 'Bekalan kuasa meninggalkan sedikit ruang untuk kad grafik lebih besar.'));
  if (box?.id === 'frame-mini') out.push(t('The small case looks tidy but limits cooling and later upgrades.', 'Casis kecil kelihatan kemas tetapi mengehadkan penyejukan dan naik taraf kemudian.'));
  return out;
}

export function reviewBudget(p: PartsList, id: PurposeId, budget: number) {
  const total = totalOf(p); const status = worstStatus(checkCompatibility(p)); const complete = isComplete(p);
  return { total, left: budget - total, status, complete, watts: estimatePeakWatts(p), passed: complete && total <= budget && status !== 'incompatible' && status !== 'firmware' };
}
