import { findPart } from '@/data/hardware';
import { connectors } from './connectors';
import type { BuildConfiguration, CableId, InstallState, SlotId, StorageSlot } from './types';

export const DIMMS: SlotId[] = ['dimm1', 'dimm2', 'dimm3', 'dimm4'];
export const FAN_SLOTS = ['fanFront1', 'fanFront2', 'fanRear', 'fanTop'] as const;
export const STORAGE_SLOTS: StorageSlot[] = ['m2_1', 'm2_2', 'bay1', 'bay2'];

export const defaultBios = (): BuildConfiguration['bios'] => ({
  memoryProfile: 'auto', bootOrder: [...STORAGE_SLOTS, 'usb'], bootFallback: true, fanCurve: 'balanced', sataEnabled: true, clockOffsetMin: 0,
});

export function emptyBuild(): BuildConfiguration {
  return {
    slots: {}, cables: {}, routed: [], cableTies: false, anchors: [], channels: {},
    boardInCase: false, socketOpen: false, paste: 'none', pasteDab: null, turns: {}, unevenPressure: false, coolerFilm: true,
    standoffs: 'none', ioShield: false, slotCoversOpen: false, m2Heatsink: false, sidePanel: false,
    psuSwitch: false, psuFanBlocked: false, foreignCables: false,
    displayTo: 'gpu', displayCable: 'DP', monitorInput: 'DP',
    fanDirection: { fanFront1: 'intake', fanFront2: 'intake', fanRear: 'exhaust', fanTop: 'exhaust' },
    fanSpeed: { fanFront1: 1, fanFront2: 1, fanRear: 1, fanTop: 1 }, fanHub: false, usb: 'none',
    osOn: [], firmware: 0, bios: defaultBios(), cmosBattery: true, hidden: [],
  };
}

export interface ReadyOptions {
  cpu: string; motherboard: string; ram: string; cooler: string; gpu: string | null; psu: string; case: string;
  storage: Partial<Record<StorageSlot, string>>;
}

export const defaultParts: ReadyOptions = {
  cpu: 'kestrel-5-760', motherboard: 'aurora-b650', ram: 'ddr5-16-5600', cooler: 'breeze-tower-120',
  gpu: 'vantage-g5', psu: 'volt-650', case: 'frame-mid', storage: { m2_1: 'nvme-1tb' },
};

/** A complete, correctly assembled and bootable system. */
export function readyBuild(opts: Partial<ReadyOptions> = {}): BuildConfiguration {
  const o = { ...defaultParts, ...opts };
  const b = emptyBuild();
  const put = (slot: SlotId, id: string | null | undefined) => {
    if (id) b.slots[slot] = { id, seated: true, secured: true };
  };
  put('case', o.case); put('motherboard', o.motherboard); put('cpu', o.cpu); put('cooler', o.cooler);
  put('dimm2', o.ram); put('dimm4', o.ram); put('pcie1', o.gpu); put('psu', o.psu);
  put('fanFront1', 'breeze-fan-120'); put('fanFront2', 'breeze-fan-120'); put('fanRear', 'breeze-fan-120');
  put('monitor', 'monitor-27'); put('keyboard', 'keyboard-tkl'); put('mouse', 'mouse-wired');
  for (const [slot, id] of Object.entries(o.storage)) put(slot as SlotId, id);

  const mb = findPart(o.motherboard, 'motherboard')!;
  const cooler = findPart(o.cooler, 'cooler')!;
  const gpu = findPart(o.gpu ?? undefined, 'gpu');
  const psu = findPart(o.psu, 'psu')!;
  const on = (...ids: CableId[]) => ids.forEach((id) => { b.cables[id] = 'on'; });
  on('atx24', 'eps1', 'cpuFan', 'fanFront1', 'fanFront2', 'fanRear', 'fpPower', 'fpReset', 'fpPowerLed', 'fpHddLed',
    'usb3', 'hdAudio', 'ac', 'monitorPower', 'display', 'keyboard', 'mouse');
  if (mb.eps > 1 && psu.eps > 1) on('eps2');
  if (mb.usbC) on('usbC');
  if (cooler.type === 'aio') on('pump');
  if (gpu && gpu.power.type !== 'none') on('gpuPower');
  if (o.storage.bay1) on('sataData1', 'sataPower1');
  if (o.storage.bay2) on('sataData2', 'sataPower2');

  b.boardInCase = true; b.standoffs = 'correct'; b.ioShield = true; b.slotCoversOpen = !!gpu;
  b.paste = cooler.preAppliedPaste ? 'none' : 'good'; b.coolerFilm = false; b.m2Heatsink = true; b.psuSwitch = true;
  b.displayTo = gpu ? 'gpu' : 'motherboard';
  if (!gpu && !mb.displayOutputs.includes('DP')) { b.displayCable = 'HDMI'; b.monitorInput = 'HDMI'; }
  b.osOn = (Object.keys(o.storage) as StorageSlot[]).slice(0, 1);
  b.firmware = Math.max(mb.shipsWithFirmware, mb.firmwareFor[o.cpu] ?? 1);
  b.routed = connectors.filter((c) => c.inCase && b.cables[c.id] === 'on').map((c) => c.id);
  b.cableTies = true; b.anchors = [0, 1, 2, 3];
  return b;
}

export const part = <C extends Parameters<typeof findPart>[1]>(b: BuildConfiguration, slot: SlotId, category: C) =>
  findPart(b.slots[slot]?.id, category);

export const isOn = (b: BuildConfiguration, cable: CableId) => b.cables[cable] === 'on';

/** Memory slots that physically exist on the installed board. Two-slot boards have A2 and B2 only. */
export function dimmSlotsOf(b: BuildConfiguration): SlotId[] {
  const mb = part(b, 'motherboard', 'motherboard');
  if (!mb) return [];
  return mb.dimms === 4 ? DIMMS : ['dimm2', 'dimm4'];
}

export function effectivePaste(b: BuildConfiguration): BuildConfiguration['paste'] {
  const cooler = part(b, 'cooler', 'cooler');
  if (!cooler?.preAppliedPaste) return b.paste;
  return b.paste === 'none' ? 'good' : 'excess';
}

export function installStateOf(b: BuildConfiguration, slot: SlotId): InstallState {
  const s = b.slots[slot];
  if (!s) return 'available';
  if (!s.seated) return 'partial';
  if (slot === 'motherboard' && !b.boardInCase) return 'installed';
  return s.secured ? 'secured' : 'partial';
}

/** A case fan turns when it is fitted, connected and, on a hub, when the hub has power. */
export const fanRuns = (b: BuildConfiguration, slot: (typeof FAN_SLOTS)[number]) =>
  !!b.slots[slot] && isOn(b, slot) && (!b.fanHub || isOn(b, 'hubPower')) && b.fanSpeed[slot] > 0;

export const isLive = (b: BuildConfiguration) => b.cables.ac === 'on' && b.psuSwitch && !!b.slots.psu;
