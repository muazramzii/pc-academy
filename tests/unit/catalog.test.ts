import { expect, it } from 'vitest';
import * as hw from '@/data/hardware';
import { priceOf } from '@/data/prices';

const table = (head: string[], rows: (string | number)[][]) => [`| ${head.join(' | ')} |`, `|${head.map(() => ' --- ').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const yes = (v: unknown) => (v ? 'yes' : 'no');
const rm = (id: string) => `RM ${priceOf(id)}`;

const catalog = () => `# Hardware catalogue

${hw.allHardware.length} fictional parts. Sockets, sizes, connectors and limits follow real standards. Names, scores and prices are invented for this project, and power figures are representative values, not measurements.

This file is written from \`src/data/hardware.ts\`. After you change a part, run \`npx vitest run tests/unit/catalog.test.ts -u\`. The test suite fails when the file is out of date.

## Processors

${table(['Name', 'Id', 'Socket', 'Cores / threads', 'Memory', 'Graphics', 'Peak W', 'Score', 'Price'], hw.cpus.map((p) => [p.name, `\`${p.id}\``, p.socket, `${p.cores} / ${p.threads}`, p.memory.map((m) => `${m.gen}-${m.mts}`).join(', '), yes(p.igpu), p.peakW, p.score, rm(p.id)]))}

## Motherboards

${table(['Name', 'Id', 'Socket', 'Form', 'Memory', 'Slots', 'Limit GB', 'M.2', 'SATA', 'Firmware', 'Shows faults with', 'Price'], hw.motherboards.map((p) => [p.name, `\`${p.id}\``, p.socket, p.form, `${p.memory}-${p.maxMts}`, p.dimms, p.maxRamGb ?? 'not stated', p.m2.length, p.sataPorts, `${p.shipsWithFirmware} of ${p.latestFirmware}`, [p.profile.debug === 'none' ? '' : p.profile.debug === 'leds' ? 'lights' : 'lights and code', p.profile.speaker ? 'beeps' : ''].filter(Boolean).join(', ') || 'nothing', rm(p.id)]))}

## Memory

${table(['Name', 'Id', 'Type', 'GB', 'MT/s', 'CL', 'Height mm', 'Price'], hw.rams.map((p) => [p.name, `\`${p.id}\``, p.gen, p.gb, p.mts, p.cl, p.size.h, rm(p.id)]))}

## Graphics cards

${table(['Name', 'Id', 'Length mm', 'Slots', 'Peak W', 'Power', 'Memory GB', 'Score', 'Price'], hw.gpus.map((p) => [p.name, `\`${p.id}\``, p.size.l, p.slots, p.peakW, p.power.count ? `${p.power.count} × ${p.power.type}` : 'from the slot', p.vramGb, p.score, rm(p.id)]))}

## Storage

${table(['Name', 'Id', 'Form', 'Interface', 'GB', 'Reads MB/s', 'Price'], hw.storages.map((p) => [p.name, `\`${p.id}\``, p.form, p.protocol === 'nvme' ? `NVMe, PCIe ${p.pcieGen}.0` : 'SATA', p.gb, p.readMBs, rm(p.id)]))}

## Power supplies

${table(['Name', 'Id', 'Watts', 'Form', 'Efficiency', 'Modular', 'EPS', 'PCIe 8-pin', '12V-2x6', 'SATA', 'Price'], hw.psus.map((p) => [p.name, `\`${p.id}\``, p.watts, p.form, p.efficiency, p.modular === 'none' ? 'no' : p.modular, p.eps, p.pcie8, p.pcie12v, p.sata, rm(p.id)]))}

## CPU coolers

${table(['Name', 'Id', 'Type', 'Sockets', 'Height mm', 'Radiator mm', 'Rated W', 'Paste included', 'Price'], hw.coolers.map((p) => [p.name, `\`${p.id}\``, p.type === 'aio' ? 'liquid' : p.twin ? 'dual tower' : p.type, p.sockets.join(', '), p.heightMm, p.radiatorMm ?? '', p.ratedW, yes(p.preAppliedPaste), rm(p.id)]))}

## Cases

${table(['Name', 'Id', 'Boards', 'Card mm', 'Card slots', 'Cooler mm', 'Power supply', 'Radiators mm', 'Bays 3.5 / 2.5', 'Price'], hw.cases.map((p) => [p.name, `\`${p.id}\``, p.boards.join(', '), p.maxGpuMm, p.maxGpuSlots ?? 'not stated', p.maxCoolerMm, `${p.psu.join(', ')} up to ${p.maxPsuMm} mm`, p.radiators.join(', ') || 'none', `${p.bays35} / ${p.bays25}`, rm(p.id)]))}

## Fans and peripherals

${table(['Name', 'Id', 'Kind'], [...hw.fans.map((p) => [p.name, `\`${p.id}\``, `case fan, ${p.rpm} rpm`]), ...hw.peripherals.map((p) => [p.name, `\`${p.id}\``, p.kind])])}

"Not stated" is deliberate. Some makers do not publish every limit, and the compatibility check then answers "not verified" instead of guessing.
`;

it('the hardware catalogue matches the parts database', async () => { await expect(catalog()).toMatchFileSnapshot('../../HARDWARE_CATALOG.md'); });
