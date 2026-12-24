import * as THREE from 'three';
import { findPart, getPart } from '@/data/hardware';
import { channelOf } from '@/sim/assembly';
import type { BuildConfiguration, CableId, Case, Motherboard, SlotId } from '@/sim/types';
import { VIEWS, type ViewId } from './views';

/*
 * One scene unit is 100 mm. Board space: origin at the board centre, x right, y up, z out of the PCB.
 * Case space: origin at the centre of the case floor, x toward the front panel, z toward the glass side.
 * Rendering, snapping, cameras and cables all read positions from here, so they cannot drift apart.
 */
export type V3 = [number, number, number];
export type V2 = [number, number];
const mm = (n: number) => n / 100;

export interface BoardLayout {
  w: number; h: number;
  socket: V2;
  dimms: Partial<Record<SlotId, V2>>;
  pcie: V2[];
  m2: V2[];
  battery: V2; chipset: V2;
  headers: Partial<Record<CableId, V2>>;
  leds: V2; standby: V2;
  holes: V2[];
}

export function boardLayout(mb: Motherboard): BoardLayout {
  const w = mm(mb.size.w); const h = mm(mb.size.l);
  const L = -w / 2; const R = w / 2; const T = h / 2; const B = -h / 2;
  if (mb.form === 'ITX') {
    return {
      w, h, socket: [L + 0.78, T - 0.62],
      dimms: { dimm2: [R - 0.3, 0.1], dimm4: [R - 0.18, 0.1] },
      pcie: [[L + 0.95, B + 0.12]], m2: [[L + 0.86, B + 0.36]],
      battery: [L + 0.2, B + 0.62], chipset: [L + 0.86, B + 0.36],
      headers: { atx24: [R - 0.06, -0.02], eps1: [L + 0.62, T - 0.06], cpuFan: [L + 1.02, T - 0.05], pump: [L + 1.2, T - 0.05], fpPower: [R - 0.14, T - 0.05], fpReset: [R - 0.14, T - 0.05], fpPowerLed: [R - 0.2, T - 0.05], fpHddLed: [R - 0.2, T - 0.05], usb3: [R - 0.05, -0.5], usbC: [R - 0.05, 0.5], hdAudio: [L + 0.14, B + 0.3], sataData1: [R - 0.32, B + 0.28], sataData2: [R - 0.2, B + 0.28], fanFront1: [R - 0.42, T - 0.05], fanFront2: [R - 0.42, T - 0.05], fanRear: [L + 1.36, T - 0.05], fanTop: [L + 1.36, T - 0.05] },
      leds: [R - 0.45, B + 0.45], standby: [R - 0.45, B + 0.32],
      holes: [[L + 0.1, T - 0.08], [R - 0.06, T - 0.08], [L + 0.1, B + 0.06], [R - 0.06, B + 0.06]],
    };
  }
  const four = mb.dimms === 4;
  const dx = four ? 0 : 0.06;
  const atx = mb.form === 'ATX';
  const pcieY = T - 1.72;
  return {
    w, h, socket: [L + 0.98, T - 0.76],
    dimms: four
      ? { dimm1: [L + 1.56, T - 0.78], dimm2: [L + 1.66, T - 0.78], dimm3: [L + 1.76, T - 0.78], dimm4: [L + 1.86, T - 0.78] }
      : { dimm2: [L + 1.6 + dx, T - 0.78], dimm4: [L + 1.72 + dx, T - 0.78] },
    pcie: atx ? [[L + 0.95, pcieY], [L + 0.95, pcieY - 0.82]] : [[L + 0.95, pcieY]],
    m2: mb.m2.length > 1 ? [[L + 1.02, T - 1.47], [L + 1.02, pcieY - 0.5]] : [[L + 1.02, T - 1.47]],
    battery: [L + 1.62, pcieY - 0.18], chipset: [R - 0.62, pcieY - (atx ? 0.62 : 0.3)],
    headers: {
      atx24: [R - 0.07, T - 1.02], eps1: [L + 0.5, T - 0.07], eps2: [L + 0.26, T - 0.07],
      cpuFan: [L + 1.24, T - 0.06], pump: [L + 1.42, T - 0.06],
      fanTop: [L + 0.84, T - 0.05], fanRear: [L + 0.62, pcieY + 0.62], fanFront1: [R - 0.05, T - 1.36], fanFront2: [R - 0.05, B + 0.52],
      fpPower: [R - 0.2, B + 0.06], fpReset: [R - 0.24, B + 0.06], fpPowerLed: [R - 0.28, B + 0.06], fpHddLed: [R - 0.32, B + 0.06],
      usb3: [R - 0.06, pcieY + 0.06], usbC: [R - 0.05, pcieY + 0.24], hdAudio: [L + 0.24, B + 0.06],
      sataData1: [R - 0.05, B + 0.9 - (atx ? 0 : 0.06)], sataData2: [R - 0.05, B + 0.74 - (atx ? 0 : 0.06)],
    },
    leds: [R - 0.1, T - 0.3], standby: [R - 0.1, T - 0.5],
    holes: atx
      ? [[L + 0.08, T - 0.1], [L + 1.32, T - 0.03], [R - 0.05, T - 0.1], [L + 0.08, 0.02], [L + 1.44, pcieY + 0.3], [R - 0.05, 0.02], [L + 0.08, B + 0.1], [L + 1.44, B + 0.1], [R - 0.05, B + 0.12]]
      : [[L + 0.08, T - 0.1], [L + 1.32, T - 0.03], [L + 0.08, 0.02], [L + 1.44, 0.02], [L + 0.08, B + 0.1], [L + 1.44, B + 0.1]],
  };
}

export interface CaseLayout {
  l: number; w: number; h: number;
  shroud: number; trayZ: number; boardZ: number;
  /** Bottom-left corner of the board area. */
  boardCorner: V2;
  fans: Record<'fanFront1' | 'fanFront2' | 'fanRear' | 'fanTop', V3>;
  bay1: V3; bay2: V3;
}

export function caseLayout(c: Case): CaseLayout {
  const l = mm(c.size.l); const w = mm(c.size.w); const h = mm(c.size.h);
  const mini = c.id === 'frame-mini';
  const shroud = mini ? 0.86 : 1.05;
  const trayZ = -w / 2 + 0.24;
  const boardZ = trayZ + 0.1;
  const bottom = shroud + (mini ? 0.2 : 0.16);
  const topOfBoard = bottom + (mini ? 1.7 : c.id === 'frame-micro' ? 2.44 : 3.05);
  const fx = l / 2 - 0.24;
  return {
    l, w, h, shroud, trayZ, boardZ, boardCorner: [-l / 2 + 0.16, topOfBoard],
    fans: {
      fanFront1: [fx, h - (mini ? 0.85 : 0.95), 0.05], fanFront2: [fx, h - (mini ? 2.05 : 2.2), 0.05],
      fanRear: [-l / 2 + 0.2, topOfBoard - 0.62, boardZ + 1.08], fanTop: [-0.55, h - 0.24, 0.12],
    },
    bay1: [mini ? 0.9 : l / 2 - 1.0, bottom + (mini ? 0.7 : 1.3), trayZ + 0.06],
    bay2: [l / 2 - 1.3, 0.34, 0],
  };
}

const BENCH: V3 = [-4.55, 0.16, 0.9];
export const boardMatrix = (b: BuildConfiguration, mbId?: string, inCase = b.boardInCase): THREE.Matrix4 => {
  const mb = findPart(mbId ?? b.slots.motherboard?.id, 'motherboard');
  const box = findPart(b.slots.case?.id, 'case');
  if (inCase && box) {
    const c = caseLayout(box); const bl = mb ? boardLayout(mb) : { w: 2.44, h: 3.05 };
    return new THREE.Matrix4().makeTranslation(c.boardCorner[0] + bl.w / 2, c.boardCorner[1] - bl.h / 2, c.boardZ);
  }
  return new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(...BENCH);
};

export interface Pose { matrix: THREE.Matrix4; normal: THREE.Vector3; size: V3 }

const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);

export const DESK: Record<'monitor' | 'keyboard' | 'mouse', V3> = { monitor: [6.1, 0, -1.1], keyboard: [5.6, 0.02, 2], mouse: [7.9, 0.02, 2.1] };

/** World pose of a mounting point. `id` is needed for points that depend on the part, such as the board itself. */
export function slotPose(b: BuildConfiguration, slot: SlotId, id?: string, place: 'bench' | 'case' = b.boardInCase ? 'case' : 'bench'): Pose {
  const partId = id ?? b.slots[slot]?.id;
  const p = partId ? getPart(partId) : undefined;
  const out = (matrix: THREE.Matrix4, normal: V3, size: V3): Pose => ({ matrix, normal: new THREE.Vector3(...normal), size });
  const mb = findPart(b.slots.motherboard?.id, 'motherboard');
  const box = findPart(b.slots.case?.id, 'case');
  const bm = boardMatrix(b);
  const onBoard = (local: THREE.Matrix4, size: V3): Pose => {
    const n = new THREE.Vector3(0, 0, 1).transformDirection(bm);
    return { matrix: bm.clone().multiply(local), normal: n, size };
  };
  if (slot === 'case') return out(at(0, 0, 0), [0, 1, 0], [4.6, 4.9, 2.2]);
  if (slot === 'monitor') return out(at(...DESK.monitor, 0, -0.32, 0), [0, 0, 1], [6.1, 4.5, 1.6]);
  if (slot === 'keyboard') return out(at(...DESK.keyboard, 0, -0.12, 0), [0, 1, 0], [3.6, 0.3, 1.3]);
  if (slot === 'mouse') return out(at(...DESK.mouse, 0, -0.12, 0), [0, 1, 0], [0.6, 0.35, 1.2]);
  if (slot === 'motherboard') {
    const m = findPart(partId, 'motherboard');
    const l = m ? boardLayout(m) : { w: 2.44, h: 3.05 };
    const mat = boardMatrix(b, partId, place === 'case');
    return { matrix: mat, normal: new THREE.Vector3(0, 0, 1).transformDirection(mat), size: [l.w, l.h, 0.3] };
  }
  if (mb) {
    const l = boardLayout(mb);
    if (slot === 'cpu') return onBoard(at(l.socket[0], l.socket[1], 0.07), [0.42, 0.42, 0.1]);
    if (slot === 'cooler') {
      const c = p?.category === 'cooler' ? p : undefined;
      const hgt = mm(c?.heightMm ?? 55);
      return onBoard(at(l.socket[0], l.socket[1], 0.12), c?.type === 'tower' ? [0.8, 1.2, hgt] : [1, 1, hgt]);
    }
    if (slot.startsWith('dimm')) {
      const d = l.dimms[slot] ?? [0, 0];
      return onBoard(at(d[0], d[1], 0.08), [0.09, 1.36, 0.4]);
    }
    if (slot === 'm2_1' || slot === 'm2_2') {
      const d = l.m2[slot === 'm2_1' ? 0 : 1] ?? [0, 0];
      return onBoard(at(d[0], d[1], 0.05), [0.84, 0.24, 0.06]);
    }
    if (slot === 'pcie1') return onBoard(at(-l.w / 2 - 0.09, l.pcie[0][1], 0.1), [p ? mm(p.size.l) : 2.4, 0.4, 1.2]);
  }
  if (box) {
    const c = caseLayout(box);
    if (slot === 'psu') {
      const s = p?.size ?? { l: 140, w: 150, h: 86 };
      return out(at(-c.l / 2 + 0.06 + mm(s.l) / 2, 0.08 + mm(s.h) / 2, 0), [0, 0, 1], [mm(s.l), mm(s.h), mm(s.w)]);
    }
    if (slot === 'bay1') return out(at(...c.bay1), [0, 0, 1], [0.72, 1.02, 0.1]);
    if (slot === 'bay2') return out(at(...c.bay2), [0, 0, 1], [1.5, 0.28, 1.04]);
    if (slot === 'fanTop') return out(at(...c.fans.fanTop, -Math.PI / 2, 0, 0), [0, 0, 1], [1.2, 1.2, 0.25]);
    if (slot === 'fanRear') return out(at(...c.fans.fanRear, 0, -Math.PI / 2, 0), [0, 0, 1], [1.2, 1.2, 0.25]);
    if (slot === 'fanFront1' || slot === 'fanFront2') return out(at(...c.fans[slot], 0, Math.PI / 2, 0), [0, 0, 1], [1.2, 1.2, 0.25]);
  }
  return out(at(0, 1, 0), [0, 0, 1], [1, 1, 1]);
}

export const posOf = (m: THREE.Matrix4) => new THREE.Vector3().setFromMatrixPosition(m);

export interface CableEnd { pos: THREE.Vector3; normal: THREE.Vector3 }

/** The fan hub sits on the cable side of the tray. */
export function hubPose(b: BuildConfiguration): THREE.Vector3 | null {
  const box = findPart(b.slots.case?.id, 'case'); if (!box || !b.fanHub) return null;
  const c = caseLayout(box); return new THREE.Vector3(c.l / 2 - 1.55, c.h * 0.56, c.trayZ - 0.1);
}
const HUB_PORT: Partial<Record<CableId, number>> = { fanFront1: 0.24, fanFront2: 0.12, fanRear: 0, fanTop: -0.12, hubPower: -0.28 };

/** Where a cable plugs in at its destination. */
export function cableTarget(b: BuildConfiguration, id: CableId): CableEnd | null {
  const mb = findPart(b.slots.motherboard?.id, 'motherboard');
  const box = findPart(b.slots.case?.id, 'case');
  const bm = boardMatrix(b);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const Z = v(0, 0, 1);
  if (id === 'ac') return box ? { pos: v(-caseLayout(box).l / 2 - 0.02, 0.4, 0.4), normal: v(-1, 0, 0) } : null;
  if (id === 'monitorPower') return { pos: v(DESK.monitor[0], 1.2, DESK.monitor[2] - 0.4), normal: v(0, 0, -1) };
  const hub = hubPose(b); const port = HUB_PORT[id];
  if (hub && port !== undefined) return { pos: v(hub.x + port, hub.y - 0.1, hub.z - 0.05), normal: v(0, -1, 0) };
  if (id === 'gpuPower') {
    const g = findPart(b.slots.pcie1?.id, 'gpu');
    if (!g || !mb) return null;
    const p = posOf(slotPose(b, 'pcie1').matrix);
    return { pos: v(p.x + mm(g.size.l) * 0.72, p.y - 0.08, p.z + mm(g.size.w) + 0.02), normal: Z };
  }
  if (id === 'sataPower1' || id === 'sataPower2') {
    const slot = id === 'sataPower1' ? 'bay1' : 'bay2';
    if (!b.slots[slot]) return null;
    const p = posOf(slotPose(b, slot).matrix);
    return slot === 'bay1' ? { pos: p.add(v(-0.1, -0.53, 0.02)), normal: v(0, -1, 0) } : { pos: p.add(v(-0.75, 0, 0.12)), normal: v(-1, 0, 0) };
  }
  if (!mb) return null;
  const l = boardLayout(mb);
  if (id === 'display') {
    const gpu = b.displayTo === 'gpu' && b.slots.pcie1;
    const p = gpu ? posOf(slotPose(b, 'pcie1').matrix).add(v(-0.05, -0.08, 0.5)) : v(-l.w / 2 - 0.02, l.h / 2 - 0.95, 0.2).applyMatrix4(bm);
    return { pos: p, normal: v(-1, 0, 0) };
  }
  if (id === 'keyboard' || id === 'mouse' || id === 'network') {
    const y = id === 'network' ? 0.72 : id === 'keyboard' ? 0.36 : 0.5;
    return { pos: v(-l.w / 2 - 0.02, l.h / 2 - y, 0.16).applyMatrix4(bm), normal: v(-1, 0, 0) };
  }
  const h = l.headers[id];
  if (!h) return null;
  const big = id === 'atx24' ? 0.16 : id === 'eps1' || id === 'eps2' ? 0.14 : id === 'usb3' ? 0.1 : 0.07;
  return { pos: v(h[0], h[1], big).applyMatrix4(bm), normal: Z.transformDirection(bm) };
}

/** Where a cable starts: power supply, case panel, fan, cooler or drive. */
export function cableSource(b: BuildConfiguration, id: CableId): THREE.Vector3 | null {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const box = findPart(b.slots.case?.id, 'case');
  if (id === 'ac') return v(-3.4, 0.03, -2.4);
  if (id === 'monitorPower') return v(7.6, 0.03, -2.6);
  if (id === 'display') return v(DESK.monitor[0] - 0.4, 1.3, DESK.monitor[2] - 0.35);
  if (id === 'keyboard') return v(DESK.keyboard[0] - 0.2, 0.1, DESK.keyboard[2] - 0.65);
  if (id === 'mouse') return v(DESK.mouse[0], 0.1, DESK.mouse[2] - 0.6);
  if (id === 'network') return v(-4.4, 0.03, -2.6);
  if (id === 'cpuFan' || id === 'pump') {
    if (!b.slots.cooler) return null;
    const p = slotPose(b, 'cooler');
    const tower = findPart(b.slots.cooler.id, 'cooler')?.type === 'tower';
    return posOf(p.matrix).add(v(0.36, 0.35, tower ? 0.5 : 0.25).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(p.matrix)));
  }
  if (!box) return null;
  const c = caseLayout(box);
  if (id === 'fanFront1' || id === 'fanFront2' || id === 'fanRear' || id === 'fanTop') return b.slots[id] ? v(...c.fans[id]).add(v(0, -0.55, -0.55)) : null;
  if (id === 'sataData1' || id === 'sataData2') {
    const s = id === 'sataData1' ? 'bay1' : 'bay2';
    if (!b.slots[s]) return null;
    const p = posOf(slotPose(b, s).matrix);
    return s === 'bay1' ? p.add(v(0.2, -0.53, 0.02)) : p.add(v(-0.75, 0, -0.3));
  }
  if (['fpPower', 'fpReset', 'fpPowerLed', 'fpHddLed', 'usb3', 'usbC', 'hdAudio'].includes(id)) return v(c.l / 2 - 0.35, c.h - 0.14, c.trayZ + 0.1);
  if (!b.slots.psu) return null;
  const s = slotPose(b, 'psu');
  const p = posOf(s.matrix);
  const row: Partial<Record<CableId, V2>> = { atx24: [0.22, -0.4], eps1: [0.22, 0], eps2: [0.22, 0.2], gpuPower: [0.02, 0.35], sataPower1: [-0.2, -0.3], sataPower2: [-0.2, 0.1], hubPower: [0.1, -0.5] };
  const r = row[id] ?? [0, 0];
  return v(p.x + s.size[0] / 2, p.y + r[0], r[1]);
}

/** Control points for a cable. Routed cables pass behind the tray, loose ones cross the front. */
export function cablePath(b: BuildConfiguration, id: CableId, attached: boolean, lift = 0): THREE.Vector3[] | null {
  const from = cableSource(b, id);
  const end = cableTarget(b, id);
  if (!from || !end) return null;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const tip = end.pos.clone();
  if (!attached) tip.addScaledVector(end.normal, 0.42).add(v(end.normal.x ? 0 : 0.26, -0.24, 0));
  else if (lift) tip.addScaledVector(end.normal, lift);
  const out = tip.clone().addScaledVector(end.normal, 0.3);
  const box = findPart(b.slots.case?.id, 'case');
  if (['ac', 'monitorPower', 'network'].includes(id)) return [from, v((from.x + out.x) / 2, 0.05, (from.z + out.z) / 2 - 0.3), out.clone().setY(Math.max(0.1, out.y - 0.15)), out, tip];
  if (id === 'display' || id === 'keyboard' || id === 'mouse') return [from, v(from.x - 0.3, 0.06, -1.9), v(0, 0.04, -2.3), v(-2.9, 0.06, -1.7), out.clone().add(v(-0.25, -0.35, 0)), out, tip];
  if (id === 'cpuFan' || id === 'pump') return [from, from.clone().lerp(tip, 0.5).addScaledVector(end.normal, 0.18), out.clone().addScaledVector(end.normal, -0.12), tip];
  if (!box) return null;
  const c = caseLayout(box);
  // Loose ends hang from the cable opening beside their connector.
  const routed = b.routed.includes(id) || (!attached && !!b.slots.motherboard && b.boardInCase);
  const back = c.trayZ - 0.09;
  if (b.fanHub && HUB_PORT[id] !== undefined) {
    const low = v(tip.x, tip.y - 0.35, back);
    if (id === 'hubPower') return [from, v(from.x + 0.2, from.y, back), v(from.x + 0.3, c.shroud + 0.1, back), low, tip];
    return b.routed.includes(id) ? [from, v(from.x - 0.25, from.y, back), low, tip] : [from, from.clone().lerp(tip, 0.4).setZ(c.boardZ + 0.75), v(tip.x + 0.4, c.boardCorner[1] - 1, c.boardZ + 0.4), v(c.l / 2 - 1, tip.y, back), low, tip];
  }
  const front = c.boardZ + 1.25;
  if (id === 'sataPower2' || id === 'sataData2') return id === 'sataPower2' ? [from, from.clone().lerp(tip, 0.5).add(v(0, 0.1, 0)), out, tip] : [from, v(from.x - 0.2, 0.5, back), v(tip.x + 0.3, tip.y - 0.3, routed ? back : c.boardZ + 0.4), out, tip];
  const isFan = id.startsWith('fan');
  const isPanel = ['fpPower', 'fpReset', 'fpPowerLed', 'fpHddLed', 'usb3', 'usbC', 'hdAudio'].includes(id);
  if (routed) {
    const mb = boardLayout(findPart(b.slots.motherboard!.id, 'motherboard')!);
    const right = c.boardCorner[0] + mb.w + 0.16;
    const via = channelOf(b, id); const bottom = c.boardCorner[1] - mb.h - 0.1;
    const gx = via === 'side' ? right : Math.min(right - 0.1, Math.max(c.boardCorner[0] + 0.15, tip.x));
    const gy = via === 'top' ? c.boardCorner[1] + 0.14 : via === 'low' && !id.startsWith('sata') ? bottom : id === 'gpuPower' ? tip.y - 0.35 : Math.min(c.boardCorner[1] - 0.2, Math.max(bottom + 0.3, tip.y));
    if (via === 'low' && id.startsWith('sata')) { const hole = [v(right, tip.y, back), v(right, tip.y, c.trayZ + 0.12)]; return [from, v(from.x + 0.1, from.y - 0.2, back), ...hole, out, tip]; }
    const start = isPanel || isFan ? [from, v(from.x - 0.3, from.y - 0.1, back)] : [from, v(from.x + 0.22, from.y, back + 0.2), v(from.x + 0.3, c.shroud, back)];
    const hole = [v(gx, gy, back), v(gx, gy, c.trayZ + 0.12)];
    return [...start, ...hole, out, tip];
  }
  if (isFan) return [from, from.clone().lerp(tip, 0.5).setZ(c.boardZ + 0.75), out, tip];
  const start = isPanel ? [from, v(from.x - 0.4, from.y - 0.7, front - 0.5)] : [from, v(from.x + 0.35, from.y + 0.2, front - 0.6), v(from.x + 0.4, c.shroud + 0.35, front - 0.2)];
  return [...start, v((start.at(-1)!.x + tip.x) / 2, (start.at(-1)!.y + tip.y) / 2, front), out, tip];
}

export interface View { pos: V3; target: V3; /** Used instead when the view is taller than it is wide. */ narrow?: { pos: V3; target: V3 } }
/** The bench before the first part: the mat and the tools on it, not the wall behind. */
export const EMPTY_BENCH: View = { pos: [-0.8, 8.4, 13], target: [-1.3, 0.7, 0], narrow: { pos: [-1.6, 8.6, 12.4], target: [-1.8, 0.6, 0] } };
export const HOME: View = { pos: [3.1, 4.7, 14.6], target: [1.5, 2.1, 0], narrow: { pos: [1.9, 4.4, 13.2], target: [0.2, 2.2, 0] } };

/** Camera view for a slot or cable. */
export function focusView(b: BuildConfiguration, f: { slot?: SlotId; cable?: CableId }, place?: 'bench' | 'case'): View {
  if (f.cable) {
    const t = cableTarget(b, f.cable);
    if (!t) return HOME;
    const n = t.normal;
    const p = t.pos.clone().addScaledVector(n, 2.9).add(new THREE.Vector3(n.x ? 0.4 : 0.8, n.y ? 0.4 : 0.8, n.z ? 0.2 : 1.2));
    return { pos: p.toArray() as V3, target: t.pos.toArray() as V3 };
  }
  const slot = f.slot!;
  if (slot === 'case') return HOME;
  // A board in hand can go to the bench or straight into the case, so show both.
  if (slot === 'motherboard' && !b.slots.motherboard && b.slots.case) return place === 'case' ? HOME : { pos: [-1.6, 6.4, 12.6], target: [-1.9, 1.7, 0.2] };
  if (slot === 'monitor' || slot === 'keyboard' || slot === 'mouse') return { pos: [4.7, 3.6, 7.6], target: [5.7, 1.7, -0.4] };
  const pose = slotPose(b, slot, undefined, place);
  const t = posOf(pose.matrix);
  const big = slot === 'motherboard' ? 5.6 : slot === 'psu' ? 5 : slot === 'pcie1' ? 4.4 : slot.startsWith('fan') || slot.startsWith('bay') ? 4.8 : slot === 'cooler' ? 4 : 2.9;
  if (slot === 'pcie1') t.x += 1.1;
  const flat = pose.normal.y > 0.5;
  const p = t.clone().addScaledVector(pose.normal, big).add(flat ? new THREE.Vector3(0.3, 0, big * 0.6) : new THREE.Vector3(big * 0.28, big * 0.24, 0));
  return { pos: p.toArray() as V3, target: t.toArray() as V3 };
}

export function cameraView(b: BuildConfiguration, id: ViewId): View {
  const h = findPart(b.slots.case?.id, 'case'); const y = (h ? caseLayout(h).h : 4.9) * 0.48; const t: V3 = [0, y, 0];
  switch (id) {
    case 'left': return { pos: [0, y + 0.5, 13], target: t };
    case 'front': return { pos: [7.4, y + 1.1, 6.6], target: [0.6, y, 0.2] };
    case 'rear': return { pos: [-9.8, y + 0.9, 5], target: [-0.9, y, 0] };
    case 'right': return { pos: [-0.8, y + 0.7, -12.5], target: t };
    case 'top': return { pos: [0, y + 12, 3.6], target: t };
    case 'iso': return { pos: [6.6, y + 5.2, 11], target: [0.3, y, 0] };
    default: {
      const v = VIEWS.find((q) => q.id === id)!;
      return focusView(b, v.cable ? { cable: v.cable } : { slot: v.slot });
    }
  }
}

/** Moves an outline box so that it surrounds the part and not its mounting point. */
export const ghostOffset = (slot: SlotId, s: V3): V3 => {
  if (slot === 'pcie1') return [s[0] / 2, -0.14, s[2] / 2];
  if (slot === 'case' || slot === 'monitor' || slot === 'keyboard' || slot === 'mouse') return [0, s[1] / 2, 0];
  if (slot === 'psu' || slot.startsWith('fan') || slot.startsWith('bay')) return [0, 0, 0];
  if (slot === 'motherboard') return [0, 0, 0.05];
  return [0, 0, s[2] / 2];
};
