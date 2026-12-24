import { getPart } from '@/data/hardware';
import { cableScore } from './assembly';
import { DIMMS, isOn, part } from './build';
import { diagnose, memoryOf } from './boot';
import type { BuildConfiguration, DiagnosticFault, FaultId, L } from './types';

const t = (en: string, ms: string): L => ({ en, ms });

export type AreaId = 'power' | 'cpu' | 'memory' | 'graphics' | 'storage' | 'cooling' | 'panel' | 'desk';
/** Where a careful person looks before the first start. */
export const AREAS: { id: AreaId; name: L; look: L; at: { slot?: 'psu' | 'cpu' | 'cooler' | 'dimm4' | 'dimm2' | 'pcie1' | 'm2_1' | 'monitor' | 'motherboard'; cable?: 'atx24' | 'fpPower' | 'eps1' } }[] = [
  { id: 'power', name: t('Power supply and power cables', 'Bekalan kuasa dan kabel kuasa'), look: t('Cord in, 24-pin and CPU plugs locked, nothing loose under the board. The switch comes last.', 'Kord dipalam, palam 24-pin dan CPU dikunci, tiada apa longgar di bawah papan. Suis dihidupkan paling akhir.'), at: { cable: 'atx24' } },
  { id: 'cpu', name: t('CPU', 'CPU'), look: t('Right socket, lever closed.', 'Soket betul, tuil ditutup.'), at: { slot: 'cpu' } },
  { id: 'memory', name: t('Memory', 'Memori'), look: t('Level modules, both clips closed, the right slots.', 'Modul rata, kedua-dua klip tertutup, slot yang betul.'), at: { slot: 'dimm4' } },
  { id: 'graphics', name: t('Graphics', 'Grafik'), look: t('Card level in its slot, bracket fastened, power plug in.', 'Kad rata dalam slot, pendakap diikat, palam kuasa dipasang.'), at: { slot: 'pcie1' } },
  { id: 'storage', name: t('Storage', 'Storan'), look: t('Drive flat and fastened, data and power on SATA drives.', 'Pemacu rata dan diikat, data dan kuasa pada pemacu SATA.'), at: { slot: 'm2_1' } },
  { id: 'cooling', name: t('Cooling and airflow', 'Penyejukan dan aliran udara'), look: t('Cooler tight, CPU fan plugged in, fans moving air in and out.', 'Penyejuk ketat, kipas CPU dipalam, kipas menggerakkan udara masuk dan keluar.'), at: { slot: 'cooler' } },
  { id: 'panel', name: t('Front panel leads', 'Wayar panel hadapan'), look: t('Power switch on the right pins. Lights and ports connected.', 'Suis kuasa pada pin yang betul. Lampu dan port disambung.'), at: { cable: 'fpPower' } },
  { id: 'desk', name: t('Monitor, keyboard and mouse', 'Monitor, papan kekunci dan tetikus'), look: t('Display cable on the active output, monitor powered and on the right input.', 'Kabel paparan pada output aktif, monitor dihidupkan dan pada input yang betul.'), at: { slot: 'monitor' } },
];

const AREA_OF: Partial<Record<FaultId, AreaId>> = {
  'no-cpu': 'cpu', 'cpu-loose': 'cpu', 'cpu-socket': 'cpu', 'cpu-firmware': 'cpu', 'no-ram': 'memory', 'ram-unseated': 'memory', 'ram-generation': 'memory', 'ram-defective': 'memory', 'ram-slots': 'memory', 'ram-single': 'memory', 'ram-unstable': 'memory',
  'no-graphics': 'graphics', 'gpu-unseated': 'graphics', 'gpu-power': 'graphics', 'gpu-unsecured': 'graphics', 'display-port': 'desk', 'display-cable': 'desk', 'monitor-input': 'desk', 'monitor-power': 'desk', 'no-keyboard': 'desk',
  'no-storage': 'storage', 'no-os': 'storage', 'sata-data': 'storage', 'sata-power': 'storage', 'sata-disabled': 'storage', 'm2-protocol': 'storage', 'm2-unseated': 'storage', 'storage-intermittent': 'storage', 'boot-order': 'storage',
  'no-cooler': 'cooling', 'cooler-loose': 'cooling', 'cooler-film': 'cooling', 'no-paste': 'cooling', 'paste-amount': 'cooling', 'paste-uneven': 'cooling', 'cooler-uneven': 'cooling', 'cpu-fan': 'cooling', pump: 'cooling', airflow: 'cooling', dust: 'cooling', 'fan-hub': 'cooling',
  'fp-power': 'panel', 'fp-power-wrong': 'panel', 'led-reversed': 'panel', 'front-usb': 'panel', 'front-audio': 'panel',
};
export const areaOf = (id: FaultId): AreaId => AREA_OF[id] ?? 'power';

export interface Advice { id: string; text: L }
export interface Inspection {
  /** Stops the computer or could damage it. */
  critical: DiagnosticFault[];
  /** It starts, but something works worse than it should. */
  warnings: DiagnosticFault[];
  /** Small things that can wait. */
  optional: DiagnosticFault[];
  /** Nothing is wrong. These would make a good build better. */
  advice: Advice[];
}

/** Sorts everything a check would find by how much it matters. */
export function inspectBuild(b: BuildConfiguration): Inspection {
  // An empty drive is normal on a new computer, and the supply should be off while you look inside. Neither is a mistake.
  const all = diagnose(b).filter((f) => f.id !== 'no-os' && f.id !== 'psu-switch');
  const advice: Advice[] = b.psuSwitch ? [] : [{ id: 'switch', text: t('The power supply is still off, as it should be while you look inside. Switch it on last.', 'Bekalan kuasa masih dimatikan, seperti sepatutnya semasa anda memeriksa di dalam. Hidupkan paling akhir.') }]; const mem = memoryOf(b); const mb = part(b, 'motherboard', 'motherboard');
  const rated = mem.working.length ? Math.min(...mem.working.map((s) => { const r = getPart(b.slots[s]!.id); return r.category === 'ram' ? r.mts : 0; })) : 0;
  if (mb && rated > mem.mts && rated <= mb.maxMts) advice.push({ id: 'profile', text: t(`Memory runs at ${mem.mts} MT/s. After the first start, turn on the XMP or EXPO profile in the BIOS to reach ${rated}.`, `Memori berjalan pada ${mem.mts} MT/s. Selepas permulaan pertama, hidupkan profil XMP atau EXPO dalam BIOS untuk mencapai ${rated}.`) });
  if (b.boardInCase && cableScore(b).score < 80) advice.push({ id: 'cables', text: t(`Cable management scores ${cableScore(b).score} of 100. Route the loose cables behind the tray.`, `Pengurusan kabel mendapat ${cableScore(b).score} daripada 100. Susun kabel longgar di belakang dulang.`) });
  if (b.slots.case && !b.sidePanel) advice.push({ id: 'panel', text: t('The side panel is off. The case fans work best with it closed.', 'Panel sisi terbuka. Kipas casis berfungsi paling baik apabila ia ditutup.') });
  if (mb && !isOn(b, 'network')) advice.push({ id: 'network', text: t('No network cable. A wired connection helps when you install drivers.', 'Tiada kabel rangkaian. Sambungan berwayar membantu semasa memasang pemacu peranti.') });
  if (DIMMS.filter((s) => b.slots[s]).length === 4) advice.push({ id: 'four', text: t('Four modules often need a lower memory speed to stay stable.', 'Empat modul selalunya memerlukan kelajuan memori lebih rendah untuk kekal stabil.') });
  return {
    critical: all.filter((f) => f.severity === 'blocking' || f.severity === 'safety'), warnings: all.filter((f) => f.severity === 'degraded'), optional: all.filter((f) => f.severity === 'minor'), advice,
  };
}
