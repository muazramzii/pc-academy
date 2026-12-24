import { FAN_SLOTS, fanRuns, isLive, isOn, part } from './build';
import { getAttachment } from './connectors';
import { benchTest } from './observe';
import type { BootReport, BuildConfiguration, L, SlotId, ThermalState } from './types';

const t = (en: string, ms: string): L => ({ en, ms });
const same = (v: string): L => ({ en: v, ms: v });

export type ToolId = 'power' | 'led' | 'post' | 'temps' | 'fans' | 'drives' | 'memory';
/** One measurement and what a healthy computer shows. The reader compares them. The tool never names a fault. */
export interface Reading { k: L; v: L; normal?: L }
export interface ToolState { b: BuildConfiguration; report: BootReport | null; settled: boolean; running: boolean; thermal: ThermalState }
export interface Tool { id: ToolId; name: L; about: L; read: (s: ToolState) => Reading[] | L }

const START = t('Start the computer first. There is nothing to read yet.', 'Hidupkan komputer dahulu. Belum ada bacaan.');
const alive = (s: ToolState) => s.running && s.settled;
const LED: Record<string, L> = { CPU: t('CPU light on', 'Lampu CPU menyala'), DRAM: t('DRAM light on', 'Lampu DRAM menyala'), VGA: t('VGA light on', 'Lampu VGA menyala'), BOOT: t('BOOT light on', 'Lampu BOOT menyala') };

export const TOOLS: Tool[] = [
  { id: 'power', name: t('Multimeter', 'Multimeter'), about: t('Voltages at the plugs, from outside the power supply', 'Voltan pada palam, dari luar bekalan kuasa'), read: ({ b, running }) => {
    const live = isLive(b) && !b.hidden.includes('psu-dead'); const board = live && isOn(b, 'atx24');
    return [
      { k: t('Mains at the power cord', 'Kuasa utama pada kord'), v: same(isOn(b, 'ac') ? '240 V' : '0 V'), normal: same('240 V') },
      { k: t('5 V standby at the supply plug', '5 V siap sedia pada palam bekalan'), v: same(live ? '5.0 V' : '0.0 V'), normal: same('5.0 V') },
      { k: t('5 V standby on the motherboard', '5 V siap sedia pada papan induk'), v: same(board ? '5.0 V' : '0.0 V'), normal: same('5.0 V') },
      { k: t('12 V at the CPU power plug', '12 V pada palam kuasa CPU'), v: same(running ? (isOn(b, 'eps1') ? '12.1 V' : '0.0 V') : '0.0 V'), normal: t('12 V while running', '12 V semasa berjalan') },
      { k: t('Signal on the power pins when the button is pressed', 'Isyarat pada pin kuasa apabila butang ditekan'), v: b.cables.fpPower === 'on' ? t('Short pulse', 'Denyut pendek') : t('No change', 'Tiada perubahan'), normal: t('Short pulse', 'Denyut pendek') },
    ];
  } },
  { id: 'led', name: t('Debug lights', 'Lampu nyahpepijat'), about: t('Four small lights on the motherboard that show where the self-test stopped', 'Empat lampu kecil pada papan induk yang menunjukkan tempat ujian kendiri berhenti'), read: ({ report, settled }) => {
    if (!report || !settled) return START;
    if (!report.ledsSupported) return t('This motherboard has no debug lights. Read the self-test status instead.', 'Papan induk ini tiada lampu nyahpepijat. Baca status ujian kendiri.');
    return [{ k: t('After the last start', 'Selepas permulaan terakhir'), v: report.led ? LED[report.led] ?? same(report.led) : t('All off', 'Semua padam'), normal: t('All off after start-up', 'Semua padam selepas permulaan') }];
  } },
  { id: 'post', name: t('Self-test reader', 'Pembaca ujian kendiri'), about: t('The last step the firmware reached, with its code and beeps', 'Langkah terakhir yang dicapai perisian tegar, dengan kod dan bunyi bip'), read: ({ report, settled }) => {
    if (!report || !settled) return START; const last = report.events.at(-1)!;
    return [
      { k: t('Last step', 'Langkah terakhir'), v: last.note },
      { k: t('Code', 'Kod'), v: report.code ? same(report.code) : t('None', 'Tiada'), normal: t('None, or AA', 'Tiada, atau AA') },
      { k: t('Beeps', 'Bunyi bip'), v: report.beep ? same(report.beep) : t('None', 'Tiada'), normal: t('One short, or none', 'Satu pendek, atau tiada') },
      { k: t('Processor found', 'Pemproses dikesan'), v: report.detected.cpu ? t('Yes', 'Ya') : t('No', 'Tidak'), normal: t('Yes', 'Ya') },
      { k: t('Memory found', 'Memori dikesan'), v: same(`${report.detected.ramGb} GB, ${report.detected.channels} ch`), normal: t('All of it, 2 channels', 'Semuanya, 2 saluran') },
      { k: t('Drives found', 'Pemacu dikesan'), v: report.detected.storage.length ? same(String(report.detected.storage.length)) : t('None', 'Tiada'), normal: t('Every drive that is fitted', 'Setiap pemacu yang dipasang') },
    ];
  } },
  { id: 'temps', name: t('Temperature monitor', 'Pemantau suhu'), about: t('What the sensors report now', 'Apa yang dilaporkan penderia sekarang'), read: (s) => (!alive(s) ? START : [
    { k: same('CPU'), v: same(`${Math.round(s.thermal.cpuC)} °C`), normal: t('30 to 50 °C at rest, below 90 °C under load', '30 hingga 50 °C semasa rehat, bawah 90 °C semasa beban') },
    ...(s.b.slots.pcie1 ? [{ k: t('Graphics', 'Grafik'), v: same(`${Math.round(s.thermal.gpuC)} °C`), normal: t('Below 85 °C under load', 'Bawah 85 °C semasa beban') }] : []),
    { k: t('Air inside the case', 'Udara di dalam casis'), v: same(`${Math.round(s.thermal.caseC)} °C`), normal: t('Less than 15 °C above the room', 'Kurang 15 °C lebih daripada bilik') },
  ]) },
  { id: 'fans', name: t('Fan speed monitor', 'Pemantau kelajuan kipas'), about: t('The speed of every fan that should turn', 'Kelajuan setiap kipas yang sepatutnya berpusing'), read: (s) => {
    if (!alive(s)) return START; const { b, thermal } = s; const aio = part(b, 'cooler', 'cooler')?.type === 'aio'; const turn = t('Above 0 rpm', 'Melebihi 0 rpm');
    return [
      { k: aio ? t('Radiator fans', 'Kipas radiator') : t('CPU fan', 'Kipas CPU'), v: same(`${thermal.cpuFanRpm} rpm`), normal: turn },
      ...(aio ? [{ k: t('Pump', 'Pam'), v: same(`${isOn(b, 'pump') ? 2700 : 0} rpm`), normal: t('About 2700 rpm', 'Kira-kira 2700 rpm') }] : []),
      ...FAN_SLOTS.filter((f) => b.slots[f]).map((f) => ({ k: getAttachment(f).label, v: same(`${fanRuns(b, f) ? Math.round(1500 * b.fanSpeed[f] * 0.6) : 0} rpm`), normal: turn })),
    ];
  } },
  { id: 'drives', name: t('Drive health', 'Kesihatan pemacu'), about: t('Each drive read in the bench computer', 'Setiap pemacu dibaca dalam komputer ujian'), read: ({ b }) => {
    const list = (['m2_1', 'm2_2', 'bay1', 'bay2'] as SlotId[]).filter((s) => b.slots[s]);
    return list.length ? list.map((s) => ({ k: getAttachment(s).label, v: benchTest(b, s)!.result })) : t('There is no drive to read.', 'Tiada pemacu untuk dibaca.');
  } },
  { id: 'memory', name: t('Memory test', 'Ujian memori'), about: t('Each module tested in the bench computer', 'Setiap modul diuji dalam komputer ujian'), read: ({ b }) => {
    const list = (['dimm1', 'dimm2', 'dimm3', 'dimm4'] as SlotId[]).filter((s) => b.slots[s]);
    return list.length ? list.map((s) => ({ k: getAttachment(s).label, v: benchTest(b, s)!.result })) : t('There is no memory to test.', 'Tiada memori untuk diuji.');
  } },
];

/** A reading as one line for the notebook. */
export const asNote = (r: Reading[] | L): L => (Array.isArray(r) ? { en: r.map((q) => `${q.k.en}: ${q.v.en}`).join('. '), ms: r.map((q) => `${q.k.ms}: ${q.v.ms}`).join('. ') } : r);
