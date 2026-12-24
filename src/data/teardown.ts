import type { L, SlotId } from '@/sim/types';

const t = (en: string, ms: string): L => ({ en, ms });

/** The homepage takes a computer apart in the order a technician would. One entry is one stop while scrolling. */
export interface TeardownStep { id: string; name: L; about: L; part?: string }
export const TEARDOWN: TeardownStep[] = [
  { id: 'whole', name: t('Complete computer', 'Komputer lengkap'), about: t('Eight kinds of parts in one box. Scroll on, or pick a step, to take it apart in the order a technician would.', 'Lapan jenis bahagian dalam satu kotak. Teruskan menatal, atau pilih langkah, untuk meleraikannya mengikut urutan juruteknik.') },
  { id: 'panel', name: t('Side panel', 'Panel sisi'), part: 'frame-mid', about: t('Switch off, unplug, then open the side. The cables come off before any part does.', 'Matikan, cabut palam, kemudian buka sisi. Kabel dicabut sebelum mana-mana bahagian.') },
  { id: 'gpu', name: t('Graphics card', 'Kad grafik (GPU)'), part: 'vantage-g5', about: t('It draws the picture. It is the largest part and covers the others, so it comes out first.', 'Ia melukis gambar. Ia bahagian terbesar dan melindungi yang lain, jadi ia dikeluarkan dahulu.') },
  { id: 'cooler', name: t('CPU cooler', 'Penyejuk CPU'), part: 'breeze-tower-120', about: t('It carries heat from the processor into the air. The thermal paste under it is renewed each time it is lifted.', 'Ia membawa haba daripada pemproses ke udara. Pes haba di bawahnya diperbaharui setiap kali ia diangkat.') },
  { id: 'ram', name: t('Memory', 'Memori (RAM)'), part: 'ddr5-32-6000', about: t('It holds what you are working on right now. Open the clip, and the module lifts straight out.', 'Ia memegang kerja semasa anda. Buka klip, dan modul boleh diangkat terus.') },
  { id: 'ssd', name: t('NVMe drive', 'Pemacu NVMe'), part: 'nvme-1tb', about: t('It keeps the system and your files when the power is off. One small screw holds it.', 'Ia menyimpan sistem dan fail anda apabila kuasa dimatikan. Satu skru kecil memegangnya.') },
  { id: 'board', name: t('Motherboard', 'Papan induk'), part: 'aurora-b650', about: t('Now you can see what connects everything. The CPU stays in its socket until last.', 'Kini anda nampak apa yang menghubungkan semuanya. CPU kekal dalam soketnya sehingga akhir.') },
  { id: 'back', name: t('Back together', 'Bercantum semula'), about: t('The same steps in reverse make a working computer. The guided build takes you through each one.', 'Langkah yang sama secara terbalik menghasilkan komputer yang berfungsi. Binaan berpandu membawa anda melalui setiap satu.') },
];

/** The stop at which each part has left its place. */
export const LEAVES: Partial<Record<SlotId, number>> = { pcie1: 2, cooler: 3, dimm2: 4, dimm4: 4, m2_1: 5, motherboard: 6, cpu: 6, psu: 6, fanFront1: 6, fanFront2: 6, fanRear: 6, fanTop: 6 };
export const LAST = TEARDOWN.length - 1;

const ease = (v: number) => { const k = Math.min(1, Math.max(0, v)); return k * k * k * (k * (6 * k - 15) + 10); };
/** How far a part is from home, 0 to 1, at scroll position `s` (0 to LAST). Parts return in reverse order. */
export function awayAt(slot: SlotId, s: number): number {
  const n = LEAVES[slot]; if (n === undefined) return 0;
  const back = LAST - 0.9 + (6 - n) * 0.09;
  return ease((s - (n - 0.85)) / 0.75) * (1 - ease((s - back) / 0.45));
}
export const panelOffAt = (s: number) => s > 0.45 && s < LAST - 0.12;
