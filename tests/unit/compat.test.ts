import { describe, expect, it } from 'vitest';
import { checkCompatibility, emptyParts, estimatePeakWatts, worstStatus, type PartsList } from '@/sim/compat';

const base: PartsList = { cpu: 'kestrel-5-760', motherboard: 'aurora-b650', ram: ['ddr5-16-5600', 'ddr5-16-5600'], gpu: 'vantage-g5', storage: ['nvme-1tb'], psu: 'volt-650', cooler: 'breeze-tower-120', case: 'frame-mid', fans: 3 };
const status = (p: Partial<PartsList>, rule: string) => checkCompatibility({ ...base, ...p }).find((r) => r.rule === rule)?.status;

describe('compatibility engine', () => {
  it('accepts a balanced build', () => expect(worstStatus(checkCompatibility(base))).toBe('ok'));
  it('rejects a CPU in the wrong socket', () => expect(status({ cpu: 'meridian-i5-136k' }, 'cpu-socket')).toBe('incompatible'));
  it('asks for a firmware update for a newer CPU', () => {
    expect(status({ cpu: 'kestrel-9-990x' }, 'cpu-firmware')).toBe('firmware');
    expect(status({ cpu: 'kestrel-9-990x', firmware: 3 }, 'cpu-firmware')).toBe('ok');
  });
  it('rejects DDR4 on a DDR5 board and DDR5 on a DDR4 board', () => {
    expect(status({ ram: ['ddr4-8-3200'] }, 'ram-generation')).toBe('incompatible');
    expect(status({ cpu: 'meridian-i5-136k', motherboard: 'summit-b760' }, 'ram-generation')).toBe('incompatible');
  });
  it('warns when memory is faster than the board supports', () => expect(status({ ram: ['ddr5-16-7600', 'ddr5-16-7600'] }, 'ram-speed')).toBe('warning'));
  it('checks GPU clearance', () => {
    expect(status({ gpu: 'vantage-g7', case: 'frame-micro' }, 'gpu-length')).toBe('incompatible');
    expect(status({ gpu: 'vantage-g9' }, 'gpu-length')).toBe('warning');
  });
  it('checks cooler height, socket and radiator mounts', () => {
    expect(status({ case: 'frame-micro' }, 'cooler-height')).toBe('incompatible');
    expect(status({ cooler: 'breeze-legacy' }, 'cooler-socket')).toBe('incompatible');
    expect(status({ cooler: 'breeze-aio-360', case: 'frame-micro' }, 'radiator')).toBe('incompatible');
    expect(status({ cooler: 'breeze-aio-360' }, 'radiator')).toBe('ok');
  });
  it('checks PSU connectors, size and headroom', () => {
    expect(status({ gpu: 'vantage-g9' }, 'psu-gpu-connector')).toBe('incompatible');
    expect(status({ gpu: 'vantage-g9', psu: 'volt-850' }, 'psu-gpu-connector')).toBe('ok');
    expect(status({ case: 'frame-mini' }, 'psu-size')).toBe('incompatible');
    expect(status({ cpu: 'kestrel-9-990x', gpu: 'vantage-g7', psu: 'volt-350' }, 'psu-power')).toBe('incompatible');
  });
  it('separates M.2 form factor from storage protocol', () => {
    expect(status({ storage: ['m2-sata-500'] }, 'm2-m2-sata-500')).toBe('incompatible');
    expect(checkCompatibility({ ...base, cpu: 'meridian-i5-136k', motherboard: 'summit-b760', ram: ['ddr4-16-3600'], storage: ['m2-sata-500'] }).find((r) => r.rule === 'm2-m2-sata-500')?.status).toBe('ok');
  });
  it('requires a graphics source', () => {
    expect(status({ gpu: undefined }, 'graphics')).toBe('ok');
    expect(status({ gpu: undefined, cpu: 'kestrel-7-580x' }, 'graphics')).toBe('incompatible');
  });
  it('asks for more information when parts are missing', () => {
    const r = checkCompatibility(emptyParts());
    expect(r.length).toBe(5);
    expect(r.every((x) => x.status === 'info')).toBe(true);
  });
  it('estimates power from every part', () => expect(estimatePeakWatts(base)).toBe(88 + 115 + 35 + 8 + 7 + 9));
});

describe('limits that a maker may leave out', () => {
  const base = { cpu: 'kestrel-7-580x', motherboard: 'aurora-b450m', ram: ['ddr4-16-3600', 'ddr4-16-3600'], gpu: 'vantage-g5', storage: ['nvme-1tb'], psu: 'volt-650', cooler: 'breeze-tower-120', case: 'frame-micro', fans: 2, firmware: 3 };
  const status = (p: Parameters<typeof checkCompatibility>[0], rule: string) => checkCompatibility(p).find((r) => r.rule === rule)?.status;
  it('says unverified instead of compatible when the thickness is unknown', () => { expect(status(base, 'gpu-thickness')).toBe('unverified'); expect(status({ ...base, case: 'frame-mid' }, 'gpu-thickness')).toBe('ok'); });
  it('refuses a card thicker than the case allows', () => expect(status({ ...base, gpu: 'vantage-g9', case: 'frame-mini' }, 'gpu-thickness')).toBe('incompatible'));
  it('checks memory capacity against the board', () => { expect(status(base, 'ram-capacity')).toBe('ok'); expect(status({ ...base, motherboard: 'aurora-b650i', cpu: 'kestrel-5-760', ram: Array(4).fill('ddr5-32-6000') }, 'ram-capacity')).toBe('incompatible'); });
  it('warns when tall memory sits under a big cooler', () => { const am5 = { ...base, cpu: 'kestrel-5-760', motherboard: 'aurora-b650', case: 'frame-mid', cooler: 'breeze-twin-140' }; expect(status({ ...am5, ram: ['ddr5-16-7600', 'ddr5-16-7600'] }, 'cooler-ram')).toBe('warning'); expect(status({ ...am5, ram: ['ddr5-16-5600'] }, 'cooler-ram')).toBe('ok'); });
});
