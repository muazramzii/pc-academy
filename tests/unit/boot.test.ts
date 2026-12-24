import { describe, expect, it } from 'vitest';
import { diagnose, evaluateBoot } from '@/sim/boot';
import { readyBuild } from '@/sim/build';
import { faults } from '@/data/faults';
import { motherboards } from '@/data/hardware';
import type { BuildConfiguration } from '@/sim/types';

const mod = (fn: (b: BuildConfiguration) => void, opts = {}) => { const b = readyBuild(opts); fn(b); return b; };
const am4 = { cpu: 'kestrel-7-580x', motherboard: 'aurora-b450m', ram: 'ddr4-16-3600' };

describe('boot state machine', () => {
  it('boots a complete build through every state in order', () => {
    const r = evaluateBoot(readyBuild());
    expect(r.outcome).toBe('os');
    expect(r.faults).toEqual([]);
    expect(r.events.map((e) => e.state)).toEqual(['STANDBY', 'POWER_BUTTON', 'POWER_VALIDATION', 'CPU_INIT', 'MEMORY_INIT', 'GRAPHICS_INIT', 'STORAGE_DETECT', 'POST_COMPLETE', 'BIOS_AVAILABLE', 'BOOT_SEARCH', 'OS_LOADING', 'OPERATIONAL']);
  });
  it('is deterministic', () => expect(evaluateBoot(readyBuild())).toEqual(evaluateBoot(readyBuild())));

  it('separates no AC power, PSU off and a missing 24-pin cable', () => {
    expect(evaluateBoot(mod((b) => { b.cables.ac = 'off'; })).finalState).toBe('NO_EXTERNAL_POWER');
    expect(evaluateBoot(mod((b) => { b.psuSwitch = false; })).finalState).toBe('PSU_OFF');
    const r = evaluateBoot(mod((b) => { b.cables.atx24 = 'off'; }));
    expect([r.outcome, r.stoppedBy, r.standby]).toEqual(['no-start', 'atx24', false]);
  });
  it('keeps standby power when only the front panel switch is missing', () => {
    const r = evaluateBoot(mod((b) => { b.cables.fpPower = 'off'; }));
    expect([r.outcome, r.stoppedBy, r.standby]).toEqual(['no-start', 'fp-power', true]);
    expect(evaluateBoot(mod((b) => { b.cables.fpPower = 'wrong'; })).stoppedBy).toBe('fp-power-wrong');
  });
  it('fails POST without a CPU', () => {
    const r = evaluateBoot(mod((b) => { delete b.slots.cpu; }));
    expect([r.outcome, r.stoppedBy, r.led]).toEqual(['post-fail', 'no-cpu', 'CPU']);
  });
  it('uses each board profile when EPS power is missing', () => {
    const eps = (opts: object) => evaluateBoot(mod((b) => { b.cables.eps1 = 'off'; }, opts));
    const aurora = eps({});
    expect([aurora.stoppedBy, aurora.led, aurora.fans, aurora.ledsSupported]).toEqual(['eps', 'CPU', 'spin', true]);
    expect(eps({ cpu: 'meridian-i5-136k', motherboard: 'summit-b760', ram: 'ddr4-16-3600' }).fans).toBe('twitch');
    expect(eps(am4).ledsSupported).toBe(false);
    expect(eps({ cpu: 'meridian-i5-136k', motherboard: 'summit-z790' }).code).toBe('00');
  });
  it('fails memory initialisation without RAM and beeps only on boards with a speaker', () => {
    const empty = (b: BuildConfiguration) => { delete b.slots.dimm2; delete b.slots.dimm4; };
    const r = evaluateBoot(mod(empty));
    expect([r.stoppedBy, r.led, r.beep]).toEqual(['no-ram', 'DRAM', null]);
    expect(evaluateBoot(mod(empty, am4)).beep).toBe('long-repeat');
  });
  it('boots with one loose module but reports less memory', () => {
    const r = evaluateBoot(mod((b) => { b.slots.dimm4!.seated = false; }));
    expect([r.outcome, r.detected.ramGb]).toEqual(['os', 16]);
  });
  it('treats a poor slot choice as slower, not broken', () => {
    const r = evaluateBoot(mod((b) => { b.slots.dimm1 = b.slots.dimm4; delete b.slots.dimm4; }));
    expect([r.outcome, r.detected.channels]).toEqual(['os', 1]);
    expect(r.faults.map((f) => f.id)).toContain('ram-slots');
  });
  it('uses integrated graphics when there is no graphics card', () => {
    const r = evaluateBoot(readyBuild({ gpu: null }));
    expect([r.outcome, r.detected.gpu]).toEqual(['os', 'igpu']);
  });
  it('has no picture without a card or integrated graphics', () => {
    const r = evaluateBoot(readyBuild({ ...am4, gpu: null }));
    expect([r.outcome, r.stoppedBy, r.led]).toEqual(['post-fail', 'no-graphics', 'VGA']);
    const go = evaluateBoot(readyBuild({ cpu: 'meridian-i3-121f', motherboard: 'summit-h610m', ram: 'ddr4-8-3200', cooler: 'breeze-stock-lga', gpu: null }));
    expect([go.outcome, go.finalState]).toEqual(['no-display', 'OPERATIONAL']);
  });
  it('needs auxiliary power only on cards that use it', () => {
    expect(evaluateBoot(mod((b) => { b.cables.gpuPower = 'off'; })).stoppedBy).toBe('gpu-power');
    expect(evaluateBoot(readyBuild({ gpu: 'vantage-g3' })).outcome).toBe('os');
  });
  it('tells a wrong display port apart from a broken computer', () => {
    const r = evaluateBoot(mod((b) => { b.displayTo = 'motherboard'; }));
    expect([r.outcome, r.finalState, r.stoppedBy, r.picture]).toEqual(['no-display', 'OPERATIONAL', 'display-port', false]);
    expect(evaluateBoot(mod((b) => { b.monitorInput = 'HDMI'; })).stoppedBy).toBe('monitor-input');
  });
  it('reaches the BIOS without storage or without an operating system', () => {
    const none = evaluateBoot(mod((b) => { delete b.slots.m2_1; b.osOn = []; }));
    expect([none.outcome, none.stoppedBy, none.biosAccessible]).toEqual(['no-boot-device', 'no-storage', true]);
    const blank = evaluateBoot(mod((b) => { b.osOn = []; }));
    expect([blank.stoppedBy, blank.detected.storage.length]).toEqual(['no-os', 1]);
  });
  it('needs both SATA data and SATA power', () => {
    const sata = { storage: { bay1: 'ssd-500' } };
    expect(evaluateBoot(readyBuild(sata)).outcome).toBe('os');
    expect(evaluateBoot(mod((b) => { b.cables.sataData1 = 'off'; }, sata)).stoppedBy).toBe('sata-data');
    expect(evaluateBoot(mod((b) => { b.cables.sataPower1 = 'off'; }, sata)).stoppedBy).toBe('sata-power');
  });
  it('does not detect a SATA drive in an NVMe-only slot', () => expect(evaluateBoot(readyBuild({ storage: { m2_1: 'm2-sata-500' } })).stoppedBy).toBe('m2-protocol'));
  it('needs new enough firmware for the CPU', () => expect(evaluateBoot(mod((b) => { b.firmware = 2; }, { cpu: 'kestrel-9-990x' })).stoppedBy).toBe('cpu-firmware'));
  it('fails memory training with an unstable profile', () => expect(evaluateBoot(mod((b) => { b.bios.memoryProfile = 'overclock'; })).stoppedBy).toBe('ram-unstable'));
  it('blocks power-on when a short circuit is possible', () => {
    const r = evaluateBoot(mod((b) => { b.standoffs = 'missing'; }));
    expect([r.outcome, r.stoppedBy]).toEqual(['blocked', 'short-risk']);
  });
  it('blocks a missing cooler, and shuts down in the controlled lesson', () => {
    const b = mod((x) => { delete x.slots.cooler; });
    expect(evaluateBoot(b).outcome).toBe('blocked');
    expect(evaluateBoot(b, { allowNoCooler: true }).outcome).toBe('thermal-shutdown');
  });
  it('does not treat a missing CMOS battery, front USB or case fans as a boot failure', () => {
    const r = evaluateBoot(mod((b) => { b.cmosBattery = false; b.cables.usb3 = 'off'; b.cables.fpPowerLed = 'wrong'; delete b.slots.fanRear; delete b.slots.fanFront1; delete b.slots.fanFront2; }));
    expect(r.outcome).toBe('os');
    expect(r.faults.map((f) => f.id)).toEqual(expect.arrayContaining(['cmos', 'front-usb', 'led-reversed', 'airflow']));
  });
  it('shows an intermittent storage fault on odd attempts only', () => {
    const b = mod((x) => { x.hidden = ['storage-intermittent']; }, { storage: { bay1: 'ssd-500' } });
    expect(evaluateBoot(b, { attempt: 1 }).outcome).toBe('no-boot-device');
    expect(evaluateBoot(b, { attempt: 2 }).outcome).toBe('os');
  });
  it('boots a ready build on every board', () => {
    const cpu = { AM4: 'kestrel-5-560g', AM5: 'kestrel-5-760', LGA1700: 'meridian-i5-136k', LGA1851: 'meridian-u5-245', LGA1200: '' };
    for (const mb of motherboards) {
      const itx = mb.form === 'ITX';
      const r = evaluateBoot(readyBuild({ motherboard: mb.id, cpu: cpu[mb.socket], ram: mb.memory === 'DDR4' ? 'ddr4-8-3200' : 'ddr5-16-5600', case: itx ? 'frame-mini' : 'frame-mid', psu: itx ? 'volt-sfx-600' : 'volt-650', cooler: mb.socket.startsWith('AM') ? 'breeze-stock-am' : 'breeze-stock-lga' }));
      expect([mb.id, r.outcome]).toEqual([mb.id, 'os']);
    }
  });
  it('explains every fault in both languages', () => {
    for (const f of Object.values(faults)) for (const k of ['title', 'symptom', 'cause', 'why', 'repair', 'prevention'] as const) {
      expect(f[k].en.length).toBeGreaterThan(5);
      expect(f[k].ms.length).toBeGreaterThan(5);
    }
    expect(diagnose(readyBuild())).toEqual([]);
  });
});
