import { defaultParts } from '@/sim/build';
import { checkCompatibility, emptyParts, worstStatus, type PartsList } from '@/sim/compat';
import type { Category, L } from '@/sim/types';
import { lessons, type Quiz } from './lessons';
import type { Mission } from './missions';

type T = [en: string, ms: string];
const l = ([en, ms]: T): L => ({ en, ms });
const parts = (p: Partial<PartsList>): PartsList => ({ ...emptyParts(), cpu: defaultParts.cpu, motherboard: defaultParts.motherboard, cooler: defaultParts.cooler, gpu: 'vantage-g5', psu: 'volt-650', case: 'frame-mid', ram: ['ddr5-16-5600', 'ddr5-16-5600'], storage: ['nvme-1tb'], fans: 3, ...p });

export interface ListChallenge { id: string; title: L; brief: L; start: PartsList; locked: Category[]; solution: Partial<PartsList> }

/** Parts lists that cannot work as written. The locked parts are what the customer insists on. */
export const lists: ListChallenge[] = ([
  ['list-1', ['The wrong family', 'Keluarga yang salah'], ['Bought on offer: this CPU and this board. The customer wants to keep the board.', 'Dibeli semasa tawaran: CPU dan papan ini. Pelanggan mahu mengekalkan papan.'],
    { cpu: 'kestrel-5-760', motherboard: 'summit-z790', cooler: 'breeze-stock-am' }, ['motherboard', 'ram', 'case'], { cpu: 'meridian-i5-136k', cooler: 'breeze-tower-120' }],
  ['list-2', ['Memories of an old computer', 'Memori komputer lama'], ['The customer wants to reuse the memory of an old computer. Everything else may change.', 'Pelanggan mahu menggunakan semula memori komputer lama. Yang lain boleh ditukar.'],
    { ram: ['ddr4-16-3600', 'ddr4-16-3600'] }, ['ram', 'gpu'], { cpu: 'meridian-i5-136k', motherboard: 'summit-b760', cooler: 'breeze-tower-120' }],
  ['list-3', ['Small case, big plans', 'Casis kecil, rancangan besar'], ['This tiny case has to stay. Make a complete computer fit inside.', 'Casis kecil ini mesti dikekalkan. Muatkan sebuah komputer lengkap di dalamnya.'],
    { case: 'frame-mini', gpu: 'vantage-g7', psu: 'volt-850' }, ['case', 'cpu'], { motherboard: 'aurora-b650i', gpu: 'vantage-g3', psu: 'volt-sfx-600', cooler: 'breeze-stock-am' }],
  ['list-4', ['The card with one small plug', 'Kad dengan satu palam kecil'], ['The graphics card is a gift and stays. Find what it needs.', 'Kad grafik ialah hadiah dan dikekalkan. Cari apa yang diperlukannya.'],
    { gpu: 'vantage-g9', psu: 'volt-650', case: 'frame-micro', motherboard: 'aurora-b650' }, ['gpu', 'cpu', 'motherboard'], { psu: 'volt-1200', case: 'frame-mid' }],
  ['list-5', ['No picture for the office', 'Tiada paparan untuk pejabat'], ['An office computer without a graphics card. The board stays. It has to show a picture.', 'Komputer pejabat tanpa kad grafik. Papan dikekalkan. Ia mesti memaparkan gambar.'],
    { cpu: 'kestrel-7-580x', motherboard: 'aurora-b450m', gpu: undefined, ram: ['ddr5-16-5600', 'ddr5-16-5600'], psu: 'volt-350', case: 'frame-micro', cooler: 'breeze-stock-lga' }, ['gpu', 'motherboard', 'psu'], { cpu: 'kestrel-5-560g', ram: ['ddr4-8-3200', 'ddr4-8-3200'], cooler: 'breeze-stock-am' }],
  ['list-6', ['Everything at once', 'Semuanya sekali'], ['The customer wants this CPU and nothing else matters. The list was written in a hurry.', 'Pelanggan mahukan CPU ini dan yang lain tidak penting. Senarai ini ditulis tergesa-gesa.'],
    { cpu: 'meridian-i9-149k', motherboard: 'aurora-b650i', ram: ['ddr4-8-3200', 'ddr5-16-5600'], cooler: 'breeze-legacy', gpu: 'vantage-g9', psu: 'volt-350', case: 'frame-mini', storage: ['m2-sata-500'] }, ['cpu'],
    { motherboard: 'summit-z790', ram: ['ddr5-16-5600', 'ddr5-16-5600'], cooler: 'breeze-aio-360', gpu: 'vantage-g7', psu: 'volt-1200', case: 'frame-mid', storage: ['nvme-1tb'] }],
] as [string, T, T, Partial<PartsList>, Category[], Partial<PartsList>][]).map(([id, title, brief, start, locked, solution]) => ({ id, title: l(title), brief: l(brief), start: parts(start), locked, solution }));

export const getList = (id: string) => lists.find((c) => c.id === id);
export const listComplete = (p: PartsList) => !!(p.cpu && p.motherboard && p.cooler && p.psu && p.case && p.ram.length && p.storage.length);
/** Warnings and firmware updates are acceptable, because such a computer works. */
export const listSolved = (p: PartsList) => listComplete(p) && worstStatus(checkCompatibility(p)) !== 'incompatible';
/** The first check is free. Every further check costs 15 points. */
export const listScore = (checks: number) => Math.max(25, 100 - (checks - 1) * 15);

/** A repair job without a useful complaint: any of these faults may be hidden. */
export const mystery: Mission = {
  id: 'mystery', n: 0, level: 'advanced', title: { en: 'Mystery fault', ms: 'Kerosakan misteri' }, complaint: { en: 'It does not work properly. That is all I know.', ms: 'Ia tidak berfungsi dengan betul. Itu sahaja yang saya tahu.' },
  variants: [['eps'], ['ram-unseated'], ['gpu-power'], ['display-port'], ['no-os'], ['m2-unseated'], ['cpu-fan'], ['fp-power'], ['gpu-unseated'], ['no-cooler'], ['atx24'], ['monitor-input'], ['ram-slots']],
  decoys: ['eps', 'ram-unseated', 'gpu-power', 'display-port', 'no-os', 'm2-unseated', 'cpu-fan', 'fp-power'],
};

export interface QuizItem { lesson: string; index: number; quiz: Quiz }
export const QUIZ_LENGTH = 10;
/** Ten questions from ten different lessons. The same seed gives the same set. */
export function drawQuiz(seed: number): QuizItem[] {
  let s = (seed % 2147483646) + 1; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const pool = [...lessons]; const out: QuizItem[] = [];
  while (out.length < QUIZ_LENGTH) { const [q] = pool.splice(Math.floor(rnd() * pool.length), 1); const index = Math.floor(rnd() * q.quiz.length); out.push({ lesson: q.id, index, quiz: q.quiz[index] }); }
  return out;
}

export interface ChallengeInfo { id: string; title: L; about: L }
export const handsOn: ChallengeInfo[] = [
  { id: 'flawless-build', title: { en: 'Flawless build', ms: 'Binaan sempurna' }, about: { en: 'Empty bench, no guidance. Reach the desktop with nothing left to fix. Each mistake costs 5 points, each unsafe action 10.', ms: 'Meja kosong, tanpa panduan. Sampai ke desktop tanpa apa-apa untuk dibaiki. Setiap kesilapan menolak 5 mata, setiap tindakan tidak selamat 10.' } },
  { id: 'tidy-cables', title: { en: 'Tidy cables', ms: 'Kabel kemas' }, about: { en: 'A finished computer with every cable hanging loose. Route them, tie them, and hand it over.', ms: 'Komputer siap dengan semua kabel tergantung. Susun, ikat, dan serahkan.' } },
  { id: 'mystery', title: { en: 'Mystery fault', ms: 'Kerosakan misteri' }, about: { en: 'One of thirteen faults and a customer who cannot describe it.', ms: 'Satu daripada tiga belas kerosakan dan pelanggan yang tidak dapat menerangkannya.' } },
];
export const knowledge: ChallengeInfo = { id: 'knowledge', title: { en: 'Knowledge test', ms: 'Ujian pengetahuan' }, about: { en: 'Ten questions from ten lessons. The first answer counts.', ms: 'Sepuluh soalan daripada sepuluh pelajaran. Jawapan pertama dikira.' } };
