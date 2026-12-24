import { findPart, getPart } from '@/data/hardware';
import { emptyBuild } from './build';
import { attachmentPoints, connectors } from './connectors';
import type { BuildConfiguration, CableId, SlotId } from './types';

const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const oneOf = <T extends string>(v: unknown, list: readonly T[], or: T): T => (list.includes(v as T) ? (v as T) : or);
const known = (id: unknown): id is string => { try { return typeof id === 'string' && !!getPart(id); } catch { return false; } };

/**
 * Turns anything read from storage or a file into a valid build, or null when it is not one.
 * Fields added after version 1 get their defaults, and values that make no sense are dropped.
 */
export function readBuild(raw: unknown): BuildConfiguration | null {
  if (!obj(raw) || !obj(raw.slots) || !obj(raw.cables)) return null;
  const d = emptyBuild(); const bool = (k: keyof BuildConfiguration) => (typeof raw[k] === 'boolean' ? (raw[k] as boolean) : (d[k] as boolean));
  const slotIds = attachmentPoints.map((a) => a.slot); const cableIds = connectors.map((c) => c.id);
  const slots: BuildConfiguration['slots'] = {};
  for (const point of attachmentPoints) {
    const s = raw.slots[point.slot]; if (!obj(s) || !known(s.id) || getPart(s.id).category !== point.accepts) continue;
    slots[point.slot] = { id: s.id, seated: s.seated === true, secured: s.secured === true };
  }
  // Parts were stored but none of them can be read, so there is nothing to restore.
  if (Object.keys(raw.slots).length && !Object.keys(slots).length) return null;
  const cables: BuildConfiguration['cables'] = {};
  for (const id of cableIds) { const v = raw.cables[id]; if (v !== undefined) cables[id] = oneOf(v, ['off', 'partial', 'on', 'wrong'] as const, 'off'); }
  const list = <T>(v: unknown, ok: (x: unknown) => boolean): T[] => (Array.isArray(v) ? [...new Set(v.filter(ok))] as T[] : []);
  const bios = obj(raw.bios) ? raw.bios : {}; const dirs = obj(raw.fanDirection) ? raw.fanDirection : {}; const speeds = obj(raw.fanSpeed) ? raw.fanSpeed : {};
  const fans = ['fanFront1', 'fanFront2', 'fanRear', 'fanTop'] as const; const drives = ['m2_1', 'm2_2', 'bay1', 'bay2'] as const;
  const ties = bool('cableTies'); const dab = obj(raw.pasteDab) && ['x', 'y', 'amount'].every((k) => Number.isFinite((raw.pasteDab as Record<string, unknown>)[k])) ? (raw.pasteDab as unknown as BuildConfiguration['pasteDab']) : null;
  const turns: BuildConfiguration['turns'] = {};
  if (obj(raw.turns)) for (const id of slotIds) { const v = raw.turns[id]; if (Array.isArray(v)) turns[id] = v.filter((n) => Number.isInteger(n) && n >= 0 && n < 9).slice(0, 18); }
  const channels: BuildConfiguration['channels'] = {};
  if (obj(raw.channels)) for (const id of cableIds) { const v = raw.channels[id]; if (v === 'top' || v === 'side' || v === 'low') channels[id] = v; }
  const order = list<BuildConfiguration['bios']['bootOrder'][number]>(bios.bootOrder, (x) => ([...drives, 'usb'] as unknown[]).includes(x));
  return {
    slots, cables, channels, turns,
    routed: list<CableId>(raw.routed, (x) => (cableIds as unknown[]).includes(x)),
    cableTies: ties, anchors: Array.isArray(raw.anchors) ? list<number>(raw.anchors, (x) => [0, 1, 2, 3].includes(x as number)) : ties ? [0, 1, 2, 3] : [],
    boardInCase: bool('boardInCase') && !!slots.case && !!slots.motherboard, socketOpen: bool('socketOpen'),
    paste: oneOf(raw.paste, ['none', 'little', 'good', 'excess', 'uneven'] as const, 'none'), pasteDab: dab, unevenPressure: bool('unevenPressure'),
    coolerFilm: bool('coolerFilm'), standoffs: oneOf(raw.standoffs, ['none', 'correct', 'missing', 'extra'] as const, 'none'),
    ioShield: bool('ioShield'), slotCoversOpen: bool('slotCoversOpen'), m2Heatsink: bool('m2Heatsink'), sidePanel: bool('sidePanel'),
    psuSwitch: bool('psuSwitch'), psuFanBlocked: bool('psuFanBlocked'), foreignCables: bool('foreignCables'),
    displayTo: oneOf(raw.displayTo, ['gpu', 'motherboard'] as const, 'gpu'), displayCable: oneOf(raw.displayCable, ['DP', 'HDMI'] as const, 'DP'), monitorInput: oneOf(raw.monitorInput, ['DP', 'HDMI'] as const, 'DP'),
    fanDirection: Object.fromEntries(fans.map((f) => [f, oneOf(dirs[f], ['intake', 'exhaust'] as const, d.fanDirection[f])])) as BuildConfiguration['fanDirection'],
    fanSpeed: Object.fromEntries(fans.map((f) => [f, typeof speeds[f] === 'number' && Number.isFinite(speeds[f]) ? Math.max(0, Math.min(1, speeds[f] as number)) : 1])) as BuildConfiguration['fanSpeed'],
    fanHub: bool('fanHub'), usb: oneOf(raw.usb, ['none', 'installer', 'data'] as const, 'none'),
    osOn: list<(typeof drives)[number]>(raw.osOn, (x) => (drives as readonly unknown[]).includes(x) && !!slots[x as SlotId]),
    firmware: Number.isInteger(raw.firmware) ? (raw.firmware as number) : findPart(slots.motherboard?.id, 'motherboard')?.shipsWithFirmware ?? 0,
    bios: {
      memoryProfile: oneOf(bios.memoryProfile, ['auto', 'rated', 'overclock'] as const, 'auto'), fanCurve: oneOf(bios.fanCurve, ['silent', 'balanced', 'performance'] as const, 'balanced'),
      bootOrder: [...order, ...d.bios.bootOrder.filter((x) => !order.includes(x))], bootFallback: bios.bootFallback !== false, sataEnabled: bios.sataEnabled !== false,
      clockOffsetMin: Number.isFinite(bios.clockOffsetMin) ? (bios.clockOffsetMin as number) : 0,
    },
    cmosBattery: raw.cmosBattery !== false,
    hidden: list(raw.hidden, (x) => ['psu-dead', 'ram-defective', 'storage-intermittent', 'dust'].includes(x as string)),
  };
}
