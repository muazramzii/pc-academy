import { applyAction, type Action } from '@/sim/assembly';
import type { BuildConfiguration, FaultId } from '@/sim/types';

/** The actions a careful user would take to repair each fault, with the power supply already off. */
export function repairSteps(id: FaultId, b: BuildConfiguration): Action[] {
  const connect = (...c: string[]): Action[] => c.map((cable) => ({ type: 'connect', cable }) as Action);
  const swap = (slot: 'm2_1' | 'psu', part: string, extra: Action[] = []): Action[] => [{ type: 'remove', slot }, { type: 'install', slot, id: part }, { type: 'secure', slot }, ...extra];
  switch (id) {
    case 'no-ac': return connect('ac');
    case 'psu-switch': return [{ type: 'psuSwitch', on: true }];
    case 'atx24': return connect('atx24');
    case 'fp-power': return connect('fpPower');
    case 'fp-power-wrong': return [{ type: 'disconnect', cable: 'fpPower' }, ...connect('fpPower')];
    case 'ram-unseated': return [{ type: 'secure', slot: 'dimm2' }, { type: 'secure', slot: 'dimm4' }];
    case 'no-storage': return [{ type: 'install', slot: 'm2_1', id: 'nvme-1tb' }, { type: 'secure', slot: 'm2_1' }, { type: 'installOs', slot: 'm2_1' }];
    case 'display-port': return [{ type: 'disconnect', cable: 'display' }, { type: 'connect', cable: 'display', to: b.displayTo === 'gpu' ? 'motherboard' : 'gpu' } as Action];
    case 'display-cable': return [{ type: 'connect', cable: 'display', to: b.displayTo } as Action];
    case 'monitor-input': return [{ type: 'monitorInput', value: b.displayCable } as Action];
    case 'cpu-fan': return connect('cpuFan');
    case 'eps': return connect('eps1');
    case 'gpu-power': return connect('gpuPower');
    case 'sata-data': return connect('sataData1');
    case 'sata-power': return connect(b.slots.bay2 ? 'sataPower2' : 'sataPower1');
    case 'ram-slots': return [{ type: 'remove', slot: 'dimm1' }, { type: 'install', slot: 'dimm4', id: 'ddr5-16-5600' }, { type: 'secure', slot: 'dimm4' }];
    case 'm2-protocol': return swap('m2_1', 'nvme-1tb', [{ type: 'installOs', slot: 'm2_1' }]);
    case 'cooler-loose': return [{ type: 'secure', slot: 'cooler' }];
    case 'cooler-film': case 'no-paste': case 'paste-uneven': return [{ type: 'remove', slot: 'cooler' }, ...(b.coolerFilm ? [{ type: 'film' } as Action] : []), { type: 'paste', amount: 'none' }, { type: 'paste', amount: 'good' }, { type: 'install', slot: 'cooler', id: b.slots.cooler!.id }, { type: 'secure', slot: 'cooler' }, ...connect('cpuFan', ...(b.slots.cooler!.id.includes('aio') ? ['pump'] : []))];
    case 'cpu-firmware': return [{ type: 'psuSwitch', on: true }, { type: 'firmware' }, { type: 'psuSwitch', on: false }];
    case 'psu-weak': return swap('psu', 'volt-850', connect('atx24', 'eps1', 'eps2', 'gpuPower', 'ac'));
    case 'dust': return [{ type: 'clean' }];
    case 'airflow': return connect('fanFront1', 'fanFront2', 'fanRear');
    case 'ram-unstable': return [{ type: 'clearCmos' }];
    case 'pump': return connect('pump');
    case 'gpu-unseated': return [{ type: 'secure', slot: 'pcie1' }];
    case 'short-risk': return [{ type: 'remove', slot: 'pcie1' }, { type: 'unmount' }, { type: 'standoffs', value: 'correct' }, { type: 'mount' }, { type: 'secure', slot: 'motherboard' }, { type: 'install', slot: 'pcie1', id: 'vantage-g5' }, { type: 'secure', slot: 'pcie1' },
      ...Object.keys(b.cables).filter((c) => b.cables[c as 'ac'] === 'on').map((cable) => ({ type: 'connect', cable, ...(cable === 'display' ? { to: 'gpu' } : {}) }) as Action)];
    case 'storage-intermittent': return [{ type: 'replaceCable', cable: 'sataData1' }];
    case 'no-ram': return (['dimm2', 'dimm4'] as const).flatMap((slot): Action[] => [{ type: 'install', slot, id: 'ddr5-16-5600' }, { type: 'secure', slot }]);
    case 'ram-generation': return (['dimm2', 'dimm4'] as const).flatMap((slot): Action[] => [{ type: 'remove', slot }, { type: 'install', slot, id: 'ddr5-16-5600' }, { type: 'secure', slot }]);
    case 'monitor-power': return connect('monitorPower');
    case 'cooler-uneven': return [{ type: 'unsecure', slot: 'cooler' }, { type: 'secure', slot: 'cooler' }];
    case 'fan-hub': return connect('hubPower');
    case 'boot-order': return [{ type: 'usb', value: 'none' }, { type: 'bios', patch: { bootOrder: ['m2_1', 'm2_2', 'bay1', 'bay2', 'usb'] } }];
    case 'sata-disabled': return [{ type: 'bios', patch: { sataEnabled: true } }];
    default: throw new Error(`No repair steps for ${id}`);
  }
}

export function run(b: BuildConfiguration, steps: Action[]) {
  for (const a of steps) {
    const r = applyAction(b, a, { powered: false, strict: false });
    if (!r.ok && r.code !== 'nothing') throw new Error(`${JSON.stringify(a)}: ${r.message.en}`);
    b = r.build;
  }
  return b;
}
