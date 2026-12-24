import type { CableId, L, SlotId } from '@/sim/types';
import type { PlaceId } from '@/store/settings';

/* Names of camera presets and rooms. Kept apart from the scene code so menus do not load the 3D engine. */
export type ViewId = 'left' | 'front' | 'rear' | 'right' | 'top' | 'iso' | 'board' | 'socket' | 'memory' | 'gpu' | 'psu' | 'atx24' | 'eps' | 'panel' | 'sata' | 'fanHeader';
/** Camera presets, in menu order. The first six show the whole computer. */
export const VIEWS: { id: ViewId; name: { en: string; ms: string }; key?: string; needs?: SlotId; cable?: CableId; slot?: SlotId }[] = [
  { id: 'left', name: { en: 'Glass side', ms: 'Sisi kaca' }, key: '1' }, { id: 'front', name: { en: 'Front', ms: 'Hadapan' }, key: '2' }, { id: 'rear', name: { en: 'Rear ports', ms: 'Port belakang' }, key: '3' },
  { id: 'right', name: { en: 'Cable side', ms: 'Sisi kabel' }, key: '4' }, { id: 'top', name: { en: 'Top', ms: 'Atas' }, key: '5' }, { id: 'iso', name: { en: 'Corner', ms: 'Sudut' }, key: '6' },
  { id: 'board', name: { en: 'Motherboard', ms: 'Papan induk' }, needs: 'motherboard', slot: 'motherboard' }, { id: 'socket', name: { en: 'CPU socket', ms: 'Soket CPU' }, needs: 'motherboard', slot: 'cpu' }, { id: 'memory', name: { en: 'Memory slots', ms: 'Slot memori' }, needs: 'motherboard', slot: 'dimm4' },
  { id: 'gpu', name: { en: 'Graphics slot', ms: 'Slot grafik' }, needs: 'motherboard', slot: 'pcie1' }, { id: 'psu', name: { en: 'Power supply', ms: 'Bekalan kuasa' }, needs: 'case', slot: 'psu' }, { id: 'atx24', name: { en: '24-pin power', ms: 'Kuasa 24 pin' }, needs: 'motherboard', cable: 'atx24' },
  { id: 'eps', name: { en: 'CPU power', ms: 'Kuasa CPU' }, needs: 'motherboard', cable: 'eps1' }, { id: 'panel', name: { en: 'Front panel pins', ms: 'Pin panel hadapan' }, needs: 'motherboard', cable: 'fpPower' }, { id: 'sata', name: { en: 'SATA ports', ms: 'Port SATA' }, needs: 'motherboard', cable: 'sataData1' }, { id: 'fanHeader', name: { en: 'CPU fan header', ms: 'Pengepala kipas CPU' }, needs: 'motherboard', cable: 'cpuFan' },
];


export interface PlaceStyle {
  name: L; note: L;
  /** Colours for the dark and the light theme. */
  bg: [string, string]; wall: [string, string]; top: string; edge: string; mat: string; key: string; fill: string; env: [string, string];
}
export const PLACES: Record<PlaceId, PlaceStyle> = {
  lab: { name: { en: 'Hardware laboratory', ms: 'Makmal perkakasan' }, note: { en: 'Neutral daylight on an anti-static bench.', ms: 'Cahaya siang neutral pada meja antistatik.' }, bg: ['#1c2632', '#e3e9f0'], wall: ['#42505f', '#cfd8e2'], top: '#8e99a5', edge: '#66717e', mat: '#2f6fae', key: '#ffffff', fill: '#dbe8ff', env: ['#46525f', '#c9d2dc'] },
  home: { name: { en: 'Home desk', ms: 'Meja di rumah' }, note: { en: 'Warm light on a wooden desk.', ms: 'Cahaya hangat pada meja kayu.' }, bg: ['#26211e', '#efe9e1'], wall: ['#5a5048', '#ddd3c7'], top: '#b98a5c', edge: '#8a6240', mat: '#3d4550', key: '#ffeeda', fill: '#dce7f5', env: ['#5a4f45', '#d8cfc4'] },
  repair: { name: { en: 'Repair workshop', ms: 'Bengkel pembaikan' }, note: { en: 'Pegboard, drawers and a steel bench.', ms: 'Papan alat, laci dan meja keluli.' }, bg: ['#1e2423', '#e4e9e6'], wall: ['#44514e', '#c4cfcb'], top: '#7b868c', edge: '#4e575b', mat: '#2f7d63', key: '#fff8ec', fill: '#e2efff', env: ['#4a5553', '#c8d1ce'] },
};
