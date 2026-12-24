import type { BuildConfiguration, FaultId } from './types';

/**
 * Puts one fault into a working build. Missions, the fault lab and the mystery challenge all use this,
 * so every scenario goes through the same boot engine as a build the user made by hand.
 */
export function injectFault(b: BuildConfiguration, id: FaultId): BuildConfiguration {
  const n = structuredClone(b);
  const s = n.slots;
  const off = (...c: (keyof BuildConfiguration['cables'])[]) => c.forEach((x) => { n.cables[x] = 'off'; });
  switch (id) {
    case 'no-ac': off('ac'); break;
    case 'psu-switch': n.psuSwitch = false; break;
    case 'no-psu': delete s.psu; off('atx24', 'eps1', 'eps2', 'gpuPower', 'sataPower1', 'sataPower2', 'ac'); break;
    case 'psu-dead': n.hidden.push('psu-dead'); break;
    case 'atx24': off('atx24'); break;
    case 'fp-power': off('fpPower'); break;
    case 'fp-power-wrong': n.cables.fpPower = 'wrong'; break;
    case 'short-risk': n.standoffs = 'missing'; break;
    case 'foreign-cables': n.foreignCables = true; break;
    case 'no-cpu': delete s.cpu; delete s.cooler; off('cpuFan', 'pump'); n.socketOpen = true; break;
    case 'cpu-loose': if (s.cpu) s.cpu.secured = false; n.socketOpen = true; break;
    case 'cpu-firmware': n.firmware = 2; break;
    case 'eps': off('eps1', 'eps2'); break;
    case 'no-ram': delete s.dimm1; delete s.dimm2; delete s.dimm3; delete s.dimm4; break;
    case 'ram-unseated': for (const d of ['dimm2', 'dimm4'] as const) if (s[d]) { s[d].seated = false; s[d].secured = false; } break;
    case 'ram-defective': n.hidden.push('ram-defective'); break;
    case 'ram-slots': if (s.dimm4) { s.dimm1 = s.dimm4; delete s.dimm4; } break;
    case 'ram-single': delete s.dimm4; break;
    case 'ram-unstable': n.bios.memoryProfile = 'overclock'; break;
    case 'no-graphics': delete s.pcie1; off('gpuPower'); break;
    case 'gpu-unseated': if (s.pcie1) { s.pcie1.seated = false; s.pcie1.secured = false; } break;
    case 'gpu-unsecured': if (s.pcie1) s.pcie1.secured = false; break;
    case 'gpu-power': off('gpuPower'); break;
    case 'display-port': n.displayTo = n.displayTo === 'gpu' ? 'motherboard' : 'gpu'; break;
    case 'display-cable': off('display'); break;
    case 'monitor-input': n.monitorInput = n.displayCable === 'DP' ? 'HDMI' : 'DP'; break;
    case 'monitor-power': off('monitorPower'); break;
    case 'no-storage': for (const x of ['m2_1', 'm2_2', 'bay1', 'bay2'] as const) delete s[x]; off('sataData1', 'sataData2', 'sataPower1', 'sataPower2'); n.osOn = []; break;
    case 'no-os': n.osOn = []; break;
    case 'sata-data': off(s.bay1 ? 'sataData1' : 'sataData2'); break;
    case 'sata-power': off(s.bay1 ? 'sataPower1' : 'sataPower2'); break;
    case 'sata-disabled': n.bios.sataEnabled = false; break;
    case 'm2-protocol': if (s.m2_1) s.m2_1.id = 'm2-sata-500'; break;
    case 'm2-unseated': if (s.m2_1) s.m2_1.secured = false; break;
    case 'storage-intermittent': n.hidden.push('storage-intermittent'); break;
    case 'no-cooler': delete s.cooler; off('cpuFan', 'pump'); n.paste = 'none'; break;
    case 'cooler-loose': if (s.cooler) s.cooler.secured = false; break;
    case 'cooler-film': n.coolerFilm = true; break;
    case 'no-paste': n.paste = 'none'; break;
    case 'paste-amount': n.paste = 'little'; break;
    case 'paste-uneven': n.paste = 'uneven'; break;
    case 'cooler-uneven': n.unevenPressure = true; break;
    case 'board-loose': if (s.motherboard) s.motherboard.secured = false; break;
    case 'fan-hub': n.fanHub = true; off('hubPower'); break;
    case 'boot-order': n.bios.bootOrder = ['usb', 'm2_2', 'bay1', 'bay2', 'm2_1']; n.bios.bootFallback = false; n.usb = 'data'; break;
    case 'cpu-fan': off('cpuFan'); break;
    case 'pump': off('pump'); break;
    case 'airflow': off('fanFront1', 'fanFront2', 'fanRear', 'fanTop'); break;
    case 'dust': n.hidden.push('dust'); break;
    case 'cmos': n.cmosBattery = false; break;
    case 'led-reversed': n.cables.fpPowerLed = 'wrong'; break;
    case 'front-usb': off('usb3'); break;
    case 'front-audio': off('hdAudio'); break;
    case 'no-keyboard': off('keyboard'); break;
    case 'psu-vent': n.psuFanBlocked = true; break;
    case 'psu-loose': if (s.psu) s.psu.secured = false; break;
    default: throw new Error(`Fault "${id}" comes from the choice of parts and cannot be injected.`);
  }
  return n;
}
