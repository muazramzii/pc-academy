import { findPart } from '@/data/hardware';
import { DIMMS, FAN_SLOTS, STORAGE_SLOTS, effectivePaste, fanRuns, isOn, part } from './build';
import { estimatePeakWatts, partsFromBuild } from './compat';
import type {
  BootDevice, BootReport, BootState, BuildConfiguration, DebugLed, DetectedHardware, DiagnosticFault, FaultId, FaultSeverity, L, Outcome,
  SimulationEvent, SlotId, StorageSlot,
} from './types';

export interface BootOptions {
  /** Which attempt this is. An intermittent fault shows on odd attempts only. */
  attempt?: number;
  /** Run the controlled thermal lesson instead of refusing to start without a cooler. */
  allowNoCooler?: boolean;
  /** Start from this device now, without changing the saved boot order. */
  bootOnce?: BootDevice;
}

const t = (en: string, ms: string): L => ({ en, ms });

export function graphicsOf(b: BuildConfiguration) {
  const gpu = part(b, 'pcie1', 'gpu');
  const cpu = part(b, 'cpu', 'cpu');
  const mb = part(b, 'motherboard', 'motherboard');
  const slot = b.slots.pcie1;
  const powered = !!gpu && (gpu.power.type === 'none' || isOn(b, 'gpuPower'));
  const gpuOk = !!gpu && !!slot?.seated && powered;
  const igpuOk = !!cpu?.igpu && !!mb && mb.displayOutputs.length > 0;
  return { gpu, gpuOk, gpuPowered: powered, igpuOk, source: gpuOk ? ('gpu' as const) : igpuOk ? ('motherboard' as const) : null };
}

export function memoryOf(b: BuildConfiguration) {
  const mb = part(b, 'motherboard', 'motherboard');
  const installed = DIMMS.filter((s) => b.slots[s]);
  const working = installed.filter((s) => b.slots[s]!.seated && findPart(b.slots[s]!.id, 'ram')?.gen === mb?.memory);
  const mods = working.map((s) => findPart(b.slots[s]!.id, 'ram')!);
  const inA = working.some((s) => s === 'dimm1' || s === 'dimm2');
  const inB = working.some((s) => s === 'dimm3' || s === 'dimm4');
  const channels = (inA ? 1 : 0) + (inB ? 1 : 0);
  const rated = mods.length ? Math.min(...mods.map((m) => m.mts)) : 0;
  const base = mb?.memory === 'DDR5' ? 4800 : 2666;
  const p = b.bios.memoryProfile;
  const target = p === 'auto' ? Math.min(base, rated) : p === 'rated' ? rated : rated + 1000;
  const stable = p === 'auto' || (p === 'rated' && !!mb && target <= mb.maxMts);
  return { installed, working, channels, gb: mods.reduce((n, m) => n + m.gb, 0), mts: target, stable };
}

export function storageOf(b: BuildConfiguration, attempt = 2) {
  const mb = part(b, 'motherboard', 'motherboard');
  const seen: DetectedHardware['storage'] = [];
  for (const slot of STORAGE_SLOTS) {
    const s = b.slots[slot];
    const d = findPart(s?.id, 'storage');
    if (!s || !d) continue;
    let ok: boolean;
    if (slot === 'm2_1' || slot === 'm2_2') {
      ok = s.seated && s.secured && !!mb?.m2[slot === 'm2_1' ? 0 : 1]?.protocols.includes(d.protocol);
    } else {
      const n = slot === 'bay1' ? 1 : 2;
      ok = b.bios.sataEnabled && isOn(b, `sataData${n}` as const) && isOn(b, `sataPower${n}` as const);
      if (b.hidden.includes('storage-intermittent') && attempt % 2 === 1) ok = false;
    }
    if (ok) seen.push({ slot, id: s.id, os: b.osOn.includes(slot) });
  }
  return seen;
}

/** Devices in the order the firmware tries them, with what it finds on each. */
export interface BootCandidate { device: BootDevice; kind: 'os' | 'installer' | 'empty' }
export function bootDevices(b: BuildConfiguration, seen = storageOf(b)): BootCandidate[] {
  const all: BootDevice[] = [...b.bios.bootOrder, ...([...STORAGE_SLOTS, 'usb'] as BootDevice[]).filter((d) => !b.bios.bootOrder.includes(d))];
  return all.flatMap((device): BootCandidate[] => {
    if (device === 'usb') return b.usb === 'none' ? [] : [{ device, kind: b.usb === 'installer' ? ('installer' as const) : ('empty' as const) }];
    const d = seen.find((s) => s.slot === device);
    return d ? [{ device, kind: d.os ? ('os' as const) : ('empty' as const) }] : [];
  });
}
/** The device that starts, or null when nothing the firmware may try can start. */
export function pickBoot(b: BuildConfiguration, seen = storageOf(b), once?: BootDevice) {
  const all = bootDevices(b, seen); const list = once ? all.filter((d) => d.device === once) : all;
  const first = b.bios.bootFallback ? list.find((d) => d.kind !== 'empty') : list[0];
  return first && first.kind !== 'empty' ? first : null;
}

/** Every problem in the build, whether or not it stops the boot. Most serious first. */
export function diagnose(b: BuildConfiguration): DiagnosticFault[] {
  const out: DiagnosticFault[] = [];
  const add = (id: FaultId, severity: FaultSeverity, at: Partial<DiagnosticFault> = {}) => out.push({ id, severity, ...at });
  const mb = part(b, 'motherboard', 'motherboard');
  const cpu = part(b, 'cpu', 'cpu');
  const cooler = part(b, 'cooler', 'cooler');
  const psu = part(b, 'psu', 'psu');
  const cable = (id: keyof BuildConfiguration['cables']) => b.cables[id] ?? 'off';

  if (b.boardInCase && b.standoffs !== 'correct') add('short-risk', 'safety', { slot: 'motherboard' });
  if (b.foreignCables) add('foreign-cables', 'safety', { slot: 'psu' });

  if (!psu) add('no-psu', 'blocking', { slot: 'psu' });
  else {
    if (cable('ac') !== 'on') add('no-ac', 'blocking', { cable: 'ac' });
    if (!b.psuSwitch) add('psu-switch', 'blocking', { slot: 'psu' });
    if (b.hidden.includes('psu-dead')) add('psu-dead', 'blocking', { slot: 'psu' });
    if (!b.slots.psu!.secured) add('psu-loose', 'minor', { slot: 'psu' });
    if (b.psuFanBlocked) add('psu-vent', 'minor', { slot: 'psu' });
  }
  if (!mb) { add('no-motherboard', 'blocking', { slot: 'motherboard' }); return out; }
  if (!b.boardInCase) add('no-case', 'blocking', { slot: 'motherboard' });
  if (b.boardInCase && !b.slots.motherboard!.secured) add('board-loose', 'minor', { slot: 'motherboard' });
  if (cable('atx24') !== 'on') add('atx24', 'blocking', { cable: 'atx24' });
  if (cable('fpPower') === 'wrong') add('fp-power-wrong', 'blocking', { cable: 'fpPower' });
  else if (cable('fpPower') !== 'on') add('fp-power', 'blocking', { cable: 'fpPower' });

  if (!cpu) add('no-cpu', 'blocking', { slot: 'cpu' });
  else {
    if (cpu.socket !== mb.socket) add('cpu-socket', 'blocking', { slot: 'cpu' });
    if (!b.slots.cpu!.secured) add('cpu-loose', 'blocking', { slot: 'cpu' });
    if (b.firmware < (mb.firmwareFor[cpu.id] ?? 1)) add('cpu-firmware', 'blocking', { slot: 'motherboard' });
  }
  if (cable('eps1') === 'wrong') add('eps-wrong', 'safety', { cable: 'eps1' });
  else if (cable('eps1') !== 'on') add('eps', 'blocking', { cable: 'eps1' });

  if (cpu) {
    if (!cooler) add('no-cooler', 'safety', { slot: 'cooler' });
    else {
      if (!b.slots.cooler!.secured) add('cooler-loose', 'degraded', { slot: 'cooler' });
      else if (b.unevenPressure) add('cooler-uneven', 'degraded', { slot: 'cooler' });
      if (b.coolerFilm) add('cooler-film', 'degraded', { slot: 'cooler' });
      const paste = effectivePaste(b);
      if (paste === 'none') add('no-paste', 'degraded', { slot: 'cooler' });
      else if (paste === 'uneven') add('paste-uneven', 'minor', { slot: 'cooler' });
      else if (paste !== 'good') add('paste-amount', 'minor', { slot: 'cooler' });
      if (cable('cpuFan') !== 'on') add('cpu-fan', 'degraded', { cable: 'cpuFan' });
      if (cooler.type === 'aio' && cable('pump') !== 'on') add('pump', 'degraded', { cable: 'pump' });
    }
  }

  const mem = memoryOf(b);
  const bad = mem.installed.find((s) => findPart(b.slots[s]!.id, 'ram')?.gen !== mb.memory);
  const loose = mem.installed.find((s) => !b.slots[s]!.seated);
  if (!mem.installed.length) add('no-ram', 'blocking', { slot: 'dimm2' });
  else {
    if (bad) add('ram-generation', 'blocking', { slot: bad });
    if (loose) add('ram-unseated', mem.working.length ? 'degraded' : 'blocking', { slot: loose });
    if (b.hidden.includes('ram-defective')) add('ram-defective', 'blocking', { slot: mem.installed[0] });
    if (mem.working.length && !mem.stable) add('ram-unstable', 'blocking', { slot: mem.working[0] });
    if (mem.working.length === 2 && mem.channels === 1) add('ram-slots', 'degraded', { slot: mem.working[0] });
    else if (mem.working.length === 1 && !loose) add('ram-single', 'minor', { slot: mem.working[0] });
  }

  const g = graphicsOf(b);
  if (g.gpu) {
    const sev: FaultSeverity = g.igpuOk && b.displayTo === 'motherboard' ? 'degraded' : 'blocking';
    if (!b.slots.pcie1!.seated) add('gpu-unseated', sev, { slot: 'pcie1' });
    else if (!b.slots.pcie1!.secured) add('gpu-unsecured', 'minor', { slot: 'pcie1' });
    if (!g.gpuPowered) add('gpu-power', sev, { cable: 'gpuPower' });
  } else if (!g.igpuOk && cpu) add('no-graphics', 'blocking', { slot: 'pcie1' });

  if (!b.slots.monitor || cable('display') !== 'on') add('display-cable', 'blocking', { cable: 'display' });
  else {
    if (cable('monitorPower') !== 'on') add('monitor-power', 'blocking', { cable: 'monitorPower' });
    if (g.source && b.displayTo !== g.source && !(g.gpu && !g.gpuOk)) add('display-port', 'blocking', { cable: 'display' });
    if (b.monitorInput !== b.displayCable) add('monitor-input', 'blocking', { slot: 'monitor' });
  }

  const drives = STORAGE_SLOTS.filter((s) => b.slots[s]);
  const seen = storageOf(b);
  if (!drives.length) add('no-storage', 'blocking', { slot: 'm2_1' });
  for (const slot of drives) {
    const sev: FaultSeverity = seen.some((x) => x.os) ? 'degraded' : 'blocking';
    if (slot === 'm2_1' || slot === 'm2_2') {
      const d = findPart(b.slots[slot]!.id, 'storage')!;
      if (!mb.m2[slot === 'm2_1' ? 0 : 1]?.protocols.includes(d.protocol)) add('m2-protocol', sev, { slot });
      else if (!b.slots[slot]!.secured || !b.slots[slot]!.seated) add('m2-unseated', sev, { slot });
    } else {
      const n = slot === 'bay1' ? 1 : 2;
      if (cable(`sataData${n}` as const) !== 'on') add('sata-data', sev, { cable: `sataData${n}` as const, slot });
      if (cable(`sataPower${n}` as const) !== 'on') add('sata-power', sev, { cable: `sataPower${n}` as const, slot });
      if (!b.bios.sataEnabled) add('sata-disabled', sev, { slot });
    }
  }
  if (b.hidden.includes('storage-intermittent')) add('storage-intermittent', 'blocking', { cable: 'sataData1', slot: 'bay1' });
  if (seen.length && !seen.some((x) => x.os) && pickBoot(b, seen)?.kind !== 'installer') add('no-os', 'blocking', { slot: seen[0].slot });
  if (seen.some((x) => x.os) && !pickBoot(b, seen)) add('boot-order', 'blocking');

  if (psu && estimatePeakWatts(partsFromBuild(b)) > psu.watts) add('psu-weak', 'degraded', { slot: 'psu' });

  const fans = FAN_SLOTS.filter((s) => b.slots[s]);
  const spinning = fans.filter((s) => fanRuns(b, s));
  if (b.fanHub && cable('hubPower') !== 'on' && fans.length) add('fan-hub', 'degraded', { cable: 'hubPower' });
  const exhaust = spinning.some((s) => b.fanDirection[s] === 'exhaust') || cooler?.type === 'aio';
  const intake = spinning.some((s) => b.fanDirection[s] === 'intake');
  if (!(intake && exhaust) && !(b.fanHub && cable('hubPower') !== 'on')) add('airflow', 'minor', { slot: 'fanFront1' });
  if (b.hidden.includes('dust')) add('dust', 'degraded', { slot: 'fanFront1' });
  if (!b.cmosBattery) add('cmos', 'minor', { slot: 'motherboard' });
  if (b.boardInCase) {
    if (cable('fpPowerLed') === 'wrong' || cable('fpHddLed') === 'wrong') add('led-reversed', 'minor', { cable: 'fpPowerLed' });
    if (cable('usb3') !== 'on') add('front-usb', 'minor', { cable: 'usb3' });
    if (cable('hdAudio') !== 'on') add('front-audio', 'minor', { cable: 'hdAudio' });
  }
  if (!b.slots.keyboard || cable('keyboard') !== 'on') add('no-keyboard', 'minor', { cable: 'keyboard' });
  const order: Record<FaultSeverity, number> = { safety: 0, blocking: 1, degraded: 2, minor: 3 };
  return out.map((f, i) => ({ f, i })).sort((x, y) => order[x.f.severity] - order[y.f.severity] || x.i - y.i).map((x) => x.f);
}

const CODES: Record<DebugLed, string> = { CPU: '00', DRAM: '55', VGA: 'd6', BOOT: 'A2' };
const BEEPS: Record<DebugLed, string> = { CPU: '', DRAM: 'long-repeat', VGA: '1-long-3-short', BOOT: '' };

/** Presses the power button and returns the full, deterministic sequence of what happens. */
export function evaluateBoot(b: BuildConfiguration, opts: BootOptions = {}): BootReport {
  const attempt = opts.attempt ?? 2;
  const faults = diagnose(b);
  const has = (id: FaultId) => faults.some((f) => f.id === id);
  const mb = part(b, 'motherboard', 'motherboard');
  const cpu = part(b, 'cpu', 'cpu');
  const cooler = part(b, 'cooler', 'cooler');
  const profile = mb?.profile;
  const g = graphicsOf(b);
  const mem = memoryOf(b);
  const events: SimulationEvent[] = [];
  let at = 0;
  let fans: BootReport['fans'] = 'off';
  let led: DebugLed | null = null;
  const detected: DetectedHardware = { cpu: null, ramGb: 0, ramMts: 0, channels: 0, gpu: null, storage: [] };
  const standby = !!b.slots.psu && isOn(b, 'ac') && b.psuSwitch && !b.hidden.includes('psu-dead') && isOn(b, 'atx24') && !!mb;

  const step = (state: BootState, ok: boolean, note: L, wait: number, extra: Partial<SimulationEvent> = {}) => {
    events.push({ state, at, ok, note, fans, led, ...extra });
    at += wait;
  };
  const report = (outcome: Outcome, finalState: BootState, stoppedBy: FaultId | null, extra: Partial<BootReport> = {}): BootReport => ({
    outcome, finalState, events, stoppedBy, faults, led,
    ledsSupported: !!profile && profile.debug !== 'none',
    code: profile?.debug === 'leds+code' && led ? CODES[led] : null,
    beep: profile?.speaker && led ? BEEPS[led] || null : null,
    fans, standby, biosAccessible: false, picture: false, detected, ...extra,
  });
  const halt = (state: BootState, which: DebugLed | null, note: L, by: FaultId): BootReport => {
    led = which;
    const code = which && profile?.debug === 'leds+code' ? CODES[which] : undefined;
    const beep = which && profile?.speaker ? BEEPS[which] || undefined : undefined;
    step(state, false, note, 600, { led: profile?.debug === 'none' ? null : which, code, beep });
    step('DIAGNOSTIC_FAILURE', false, t('The start-up sequence stopped here.', 'Urutan permulaan berhenti di sini.'), 0, { led: profile?.debug === 'none' ? null : which });
    return report('post-fail', 'DIAGNOSTIC_FAILURE', by);
  };

  for (const id of ['short-risk', 'foreign-cables', 'eps-wrong'] as FaultId[]) {
    if (has(id)) {
      step('POWER_VALIDATION', false, t('Power-on was blocked because it could damage hardware.', 'Penghidupan disekat kerana boleh merosakkan perkakasan.'), 0);
      return report('blocked', 'DIAGNOSTIC_FAILURE', id);
    }
  }
  if (!b.slots.psu || !isOn(b, 'ac')) {
    step('NO_EXTERNAL_POWER', false, t('Nothing happens. No light, no sound, no fan movement.', 'Tiada apa-apa berlaku. Tiada cahaya, bunyi atau pergerakan kipas.'), 0);
    return report('no-power', 'NO_EXTERNAL_POWER', b.slots.psu ? 'no-ac' : 'no-psu');
  }
  if (!b.psuSwitch) {
    step('PSU_OFF', false, t('Nothing happens. The board shows no standby light.', 'Tiada apa-apa berlaku. Papan tidak menunjukkan lampu siap sedia.'), 0);
    return report('no-power', 'PSU_OFF', 'psu-switch');
  }
  if (b.hidden.includes('psu-dead')) {
    step('NO_EXTERNAL_POWER', false, t('Nothing happens, even though mains power reaches the unit.', 'Tiada apa-apa berlaku, walaupun kuasa utama sampai ke unit.'), 0);
    return report('no-power', 'NO_EXTERNAL_POWER', 'psu-dead');
  }
  if (!standby) {
    step('POWER_BUTTON', false, t('The button does nothing. The board has no standby power.', 'Butang tidak berfungsi. Papan tiada kuasa siap sedia.'), 0);
    return report('no-start', 'STANDBY', mb ? 'atx24' : 'no-motherboard');
  }
  step('STANDBY', true, profile!.standbyLed
    ? t('The standby light on the board is on.', 'Lampu siap sedia pada papan menyala.')
    : t('Standby power is available. This board has no light to show it.', 'Kuasa siap sedia tersedia. Papan ini tiada lampu untuk menunjukkannya.'), 300);
  if (!b.boardInCase || !isOn(b, 'fpPower')) {
    step('POWER_BUTTON', false, t('You press the button. The board does not react.', 'Anda menekan butang. Papan tidak bertindak balas.'), 0);
    return report('no-start', 'STANDBY', !b.boardInCase ? 'no-case' : has('fp-power-wrong') ? 'fp-power-wrong' : 'fp-power');
  }
  if (has('no-cooler') && cpu && !opts.allowNoCooler) {
    step('POWER_VALIDATION', false, t('Stopped before power-on: the CPU has no cooler.', 'Dihentikan sebelum dihidupkan: CPU tiada penyejuk.'), 0);
    return report('blocked', 'DIAGNOSTIC_FAILURE', 'no-cooler');
  }
  step('POWER_BUTTON', true, t('The power button signal reaches the board.', 'Isyarat butang kuasa sampai ke papan.'), 250);

  const cpuFault = (['no-cpu', 'cpu-socket', 'cpu-loose', 'eps', 'cpu-firmware'] as FaultId[]).find(has);
  fans = cpuFault ? (profile!.fansOnCpuFail === 'spin' ? 'spin' : profile!.fansOnCpuFail === 'twitch' ? 'twitch' : 'off') : 'spin';
  step('POWER_VALIDATION', true, fans === 'spin'
    ? t('The power supply reports good voltages. Fans start.', 'Bekalan kuasa melaporkan voltan baik. Kipas bermula.')
    : fans === 'twitch'
      ? t('The fans move for a moment, then stop.', 'Kipas bergerak seketika, kemudian berhenti.')
      : t('The board receives power but the fans stay still.', 'Papan menerima kuasa tetapi kipas tidak bergerak.'), 700);
  if (cpuFault) {
    return halt('CPU_INIT', 'CPU', t('The CPU does not respond.', 'CPU tidak bertindak balas.'), cpuFault);
  }
  detected.cpu = cpu!.id;
  led = null;
  step('CPU_INIT', true, t(`${cpu!.name} responds.`, `${cpu!.name} bertindak balas.`), 500, { led: profile!.debug === 'none' ? null : 'CPU' });

  const ramFault = (['no-ram', 'ram-generation', 'ram-defective', 'ram-unstable'] as FaultId[]).find(has)
    ?? (mem.working.length ? undefined : ('ram-unseated' as FaultId));
  if (ramFault) return halt('MEMORY_INIT', 'DRAM', t('Memory training fails.', 'Latihan memori gagal.'), ramFault);
  detected.ramGb = mem.gb; detected.ramMts = mem.mts; detected.channels = mem.channels;
  step('MEMORY_INIT', true, t(`${mem.gb} GB at ${mem.mts} MT/s, ${mem.channels === 2 ? 'dual' : 'single'} channel.`, `${mem.gb} GB pada ${mem.mts} MT/s, ${mem.channels === 2 ? 'dwi' : 'satu'} saluran.`), profile!.memoryTrainingMs, { led: profile!.debug === 'none' ? null : 'DRAM' });

  const gfxFault = (['gpu-unseated', 'gpu-power', 'no-graphics'] as FaultId[]).find(has) ?? null;
  if (!g.source && profile!.onNoGraphics === 'halt') {
    return halt('GRAPHICS_INIT', 'VGA', t('No working graphics device was found.', 'Tiada peranti grafik yang berfungsi ditemui.'), gfxFault ?? 'no-graphics');
  }
  if (g.source === 'gpu') detected.gpu = g.gpu!.id;
  else if (g.source === 'motherboard') detected.gpu = 'igpu';
  const vgaWarn = !g.source || (!!g.gpu && !g.gpuOk);
  if (vgaWarn) led = 'VGA';
  step('GRAPHICS_INIT', !vgaWarn, g.source
    ? g.source === 'gpu'
      ? t(`${g.gpu!.name} is ready.`, `${g.gpu!.name} sudah sedia.`)
      : t('Integrated graphics are in use.', 'Grafik bersepadu sedang digunakan.')
    : t('No graphics found. This board carries on without a picture.', 'Tiada grafik ditemui. Papan ini meneruskan tanpa paparan.'), 500, { led: profile!.debug === 'none' ? null : 'VGA' });

  const picture = !!g.source && b.displayTo === g.source && !!b.slots.monitor && isOn(b, 'display') && isOn(b, 'monitorPower') && b.monitorInput === b.displayCable;
  const pictureFault = (): FaultId | null => {
    if (picture) return null;
    if (!g.source) return gfxFault ?? 'no-graphics';
    return (['gpu-power', 'gpu-unseated', 'display-cable', 'monitor-power', 'display-port', 'monitor-input'] as FaultId[]).find(has) ?? 'display-port';
  };

  detected.storage = storageOf(b, attempt);
  step('STORAGE_DETECT', detected.storage.length > 0, detected.storage.length
    ? t(`${detected.storage.length} ${detected.storage.length === 1 ? 'drive' : 'drives'} detected.`, `${detected.storage.length} pemacu dikesan.`)
    : t('No drives detected.', 'Tiada pemacu dikesan.'), 400);

  if (!cooler) {
    step('THERMAL_PROTECTION', false, t('The CPU passes 100 °C within seconds and shuts itself down.', 'CPU melepasi 100 °C dalam beberapa saat dan mematikan dirinya.'), 0);
    fans = 'off';
    return report('thermal-shutdown', 'THERMAL_PROTECTION', 'no-cooler', { picture });
  }
  const fanError = has('cpu-fan') || has('pump');
  step('POST_COMPLETE', true, fanError
    ? t('POST passes, but the firmware warns that a CPU cooling device is not reporting its speed.', 'POST lulus, tetapi perisian tegar memberi amaran bahawa peranti penyejukan CPU tidak melaporkan kelajuan.')
    : t('All self-tests pass.', 'Semua ujian kendiri lulus.'), 400);
  step('BIOS_AVAILABLE', true, t('You can enter the firmware setup from here.', 'Anda boleh memasuki tetapan perisian tegar dari sini.'), 700);

  const keys = !!b.slots.keyboard && isOn(b, 'keyboard');
  const chosen = pickBoot(b, detected.storage, opts.bootOnce);
  if (!chosen) {
    led = 'BOOT';
    const order = has('boot-order'); const list = bootDevices(b, detected.storage);
    step('BOOT_SEARCH', false, opts.bootOnce
      ? t('The device you chose for this start holds nothing that can start.', 'Peranti yang anda pilih untuk permulaan ini tiada apa yang boleh dimulakan.')
      : order
      ? t(`${list[0].device === 'usb' ? 'The USB stick' : 'The first drive'} is first in the boot order, but nothing on it can start.`, `${list[0].device === 'usb' ? 'Pemacu USB' : 'Pemacu pertama'} berada paling atas dalam susunan but, tetapi tiada apa padanya boleh dimulakan.`)
      : detected.storage.length
        ? t('Drives are present, but none holds an operating system.', 'Pemacu ada, tetapi tiada yang mempunyai sistem pengendalian.')
        : t('No bootable device found.', 'Tiada peranti boleh but ditemui.'), 0, { led: profile!.debug === 'none' ? null : 'BOOT' });
    const by = (['boot-order', 'no-storage', 'sata-data', 'sata-power', 'sata-disabled', 'm2-protocol', 'm2-unseated', 'storage-intermittent', 'no-os'] as FaultId[]).find(has) ?? 'no-os';
    return report(picture ? 'no-boot-device' : 'no-display', 'BOOT_SEARCH', picture ? by : pictureFault(), { picture, biosAccessible: picture && keys });
  }
  if (chosen.kind === 'installer') {
    step('BOOT_SEARCH', true, t('Starting from the USB installer.', 'Bermula dari pemasang USB.'), 500);
    step('OS_LOADING', true, picture ? t('The setup program is open and waits for you.', 'Program pemasangan dibuka dan menunggu anda.') : t('The setup program is running, but no picture reaches the monitor.', 'Program pemasangan berjalan, tetapi tiada gambar sampai ke monitor.'), 0);
    return report(picture ? 'installer' : 'no-display', 'OS_LOADING', pictureFault(), { picture, biosAccessible: picture && keys, bootedFrom: 'usb' });
  }
  const boot = detected.storage.find((d) => d.slot === chosen.device)!;
  step('BOOT_SEARCH', true, t(`Starting from ${findPart(boot.id, 'storage')!.name}.`, `Bermula dari ${findPart(boot.id, 'storage')!.name}.`), 500);
  step('OS_LOADING', true, t('The operating system is loading.', 'Sistem pengendalian sedang dimuatkan.'), 1200);
  if (cooler.type === 'aio' && has('pump')) {
    step('THERMAL_PROTECTION', false, t('Coolant is not moving. The CPU overheats and the system shuts down.', 'Cecair penyejuk tidak bergerak. CPU terlalu panas dan sistem terpadam.'), 0);
    fans = 'off';
    return report('thermal-shutdown', 'THERMAL_PROTECTION', 'pump', { picture, biosAccessible: picture && keys });
  }
  if (!vgaWarn) led = null;
  step('OPERATIONAL', true, picture
    ? t('The desktop appears.', 'Desktop muncul.')
    : t('The system is running, but no picture reaches the monitor.', 'Sistem sedang berjalan, tetapi tiada gambar sampai ke monitor.'), 0);
  return report(picture ? 'os' : 'no-display', 'OPERATIONAL', pictureFault(), { picture, biosAccessible: picture && keys, bootedFrom: chosen.device });
}

export const slotOfFault = (f: DiagnosticFault): SlotId | undefined => f.slot;
export const isStorageSlot = (s: SlotId): s is StorageSlot => (STORAGE_SLOTS as SlotId[]).includes(s);
