import { FAN_SLOTS, effectivePaste, fanRuns, isOn, part } from './build';
import { connectors } from './connectors';
import { memoryOf } from './boot';
import type { BuildConfiguration, ThermalState, WorkloadId } from './types';

/*
 * A small lumped thermal model: temperature rise = power × thermal resistance.
 * It reproduces the direction and rough size of real effects. It is not a prediction for any real product.
 */

export const AMBIENT = 25;
export const THROTTLE_C = 95;
export const SHUTDOWN_C = 105;

export interface Workload { cpu: number; gpu: number; ramGb: number; disk: number; /** Video memory the work wants, when that can become the limit. */ vramGb?: number }
export const WORKLOADS: Record<WorkloadId, Workload> = {
  idle: { cpu: 0.04, gpu: 0.03, ramGb: 4, disk: 0.01 },
  web: { cpu: 0.18, gpu: 0.1, ramGb: 8, disk: 0.08 },
  office: { cpu: 0.12, gpu: 0.04, ramGb: 6, disk: 0.05 },
  code: { cpu: 0.72, gpu: 0.04, ramGb: 22, disk: 0.5 },
  gaming: { cpu: 0.55, gpu: 0.97, ramGb: 14, disk: 0.2 },
  render: { cpu: 0.95, gpu: 0.75, ramGb: 24, disk: 0.45 },
  render3d: { cpu: 0.35, gpu: 0.98, ramGb: 24, disk: 0.12, vramGb: 10 },
  multitask: { cpu: 0.6, gpu: 0.25, ramGb: 20, disk: 0.35 },
  ai: { cpu: 0.28, gpu: 1, ramGb: 20, disk: 0.25, vramGb: 16 },
  cpuStress: { cpu: 1, gpu: 0.03, ramGb: 8, disk: 0.02 },
  gpuStress: { cpu: 0.15, gpu: 1, ramGb: 6, disk: 0.02 },
};

const FAN_SPEED = { silent: 0.55, balanced: 0.8, performance: 1 } as const;

/** How well a fan position works in each direction. Warm air rises, and the graphics card blows out at the back. */
const WORKS = (slot: (typeof FAN_SLOTS)[number], dir: 'intake' | 'exhaust') => (dir === 'intake' ? (slot === 'fanTop' ? 0.55 : slot === 'fanRear' ? 0.7 : 1) : slot === 'fanFront1' || slot === 'fanFront2' ? 0.8 : 1);

export function airflowOf(b: BuildConfiguration) {
  const spinning = FAN_SLOTS.filter((s) => fanRuns(b, s));
  const aio = part(b, 'cooler', 'cooler')?.type === 'aio' && isOn(b, 'cpuFan');
  const intake = spinning.filter((s) => b.fanDirection[s] === 'intake').length;
  const exhaust = spinning.filter((s) => b.fanDirection[s] === 'exhaust').length + (aio ? 1 : 0);
  /** Total and average speed of the case fans, from 0 to 1 each. */
  const flow = spinning.reduce((n, s) => n + b.fanSpeed[s], 0);
  const sum = (dir: 'intake' | 'exhaust') => spinning.filter((s) => b.fanDirection[s] === dir).reduce((n, s) => n + b.fanSpeed[s] * WORKS(s, dir), 0);
  const inFlow = sum('intake'); const outFlow = sum('exhaust') + (aio ? 1 : 0);
  /** Air that enters and leaves again. Unmatched fans still push a little through the gaps. */
  const through = Math.min(inFlow, outFlow) + 0.2 * Math.abs(inFlow - outFlow);
  return { spinning: spinning.length, intake, exhaust, flow, speed: spinning.length ? flow / spinning.length : aio ? 1 : 0, inFlow, outFlow, through, pressure: inFlow - outFlow };
}

/** Kelvin of case warming per watt of system heat. */
export function caseResistance(b: BuildConfiguration): number {
  const { through } = airflowOf(b);
  // An open side lets warm air out on its own, but the fans then pull room air past the parts instead of through the case.
  let r = b.sidePanel ? 0.085 - 0.071 * (1 - Math.exp(-1.93 * through)) : 0.03 - 0.007 * (1 - Math.exp(-through));
  // Cables hanging in front of the board stand in the way of the air.
  if (b.boardInCase) r += 0.0003 * Math.min(12, connectors.filter((c) => c.inCase && b.cables[c.id] === 'on' && !b.routed.includes(c.id)).length);
  if (b.hidden.includes('dust')) r *= 2.4;
  return r;
}

/** Kelvin of CPU warming per watt, from die to case air. */
export function cpuResistance(b: BuildConfiguration): number {
  const cooler = part(b, 'cooler', 'cooler');
  if (!cooler) return 2.4;
  let r = (56 / cooler.ratedW) * (1 + 0.45 * (1 - FAN_SPEED[b.bios.fanCurve]));
  if (!isOn(b, 'cpuFan')) r *= cooler.type === 'aio' ? 2.2 : 2.8;
  if (cooler.type === 'aio' && !isOn(b, 'pump')) r *= 7;
  if (b.hidden.includes('dust')) r *= 1.35;
  const paste = effectivePaste(b);
  r += paste === 'none' ? 0.45 : paste === 'little' ? 0.12 : paste === 'uneven' ? 0.09 : paste === 'excess' ? 0.04 : 0;
  if (b.coolerFilm) r += 0.5;
  if (!b.slots.cooler!.secured) r += 0.4;
  else if (b.unevenPressure) r += 0.14;
  return r;
}

export function systemWatts(b: BuildConfiguration, cpuW: number, gpuW: number): number {
  const fans = FAN_SLOTS.filter((s) => fanRuns(b, s)).length;
  const drives = ['m2_1', 'm2_2', 'bay1', 'bay2'].filter((s) => b.slots[s as 'm2_1']).length;
  return cpuW + gpuW + 32 + fans * 3 + drives * 5;
}

/** Where temperatures settle if the workload keeps running. */
export function steadyState(b: BuildConfiguration, id: WorkloadId): ThermalState {
  const w = WORKLOADS[id];
  const cpu = part(b, 'cpu', 'cpu');
  const gpu = part(b, 'pcie1', 'gpu');
  const psu = part(b, 'psu', 'psu');
  const rCase = caseResistance(b);
  const rCpu = cpuResistance(b);
  const wantCpu = cpu ? cpu.peakW * (0.1 + 0.9 * w.cpu) : 0;
  let gpuW = gpu && (gpu.power.type === 'none' || isOn(b, 'gpuPower')) ? gpu.peakW * (0.07 + 0.93 * w.gpu) : 0;
  let cpuW = wantCpu;
  let systemW = systemWatts(b, cpuW, gpuW);
  let caseC = AMBIENT + systemW * rCase;
  let cpuC = caseC + cpuW * rCpu;
  let throttled = false;
  let shutdown: ThermalState['shutdown'] = null;
  if (cpuC > THROTTLE_C && cpu) {
    throttled = true;
    // Case air cools as the CPU backs off, so solve for the power that holds the limit.
    cpuW = Math.max(0, (THROTTLE_C - AMBIENT - (gpuW + systemWatts(b, 0, 0)) * rCase) / (rCpu + rCase));
    if (!b.slots.cooler || cpuW < cpu.peakW * 0.16) { shutdown = 'thermal'; cpuC = SHUTDOWN_C; } else cpuC = THROTTLE_C;
    systemW = systemWatts(b, cpuW, gpuW);
    caseC = AMBIENT + systemW * rCase;
  }
  let gpuC = gpu ? caseC + gpuW * (44 / gpu.peakW) * (b.hidden.includes('dust') ? 1.25 : 1) * (b.sidePanel && !(fanRuns(b, 'fanFront2') && b.fanDirection.fanFront2 === 'intake') ? 1.05 : 1) : 0;
  if (gpuC > 87 && gpu) { gpuW *= 0.86; gpuC = 87; throttled = true; }
  const psuLoad = psu ? systemW / psu.watts : 0;
  if (!shutdown && psuLoad > 1.02) shutdown = 'psu';
  const curve = FAN_SPEED[b.bios.fanCurve];
  const demand = Math.min(1, Math.max(0.3, (cpuC - 35) / 50));
  return {
    cpuC, gpuC, caseC, cpuW, gpuW, systemW, psuLoad, throttled, shutdown,
    cpuFanRpm: isOn(b, 'cpuFan') && b.slots.cooler ? Math.round(1900 * demand * curve) : 0,
    caseFanRpm: airflowOf(b).spinning ? Math.round(1500 * Math.max(0.4, demand) * curve * airflowOf(b).speed) : 0,
  };
}

export const coldState = (b: BuildConfiguration): ThermalState => ({
  ...steadyState(b, 'idle'), cpuC: AMBIENT + 3, gpuC: b.slots.pcie1 ? AMBIENT + 3 : 0, caseC: AMBIENT, throttled: false, shutdown: null,
});

/** Moves temperatures toward their target. Deterministic for a given state and time step. */
export function stepThermal(b: BuildConfiguration, id: WorkloadId, s: ThermalState, dt: number): ThermalState {
  const target = steadyState(b, id);
  const mix = (from: number, to: number, tau: number) => from + (to - from) * (1 - Math.exp(-dt / tau));
  const cpuC = mix(s.cpuC, target.cpuC, b.slots.cooler ? 9 : 2);
  const gpuC = mix(s.gpuC, target.gpuC, 14);
  return {
    ...target,
    cpuC, gpuC,
    caseC: mix(s.caseC, target.caseC, 40),
    throttled: target.throttled && (cpuC > THROTTLE_C - 2 || gpuC > 85),
    shutdown: target.shutdown === 'thermal' ? (cpuC > SHUTDOWN_C - 4 ? 'thermal' : null)
      : target.shutdown === 'psu' ? 'psu' : null,
  };
}

export type Limit = 'cpu' | 'gpu' | 'memory' | 'vram' | 'thermal' | 'psu' | 'balanced';

/** Relative performance index and what holds it back. An educational estimate, not a benchmark. */
export function estimatePerformance(b: BuildConfiguration, id: WorkloadId) {
  const cpu = part(b, 'cpu', 'cpu');
  const gpu = part(b, 'pcie1', 'gpu');
  const w = WORKLOADS[id];
  const mem = memoryOf(b);
  const th = steadyState(b, id);
  const want = cpu ? cpu.peakW * (0.1 + 0.9 * w.cpu) : 1;
  const thermalFactor = Math.min(1, Math.max(0.2, Math.cbrt(th.cpuW / want)));
  const memFactor = (mem.channels === 2 ? 1 : 0.84) * (mem.mts >= 5600 ? 1.03 : 1);
  const capacity = Math.min(1, 0.45 + 0.55 * (mem.gb / Math.max(w.ramGb, 1)));
  const cpuScore = (cpu?.score ?? 0) * thermalFactor * memFactor;
  // Work that does not fit in video memory moves over PCIe and slows down a lot.
  const fits = w.vramGb && gpu ? Math.min(1, 0.25 + 0.75 * (gpu.vramGb / w.vramGb)) : 1;
  const gpuScore = fits * (gpu ? gpu.score * (gpu.vramGb < 8 && id === 'gaming' ? 0.85 : 1) : cpu?.igpu ? 9 : 0);
  const cpuNeed = id === 'gaming' ? 0.85 : id === 'gpuStress' ? 0.2 : id === 'render3d' || id === 'ai' ? 0.35 : 1;
  const cpuLimit = cpuScore / cpuNeed;
  const gpuMatters = w.gpu > 0.5;
  const index = Math.max(0, Math.round((gpuMatters ? Math.min(cpuLimit, gpuScore * 1.05) : cpuLimit) * capacity));
  let limit: Limit = 'balanced';
  if (th.shutdown === 'psu') limit = 'psu';
  else if (th.shutdown === 'thermal' || thermalFactor < 0.93) limit = 'thermal';
  else if (capacity < 0.9) limit = 'memory';
  else if (gpuMatters && gpu && fits < 0.9 && gpuScore * 1.05 < cpuLimit) limit = 'vram';
  else if (gpuMatters && gpuScore * 1.05 < cpuLimit * 0.88) limit = 'gpu';
  else if (gpuMatters && cpuLimit < gpuScore * 1.05 * 0.88) limit = 'cpu';
  else if (!gpuMatters && w.cpu > 0.5) limit = 'cpu';
  return { index: th.shutdown ? 0 : index, limit, thermal: th, cpuUtil: Math.round(w.cpu * 100), gpuUtil: gpu || cpu?.igpu ? Math.round(w.gpu * 100) : 0, ramUsedGb: Math.min(mem.gb, w.ramGb), ramGb: mem.gb, disk: Math.round(w.disk * 100) };
}
