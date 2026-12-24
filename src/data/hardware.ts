import type {
  CPU, Case, Category, Cooler, Fan, GPU, HardwareComponent, Motherboard, PSU, Peripheral, RAM, Storage,
} from '@/sim/types';

/*
 * Product names are fictional. Sockets, memory generations, connectors, form factors and clearances
 * follow the public standards they name, so the rules users learn here transfer to real parts.
 * Power and score figures are representative values for the simulation, not measurements.
 */

export const cpus: CPU[] = [
  { category: 'cpu', id: 'kestrel-5-560g', name: 'Kestrel 5 560G', tier: 'entry', year: 2021, size: { l: 40, w: 40, h: 6 }, socket: 'AM4', package: 'PGA', architecture: 'x86-64, 7 nm', cores: 6, threads: 12, boostGHz: 4.4, memory: [{ gen: 'DDR4', mts: 3200 }], igpu: true, baseW: 65, peakW: 88, score: 52 },
  { category: 'cpu', id: 'kestrel-7-580x', name: 'Kestrel 7 580X', tier: 'mid', year: 2020, size: { l: 40, w: 40, h: 6 }, socket: 'AM4', package: 'PGA', architecture: 'x86-64, 7 nm', cores: 8, threads: 16, boostGHz: 4.7, memory: [{ gen: 'DDR4', mts: 3200 }], igpu: false, baseW: 105, peakW: 142, score: 66 },
  { category: 'cpu', id: 'kestrel-5-760', name: 'Kestrel 5 760', tier: 'mid', year: 2023, size: { l: 40, w: 40, h: 5 }, socket: 'AM5', package: 'LGA', architecture: 'x86-64, 5 nm', cores: 6, threads: 12, boostGHz: 5.1, memory: [{ gen: 'DDR5', mts: 5200 }], igpu: true, baseW: 65, peakW: 88, score: 76 },
  { category: 'cpu', id: 'kestrel-9-990x', name: 'Kestrel 9 990X', tier: 'high', year: 2024, size: { l: 40, w: 40, h: 5 }, socket: 'AM5', package: 'LGA', architecture: 'x86-64, 4 nm', cores: 16, threads: 32, boostGHz: 5.7, memory: [{ gen: 'DDR5', mts: 5600 }], igpu: true, baseW: 170, peakW: 230, score: 100 },
  { category: 'cpu', id: 'meridian-i3-121f', name: 'Meridian i3 121F', tier: 'entry', year: 2022, size: { l: 45, w: 37.5, h: 5 }, socket: 'LGA1700', package: 'LGA', architecture: 'x86-64, 10 nm class', cores: 4, threads: 8, boostGHz: 4.3, memory: [{ gen: 'DDR4', mts: 3200 }, { gen: 'DDR5', mts: 4800 }], igpu: false, baseW: 58, peakW: 89, score: 48 },
  { category: 'cpu', id: 'meridian-i5-136k', name: 'Meridian i5 136K', tier: 'mid', year: 2022, size: { l: 45, w: 37.5, h: 5 }, socket: 'LGA1700', package: 'LGA', architecture: 'x86-64, 10 nm class', cores: 14, threads: 20, boostGHz: 5.1, memory: [{ gen: 'DDR4', mts: 3200 }, { gen: 'DDR5', mts: 5600 }], igpu: true, baseW: 125, peakW: 181, score: 86 },
  { category: 'cpu', id: 'meridian-i9-149k', name: 'Meridian i9 149K', tier: 'high', year: 2023, size: { l: 45, w: 37.5, h: 5 }, socket: 'LGA1700', package: 'LGA', architecture: 'x86-64, 10 nm class', cores: 24, threads: 32, boostGHz: 6.0, memory: [{ gen: 'DDR4', mts: 3200 }, { gen: 'DDR5', mts: 5600 }], igpu: true, baseW: 125, peakW: 253, score: 98 },
  { category: 'cpu', id: 'meridian-u5-245', name: 'Meridian Core 5 245', tier: 'mid', year: 2024, size: { l: 45, w: 37.5, h: 5 }, socket: 'LGA1851', package: 'LGA', architecture: 'x86-64, 3 nm class', cores: 14, threads: 14, boostGHz: 5.2, memory: [{ gen: 'DDR5', mts: 6400 }], igpu: true, baseW: 125, peakW: 159, score: 88 },
];

const nvme = (pcieGen: number) => ({ protocols: ['nvme' as const], pcieGen, lengths: [2242, 2260, 2280] });

export const motherboards: Motherboard[] = [
  { category: 'motherboard', id: 'aurora-b650', name: 'Aurora B650 Studio', tier: 'mid', year: 2022, size: { l: 305, w: 244, h: 40 }, socket: 'AM5', chipset: 'B650', form: 'ATX', memory: 'DDR5', maxMts: 6400, dimms: 4, m2: [nvme(5), nvme(4)], sataPorts: 4, maxRamGb: 128, eps: 1, pcie: [{ gen: 4, lanes: 16 }, { gen: 4, lanes: 4 }], shipsWithFirmware: 2, latestFirmware: 3, firmwareFor: { 'kestrel-9-990x': 3 }, displayOutputs: ['HDMI', 'DP'], usbC: true, profile: { debug: 'leds', speaker: false, fansOnCpuFail: 'spin', onNoGraphics: 'halt', memoryTrainingMs: 1800, standbyLed: true, biosName: 'Aurora UEFI' } },
  { category: 'motherboard', id: 'aurora-b450m', name: 'Aurora B450M Core', tier: 'entry', year: 2018, size: { l: 244, w: 244, h: 40 }, socket: 'AM4', chipset: 'B450', form: 'mATX', memory: 'DDR4', maxMts: 3600, dimms: 4, m2: [{ protocols: ['nvme', 'sata'], pcieGen: 3, lengths: [2242, 2260, 2280] }], sataPorts: 6, maxRamGb: 64, eps: 1, pcie: [{ gen: 3, lanes: 16 }], shipsWithFirmware: 2, latestFirmware: 3, firmwareFor: { 'kestrel-7-580x': 3, 'kestrel-5-560g': 2 }, displayOutputs: ['HDMI'], usbC: false, profile: { debug: 'none', speaker: true, fansOnCpuFail: 'spin', onNoGraphics: 'halt', memoryTrainingMs: 600, standbyLed: false, biosName: 'Aurora UEFI' } },
  { category: 'motherboard', id: 'summit-b760', name: 'Summit B760 Pro D4', tier: 'mid', year: 2023, size: { l: 305, w: 244, h: 40 }, socket: 'LGA1700', chipset: 'B760', form: 'ATX', memory: 'DDR4', maxMts: 3600, dimms: 4, m2: [nvme(4), { protocols: ['nvme', 'sata'], pcieGen: 4, lengths: [2242, 2260, 2280] }], sataPorts: 4, maxRamGb: 128, eps: 1, pcie: [{ gen: 5, lanes: 16 }, { gen: 3, lanes: 4 }], shipsWithFirmware: 2, latestFirmware: 3, firmwareFor: { 'meridian-i9-149k': 3 }, displayOutputs: ['HDMI', 'DP'], usbC: true, profile: { debug: 'leds', speaker: false, fansOnCpuFail: 'twitch', onNoGraphics: 'halt', memoryTrainingMs: 700, standbyLed: true, biosName: 'Summit Setup' } },
  { category: 'motherboard', id: 'summit-z790', name: 'Summit Z790 Apex', tier: 'high', year: 2022, size: { l: 305, w: 244, h: 40 }, socket: 'LGA1700', chipset: 'Z790', form: 'ATX', memory: 'DDR5', maxMts: 7800, dimms: 4, m2: [nvme(5), nvme(4)], sataPorts: 6, maxRamGb: 192, eps: 2, pcie: [{ gen: 5, lanes: 16 }, { gen: 4, lanes: 4 }], shipsWithFirmware: 2, latestFirmware: 3, firmwareFor: { 'meridian-i9-149k': 3 }, displayOutputs: ['HDMI', 'DP'], usbC: true, profile: { debug: 'leds+code', speaker: false, fansOnCpuFail: 'spin', onNoGraphics: 'continue', memoryTrainingMs: 1500, standbyLed: true, biosName: 'Summit Setup' } },
  { category: 'motherboard', id: 'summit-h610m', name: 'Summit H610M Base', tier: 'entry', year: 2022, size: { l: 244, w: 226, h: 38 }, socket: 'LGA1700', chipset: 'H610', form: 'mATX', memory: 'DDR4', maxMts: 3200, dimms: 2, m2: [{ protocols: ['nvme'], pcieGen: 3, lengths: [2280] }], sataPorts: 4, maxRamGb: 64, eps: 1, pcie: [{ gen: 4, lanes: 16 }], shipsWithFirmware: 1, latestFirmware: 3, firmwareFor: { 'meridian-i5-136k': 2, 'meridian-i9-149k': 3 }, displayOutputs: ['HDMI'], usbC: false, profile: { debug: 'none', speaker: false, fansOnCpuFail: 'twitch', onNoGraphics: 'continue', memoryTrainingMs: 500, standbyLed: false, biosName: 'Summit Setup' } },
  { category: 'motherboard', id: 'nova-z890', name: 'Nova Z890 Frame', tier: 'high', year: 2024, size: { l: 305, w: 244, h: 40 }, socket: 'LGA1851', chipset: 'Z890', form: 'ATX', memory: 'DDR5', maxMts: 8000, dimms: 4, m2: [nvme(5), nvme(4)], sataPorts: 4, maxRamGb: 256, eps: 2, pcie: [{ gen: 5, lanes: 16 }, { gen: 4, lanes: 4 }], shipsWithFirmware: 1, latestFirmware: 2, firmwareFor: {}, displayOutputs: ['HDMI', 'DP'], usbC: true, profile: { debug: 'leds+code', speaker: false, fansOnCpuFail: 'spin', onNoGraphics: 'halt', memoryTrainingMs: 1600, standbyLed: true, biosName: 'Nova UEFI' } },
  { category: 'motherboard', id: 'aurora-b650i', name: 'Aurora B650I Compact', tier: 'mid', year: 2023, size: { l: 170, w: 170, h: 40 }, socket: 'AM5', chipset: 'B650', form: 'ITX', memory: 'DDR5', maxMts: 6400, dimms: 2, m2: [nvme(4)], sataPorts: 2, maxRamGb: 96, eps: 1, pcie: [{ gen: 4, lanes: 16 }], shipsWithFirmware: 2, latestFirmware: 3, firmwareFor: { 'kestrel-9-990x': 3 }, displayOutputs: ['HDMI', 'DP'], usbC: true, profile: { debug: 'leds', speaker: false, fansOnCpuFail: 'spin', onNoGraphics: 'halt', memoryTrainingMs: 1800, standbyLed: false, biosName: 'Aurora UEFI' } },
];

const dimm = { l: 133, w: 7, h: 34 };
export const rams: RAM[] = [
  { category: 'ram', id: 'ddr4-8-3200', name: 'Slate DDR4-3200 8 GB', tier: 'entry', year: 2019, size: { ...dimm, h: 31 }, gen: 'DDR4', gb: 8, mts: 3200, cl: 16 },
  { category: 'ram', id: 'ddr4-16-3600', name: 'Slate DDR4-3600 16 GB', tier: 'mid', year: 2020, size: dimm, gen: 'DDR4', gb: 16, mts: 3600, cl: 18 },
  { category: 'ram', id: 'ddr5-16-5600', name: 'Slate DDR5-5600 16 GB', tier: 'mid', year: 2022, size: dimm, gen: 'DDR5', gb: 16, mts: 5600, cl: 36 },
  { category: 'ram', id: 'ddr5-32-6000', name: 'Slate DDR5-6000 32 GB', tier: 'high', year: 2023, size: { ...dimm, h: 40 }, gen: 'DDR5', gb: 32, mts: 6000, cl: 30 },
  { category: 'ram', id: 'ddr5-16-7600', name: 'Slate X DDR5-7600 16 GB', tier: 'high', year: 2023, size: { ...dimm, h: 44 }, gen: 'DDR5', gb: 16, mts: 7600, cl: 38 },
];

export const gpus: GPU[] = [
  { category: 'gpu', id: 'vantage-g3', name: 'Vantage G3 4 GB', tier: 'entry', year: 2019, size: { l: 172, w: 111, h: 38 }, slots: 2, peakW: 75, power: { type: 'none', count: 0 }, vramGb: 4, outputs: ['HDMI', 'DP'], recommendedPsuW: 300, score: 28 },
  { category: 'gpu', id: 'vantage-g5', name: 'Vantage G5 8 GB', tier: 'mid', year: 2023, size: { l: 245, w: 120, h: 42 }, slots: 2, peakW: 115, power: { type: '8-pin', count: 1 }, vramGb: 8, outputs: ['HDMI', 'DP'], recommendedPsuW: 550, score: 58 },
  { category: 'gpu', id: 'vantage-g7', name: 'Vantage G7 12 GB', tier: 'mid', year: 2024, size: { l: 300, w: 125, h: 50 }, slots: 2.5, peakW: 220, power: { type: '8-pin', count: 2 }, vramGb: 12, outputs: ['HDMI', 'DP'], recommendedPsuW: 650, score: 78 },
  { category: 'gpu', id: 'vantage-g9', name: 'Vantage G9 24 GB', tier: 'high', year: 2024, size: { l: 348, w: 140, h: 68 }, slots: 3.5, peakW: 430, power: { type: '12V-2x6', count: 1 }, vramGb: 24, outputs: ['HDMI', 'DP'], recommendedPsuW: 850, score: 100 },
];

const m2 = { l: 80, w: 22, h: 3 };
export const storages: Storage[] = [
  { category: 'storage', id: 'nvme-1tb', name: 'Flint NVMe 1 TB', tier: 'mid', year: 2022, size: m2, form: 'M.2', protocol: 'nvme', pcieGen: 4, gb: 1000, readMBs: 7000, needsHeatsink: true },
  { category: 'storage', id: 'nvme-2tb', name: 'Flint NVMe Gen5 2 TB', tier: 'high', year: 2024, size: m2, form: 'M.2', protocol: 'nvme', pcieGen: 5, gb: 2000, readMBs: 12000, needsHeatsink: true },
  { category: 'storage', id: 'm2-sata-500', name: 'Flint M.2 SATA 500 GB', tier: 'entry', year: 2019, size: m2, form: 'M.2', protocol: 'sata', gb: 500, readMBs: 550, needsHeatsink: false },
  { category: 'storage', id: 'ssd-500', name: 'Flint SATA SSD 500 GB', tier: 'entry', year: 2020, size: { l: 100, w: 70, h: 7 }, form: '2.5', protocol: 'sata', gb: 500, readMBs: 550, needsHeatsink: false },
  { category: 'storage', id: 'hdd-4tb', name: 'Basalt HDD 4 TB', tier: 'entry', year: 2019, size: { l: 147, w: 102, h: 26 }, form: '3.5', protocol: 'sata', gb: 4000, readMBs: 180, needsHeatsink: false },
];

export const psus: PSU[] = [
  { category: 'psu', id: 'volt-350', name: 'Volt 350 W', tier: 'entry', year: 2018, size: { l: 140, w: 150, h: 86 }, watts: 350, form: 'ATX', efficiency: '80 PLUS', modular: 'none', eps: 1, pcie8: 1, pcie12v: 0, sata: 3, cableFamily: 'fixed' },
  { category: 'psu', id: 'volt-650', name: 'Volt 650 W Gold', tier: 'mid', year: 2021, size: { l: 140, w: 150, h: 86 }, watts: 650, form: 'ATX', efficiency: '80 PLUS Gold', modular: 'full', eps: 1, pcie8: 2, pcie12v: 0, sata: 6, cableFamily: 'volt-m1' },
  { category: 'psu', id: 'volt-850', name: 'Volt 850 W Gold ATX 3.1', tier: 'high', year: 2024, size: { l: 150, w: 150, h: 86 }, watts: 850, form: 'ATX', efficiency: '80 PLUS Gold', modular: 'full', eps: 2, pcie8: 3, pcie12v: 1, sata: 8, cableFamily: 'volt-m2' },
  { category: 'psu', id: 'volt-1200', name: 'Volt 1200 W Platinum', tier: 'high', year: 2024, size: { l: 180, w: 150, h: 86 }, watts: 1200, form: 'ATX', efficiency: '80 PLUS Platinum', modular: 'full', eps: 2, pcie8: 6, pcie12v: 1, sata: 12, cableFamily: 'volt-m2' },
  { category: 'psu', id: 'volt-sfx-600', name: 'Volt SFX 600 W Gold', tier: 'mid', year: 2022, size: { l: 100, w: 125, h: 64 }, watts: 600, form: 'SFX', efficiency: '80 PLUS Gold', modular: 'full', eps: 1, pcie8: 2, pcie12v: 0, sata: 4, cableFamily: 'volt-s1' },
];

export const coolers: Cooler[] = [
  { category: 'cooler', id: 'breeze-stock-am', name: 'Breeze Stock AM', tier: 'entry', year: 2018, size: { l: 104, w: 104, h: 54 }, type: 'stock', sockets: ['AM4', 'AM5'], heightMm: 54, ratedW: 90, preAppliedPaste: true },
  { category: 'cooler', id: 'breeze-stock-lga', name: 'Breeze Stock LGA', tier: 'entry', year: 2022, size: { l: 100, w: 100, h: 47 }, type: 'stock', sockets: ['LGA1700', 'LGA1851'], heightMm: 47, ratedW: 90, preAppliedPaste: true },
  { category: 'cooler', id: 'breeze-tower-120', name: 'Breeze Tower 120', tier: 'mid', year: 2021, size: { l: 125, w: 75, h: 158 }, type: 'tower', sockets: ['AM4', 'AM5', 'LGA1200', 'LGA1700', 'LGA1851'], heightMm: 158, ratedW: 180, ramClearanceMm: 48, preAppliedPaste: false },
  { category: 'cooler', id: 'breeze-twin-140', name: 'Breeze Twin Tower', tier: 'high', year: 2023, size: { l: 150, w: 132, h: 164 }, type: 'tower', twin: true, sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1851'], heightMm: 164, ratedW: 250, ramClearanceMm: 40, preAppliedPaste: false },
  { category: 'cooler', id: 'breeze-legacy', name: 'Breeze Tower 92 (LGA1200)', tier: 'entry', year: 2019, size: { l: 95, w: 70, h: 135 }, type: 'tower', sockets: ['LGA1200'], heightMm: 135, ratedW: 120, preAppliedPaste: false },
  { category: 'cooler', id: 'breeze-aio-240', name: 'Breeze Liquid 240', tier: 'mid', year: 2023, size: { l: 277, w: 120, h: 27 }, type: 'aio', sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1851'], heightMm: 55, radiatorMm: 240, ratedW: 240, preAppliedPaste: true },
  { category: 'cooler', id: 'breeze-aio-360', name: 'Breeze Liquid 360', tier: 'high', year: 2024, size: { l: 397, w: 120, h: 27 }, type: 'aio', sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1851'], heightMm: 55, radiatorMm: 360, ratedW: 320, preAppliedPaste: false },
];

export const cases: Case[] = [
  { category: 'case', id: 'frame-mid', name: 'Frame Mid Tower', tier: 'mid', year: 2023, size: { l: 460, w: 220, h: 490 }, boards: ['ATX', 'mATX', 'ITX'], maxGpuMm: 360, maxGpuSlots: 4, maxCoolerMm: 170, psu: ['ATX', 'SFX'], maxPsuMm: 200, radiators: [240, 360], bays35: 1, bays25: 1 },
  { category: 'case', id: 'frame-micro', name: 'Frame Micro', tier: 'entry', year: 2021, size: { l: 400, w: 205, h: 420 }, boards: ['mATX', 'ITX'], maxGpuMm: 290, maxCoolerMm: 150, psu: ['ATX', 'SFX'], maxPsuMm: 160, radiators: [240], bays35: 1, bays25: 1 },
  { category: 'case', id: 'frame-mini', name: 'Frame Mini ITX', tier: 'high', year: 2023, size: { l: 370, w: 190, h: 330 }, boards: ['ITX'], maxGpuMm: 260, maxGpuSlots: 2.5, maxCoolerMm: 75, psu: ['SFX'], maxPsuMm: 130, radiators: [], bays35: 0, bays25: 1 },
];

export const fans: Fan[] = [
  { category: 'fan', id: 'breeze-fan-120', name: 'Breeze Fan 120 PWM', tier: 'mid', year: 2022, size: { l: 120, w: 120, h: 25 }, rpm: 1500 },
];

export const peripherals: Peripheral[] = [
  { category: 'peripheral', id: 'monitor-27', name: 'Pane 27 Monitor', tier: 'mid', year: 2023, size: { l: 610, w: 200, h: 450 }, kind: 'monitor', inputs: ['DP', 'HDMI'] },
  { category: 'peripheral', id: 'keyboard-tkl', name: 'Tactile TKL Keyboard', tier: 'mid', year: 2022, size: { l: 360, w: 135, h: 35 }, kind: 'keyboard' },
  { category: 'peripheral', id: 'mouse-wired', name: 'Glide Mouse', tier: 'entry', year: 2022, size: { l: 120, w: 62, h: 38 }, kind: 'mouse' },
];

export const allHardware: HardwareComponent[] = [
  ...cpus, ...motherboards, ...rams, ...gpus, ...storages, ...psus, ...coolers, ...cases, ...fans, ...peripherals,
];

const index = new Map(allHardware.map((c) => [c.id, c]));

export function getPart(id: string): HardwareComponent {
  const part = index.get(id);
  if (!part) throw new Error(`Unknown hardware id: ${id}`);
  return part;
}

export function findPart<C extends Category>(id: string | undefined, category: C): Extract<HardwareComponent, { category: C }> | undefined {
  const part = id ? index.get(id) : undefined;
  return part?.category === category ? (part as Extract<HardwareComponent, { category: C }>) : undefined;
}

export const byCategory = (category: Category) => allHardware.filter((c) => c.category === category);
