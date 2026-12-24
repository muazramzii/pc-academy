import type { Action, ActionResult } from './assembly';

export type Sound = 'select' | 'pick' | 'place' | 'lift' | 'latch' | 'ram' | 'gpu' | 'pcie' | 'screw' | 'tight' | 'plug' | 'unplug' | 'cable' | 'panel' | 'soft' | 'switch' | 'power' | 'warn' | 'error' | 'complete';

/** The sound that belongs to an action. It depends on what really happened, so a refused action never sounds like a success. */
export function soundOf(a: Action, r: Pick<ActionResult, 'ok' | 'code' | 'build'>): Sound {
  if (!r.ok) return 'error';
  if (r.code === 'warning') return 'warn';
  switch (a.type) {
    case 'install': return a.slot === 'pcie1' ? 'gpu' : 'place';
    case 'secure': case 'unsecure': return a.slot === 'cpu' ? 'latch' : a.slot.startsWith('dimm') ? 'ram' : a.slot === 'pcie1' ? 'pcie' : a.type === 'secure' ? 'tight' : 'screw';
    case 'tighten': return r.build.slots[a.slot]?.secured ? 'tight' : 'screw';
    case 'remove': return 'lift';
    case 'socket': return 'latch';
    case 'connect': case 'replaceCable': case 'originalCables': case 'fanHub': case 'usb': case 'displayCable': return 'plug';
    case 'disconnect': return 'unplug';
    case 'route': case 'anchor': case 'cableTies': return 'cable';
    case 'mount': case 'unmount': case 'sidePanel': case 'ioShield': case 'slotCovers': case 'm2Heatsink': case 'standoffs': return 'panel';
    case 'paste': case 'dab': case 'film': case 'clean': return 'soft';
    case 'psuSwitch': return 'switch';
    default: return 'select';
  }
}
