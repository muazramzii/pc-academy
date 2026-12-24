import { cpus, findPart, coolers, gpus, psus, rams } from '@/data/hardware';
import { readyBuild } from './build';
import { injectFault } from './inject';
import type { BuildConfiguration, FaultId } from './types';

/** One performance-lab configuration. The motherboard follows from the CPU and the memory. */
export interface LabConfig { cpu: string; ram: string; sticks: 1 | 2; gpu: string | null; cooler: string; psu: string; condition: 'good' | FaultId; fan: 'silent' | 'balanced' | 'performance' }

export const labDefault: LabConfig = { cpu: 'kestrel-5-760', ram: 'ddr5-16-5600', sticks: 2, gpu: 'vantage-g5', cooler: 'breeze-tower-120', psu: 'volt-650', condition: 'good', fan: 'balanced' };
export const CONDITIONS: ('good' | FaultId)[] = ['good', 'dust', 'airflow', 'cpu-fan', 'no-paste', 'cooler-loose', 'pump'];

export function labBoard(c: LabConfig): string {
  const cpu = findPart(c.cpu, 'cpu')!; const gen = findPart(c.ram, 'ram')!.gen;
  if (cpu.socket === 'AM4') return 'aurora-b450m';
  if (cpu.socket === 'AM5') return 'aurora-b650';
  if (cpu.socket === 'LGA1851') return 'nova-z890';
  return gen === 'DDR4' ? 'summit-b760' : 'summit-z790';
}

const gens = (cpu: string) => findPart(cpu, 'cpu')!.memory.map((m) => m.gen);
export const labOptions = {
  cpu: () => cpus,
  ram: (c: LabConfig) => rams.filter((r) => gens(c.cpu).includes(r.gen) && r.id !== 'ddr5-16-7600'),
  gpu: (c: LabConfig) => gpus.filter((g) => labPsuFits(g.id, c.psu)),
  cooler: (c: LabConfig) => coolers.filter((k) => k.sockets.includes(findPart(c.cpu, 'cpu')!.socket)),
  psu: () => psus.filter((p) => p.form === 'ATX'),
  condition: (c: LabConfig) => CONDITIONS.filter((k) => k !== 'pump' || findPart(c.cooler, 'cooler')!.type === 'aio'),
};
/** Whether the power supply has the plugs this graphics card needs. */
export function labPsuFits(gpu: string | null, psu: string): boolean {
  const g = findPart(gpu ?? undefined, 'gpu'); const p = findPart(psu, 'psu')!;
  if (!g || g.power.type === 'none') return true;
  return g.power.type === '8-pin' ? p.pcie8 >= g.power.count : p.pcie12v >= g.power.count;
}

/** Repairs a configuration after one choice changed, so the lab never shows an impossible computer. */
export function normalise(c: LabConfig): LabConfig {
  const n = { ...c };
  if (!labOptions.ram(n).some((r) => r.id === n.ram)) n.ram = labOptions.ram(n)[gens(n.cpu)[0] === 'DDR4' ? 1 : 0].id;
  if (!labOptions.cooler(n).some((k) => k.id === n.cooler)) n.cooler = 'breeze-tower-120';
  if (!labPsuFits(n.gpu, n.psu)) n.psu = 'volt-850';
  if (!n.gpu && !findPart(n.cpu, 'cpu')!.igpu) n.gpu = 'vantage-g3';
  if (n.condition === 'pump' && findPart(n.cooler, 'cooler')!.type !== 'aio') n.condition = 'good';
  return n;
}

export function labBuild(c: LabConfig): BuildConfiguration {
  let b = readyBuild({ cpu: c.cpu, motherboard: labBoard(c), ram: c.ram, gpu: c.gpu, cooler: c.cooler, psu: c.psu });
  if (c.sticks === 1) delete b.slots.dimm4;
  if (c.condition !== 'good') b = injectFault(b, c.condition);
  b.bios.fanCurve = c.fan;
  b.sidePanel = true;
  return b;
}
