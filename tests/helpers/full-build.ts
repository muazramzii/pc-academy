import type { Action } from '@/sim/assembly';

const fit = (slot: string, id: string, extra: object = {}): Action[] => [{ type: 'install', slot, id, ...extra } as Action, { type: 'secure', slot } as Action];
const plug = (...cables: string[]): Action[] => cables.map((cable) => ({ type: 'connect', cable }) as Action);

/** A complete AM5 computer, one user action at a time, from an empty bench to a switched-on supply. */
export const fullBuild = (): Action[] => [
  { type: 'install', slot: 'case', id: 'frame-mid' } as Action, { type: 'sidePanel', on: false } as Action,
  { type: 'install', slot: 'motherboard', id: 'aurora-b650' } as Action,
  { type: 'socket', open: true } as Action, { type: 'install', slot: 'cpu', id: 'kestrel-5-760', turns: 0 } as Action, { type: 'secure', slot: 'cpu' } as Action,
  ...fit('dimm2', 'ddr5-16-5600', { turns: 0 }), ...fit('dimm4', 'ddr5-16-5600', { turns: 0 }),
  { type: 'm2Heatsink', on: false } as Action, ...fit('m2_1', 'nvme-1tb'), { type: 'm2Heatsink', on: true } as Action,
  { type: 'paste', amount: 'good' } as Action, { type: 'film' } as Action, ...fit('cooler', 'breeze-tower-120'), ...plug('cpuFan'),
  { type: 'standoffs', value: 'correct' } as Action, { type: 'ioShield' } as Action, { type: 'mount' } as Action, { type: 'secure', slot: 'motherboard' } as Action,
  ...fit('psu', 'volt-650'), ...plug('atx24', 'eps1'),
  { type: 'slotCovers' } as Action, ...fit('pcie1', 'vantage-g5'), ...plug('gpuPower'),
  ...fit('fanFront1', 'breeze-fan-120'), ...fit('fanFront2', 'breeze-fan-120'), ...fit('fanRear', 'breeze-fan-120'), ...plug('fanFront1', 'fanFront2', 'fanRear'),
  ...plug('fpPower', 'fpReset', 'fpPowerLed', 'fpHddLed', 'usb3', 'usbC', 'hdAudio'),
  { type: 'install', slot: 'monitor', id: 'monitor-27' } as Action, { type: 'install', slot: 'keyboard', id: 'keyboard-tkl' } as Action, { type: 'install', slot: 'mouse', id: 'mouse-wired' } as Action,
  { type: 'connect', cable: 'display', to: 'gpu' } as Action, ...plug('monitorPower', 'keyboard', 'mouse', 'ac'),
  { type: 'installOs', slot: 'm2_1' } as Action, { type: 'psuSwitch', on: true } as Action,
];
