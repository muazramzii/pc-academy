'use client';
import * as THREE from 'three';
import type { BuildConfiguration, Case, Motherboard } from '@/sim/types';
import { M, box, caseFinish, emissive, geo, outline, plane, plate, rect } from '../gfx';
import { boardLayout, caseLayout, type V3 } from '../layout';
import { Bake, B, C, Many, Screw, Slide, X } from './primitives';

export interface CaseState { covers?: boolean; standoffs?: BuildConfiguration['standoffs']; ioShield?: boolean; panel?: boolean; on?: boolean; ledOk?: boolean; board?: Motherboard; hasPsu?: boolean; pressed?: boolean; /** Removes the panel behind the motherboard tray. */ backOff?: boolean; solidPanel?: boolean }

export function CaseModel({ part, state = {}, explode: e = 0, panelOffset, onPower }: { part: Case; state?: CaseState; explode?: number; panelOffset?: V3; onPower?: () => void }) {
  const c = caseLayout(part); const { l, h, w } = c; const t = 0.03; const f = caseFinish(part.id);
  const top = c.boardCorner[1]; const itx = part.id === 'frame-mini'; const bl = state.board ? boardLayout(state.board) : null; const bx = c.boardCorner[0];
  const slots = itx ? 2 : part.id === 'frame-micro' ? 4 : 7; const pcieTop = itx ? c.shroud + 0.34 : top - 1.72; const wBoard = itx ? 1.7 : 2.44;
  const holes = bl ? bl.holes.map(([x, y]): V3 => [bx + bl.w / 2 + x, top - bl.h / 2 + y, c.trayZ + 0.05]) : [];
  const st = state.standoffs ?? 'none';
  const stand = st === 'none' ? [] : st === 'missing' ? holes.filter((_, i) => i % 2 === 0) : st === 'extra' ? [...holes, [bx + 0.7, top - 1.2, c.trayZ + 0.05] as V3, [bx + 1.1, top - 1.9, c.trayZ + 0.05] as V3] : holes;
  const backHoles = [
    rect(c.boardZ + 0.22, top - 0.76, 0.46, itx ? 1.14 : 1.46), { c: [c.fans.fanRear[2], c.fans.fanRear[1]] as [number, number], r: 0.56 },
    rect(c.boardZ + 0.68, pcieTop - (slots - 1) * 0.1 + 0.02, 1.2, slots * 0.203), rect(0, 0.52, Math.min(1.46, w - 0.24), itx ? 0.62 : 0.84),
  ];
  const grommets: [number, number, number, number][] = [[bx + 0.5, top + 0.13, 0.5, 0.12], [bx + wBoard + 0.16, top - 0.9, 0.16, 0.7], [bx + wBoard + 0.16, top - (itx ? 1.4 : 2), 0.16, itx ? 0.3 : 0.6]];
  const io = [l / 2 - 0.3, h + 0.02 + e * 0.55, 0.62 * w / 2.2] as V3;
  return (
    <group>
      <Bake id={`case${part.id}`}>
        <B s={[l, t, w]} p={[0, 0.05, 0]} m={f.shell} />
        <Many g={box(0.3, 0.05, 0.16, 0.02)} m={M.rubber} at={[1, -1].flatMap((x) => [1, -1].map((z): V3 => [x * (l / 2 - 0.35), 0.015, z * (w / 2 - 0.2)]))} />
        <X g={plate(`back${part.id}`, [[-w / 2, 0.05], [w / 2, 0.05], [w / 2, h], [-w / 2, h]], backHoles, t)} m={f.shell} p={[-l / 2, 0, 0]} rot={[0, -Math.PI / 2, 0]} />
        <mesh geometry={geo(`rfan${part.id}`, () => new THREE.RingGeometry(0.05, 0.56, 40))} material={M.honeycomb} position={[-l / 2 + 0.01, c.fans.fanRear[1], c.fans.fanRear[2]]} rotation={[0, -Math.PI / 2, 0]} />
        <X g={plate(`tray${part.id}`, [[-l / 2, c.shroud], [l / 2 - 0.4, c.shroud], [l / 2 - 0.4, h - 0.05], [-l / 2, h - 0.05]], [rect(bx + 0.98, top - 0.76, 0.9, 0.9), ...grommets.map(([x, y, a, b]) => rect(x, y, a, b))], 0.02)} m={f.tray} p={[0, 0, c.trayZ]} />
        {/* Rubber grommets with a slit, where cables pass behind the tray. */}
        {grommets.map(([x, y, a, b]) => <X key={`${x}${y}`} g={plate(`grom${a}${b}`, outline(a + 0.05, b + 0.05, 0.05), [outline(a - 0.05, b - 0.05, 0.03)], 0.034, 0.006)} m={M.rubber} p={[x, y, c.trayZ]} />)}
        <Many g={box(0.09, 0.02, 0.022, 0.004)} m={f.tray} at={[0.5, 1.2, 1.9].flatMap((k): V3[] => [[bx + wBoard + 0.32, top - k, c.trayZ + 0.014], [bx + wBoard - 0.5, top - k - 0.1, c.trayZ - 0.014]])} shadow={false} />
        <X g={plate(`shr${part.id}`, rect(0, 0, l - 0.1, w - 0.1), [rect(bx + wBoard * 0.55 - 0.05, -w * 0.22, 0.7, 0.16), rect(0.75, -w * 0.22, 0.4, 0.16), ...Array.from({ length: 6 }, (_, i) => rect(-l / 2 + 0.7 + i * 0.16, w * 0.18, 0.07, 0.62))], 0.02)} m={f.tray} p={[0, c.shroud, 0]} rot={[Math.PI / 2, 0, 0]} />
        {!itx && <group position={[c.bay2[0], c.bay2[1], 0]}><X g={plate('cageP', rect(0, 0, 1.56, 1.14), [rect(-0.35, 0, 0.5, 0.7), rect(0.35, 0, 0.5, 0.7)], 0.02)} m={f.tray} p={[0, -0.18, 0]} rot={[Math.PI / 2, 0, 0]} /><X g={plate('cageP', rect(0, 0, 1.56, 1.14), [rect(-0.35, 0, 0.5, 0.7), rect(0.35, 0, 0.5, 0.7)], 0.02)} m={f.tray} p={[0, 0.2, 0]} rot={[Math.PI / 2, 0, 0]} /><B s={[0.02, 0.36, 1.14]} p={[0.78, 0.01, 0]} m={f.tray} /><Many g={box(0.06, 0.3, 0.02, 0.005)} m={M.blue} at={[[-0.72, 0.01, 0.56], [0.66, 0.01, 0.56]]} /></group>}
        {/* Bracket for a 2.5 inch drive on the tray. */}
        <X g={plate('ssdbr', outline(0.84, 1.14, 0.06), [outline(0.44, 0.6, 0.04)], 0.016)} m={f.tray} p={[c.bay1[0], c.bay1[1], c.trayZ + 0.02]} />
        <Many g={box(0.02, 0.05, w - 0.1)} m={f.shell} at={[[-l / 2 + 0.04, h - 0.04, 0], [l / 2 - 0.08, h - 0.04, 0]]} />
        {[0.2, h - 0.2].map((y) => [-1, 1].map((s) => <Screw key={`${y}${s}`} p={[-l / 2 - 0.02, y, s * (w / 2 - 0.06)]} rot={[0, 0, Math.PI / 2]} s={1.7} />))}
        <B s={[0.02, slots * 0.203 + 0.05, 0.03]} p={[-l / 2 - 0.02, pcieTop - (slots - 1) * 0.1 + 0.02, c.boardZ + 1.33]} m={f.shell} />
      </Bake>
      {!state.backOff && <B s={[l, h - 0.05, 0.02]} p={[0, h / 2 + 0.02, -w / 2 - e * 0.8]} m={f.shell} />}
      <group position={[0, h + e * 0.55, 0]}>
        <X g={plate(`top${part.id}`, outline(l, w, 0.04), [rect(-0.3, 0, l * 0.66, w * 0.66)], t)} m={f.shell} rot={[Math.PI / 2, 0, 0]} />
        <mesh geometry={plane(l * 0.68, w * 0.68)} material={f.mesh} position={[-0.3, 0.016 + e * 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        <mesh geometry={plane(l * 0.67, w * 0.67)} material={f.filter} position={[-0.3, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      </group>
      <group position={[l / 2 + e * 0.7, 0, 0]}>
        <Bake id={`cfront${part.id}`}><X g={plate(`front${part.id}`, [[-w / 2, 0.05], [w / 2, 0.05], [w / 2, h + 0.015], [-w / 2, h + 0.015]], [rect(0, h * 0.52, w * 0.78, h * 0.78)], 0.08, 0.012)} m={f.trim} rot={[0, Math.PI / 2, 0]} /><Many g={box(0.02, h * 0.78, 0.02)} m={f.trim} at={[-0.25, 0, 0.25].map((k): V3 => [0.014, h * 0.52, k * w * 0.78])} /></Bake>
        <mesh geometry={plane(w * 0.79, h * 0.79)} material={f.mesh} position={[0.006, h * 0.52, 0]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={plane(w * 0.76, h * 0.76)} material={f.filter} position={[-0.05 - e * 0.25, h * 0.52, 0]} rotation={[0, Math.PI / 2, 0]} />
      </group>
      <group position={io}>
        <group onClick={onPower ? (ev) => { ev.stopPropagation(); onPower(); } : undefined}>
          <C r={0.085} h={0.03} p={[0, state.pressed ? 0.004 : 0.014, 0]} m={M.alu} seg={32} />
          <mesh geometry={geo('pwr', () => new THREE.TorusGeometry(0.098, 0.009, 8, 40))} material={state.on && state.ledOk ? emissive('#ffffff', 2.5) : M.grey} position={[0, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]} />
        </group>
        <Bake id="frontio"><C r={0.035} h={0.02} p={[0, 0.006, -0.17]} m={M.grey} seg={20} />{[-0.32, -0.5].map((z) => <group key={z}><B s={[0.07, 0.01, 0.15]} p={[0, -0.002, z]} m={M.nickel} /><B s={[0.05, 0.014, 0.13]} p={[0, 0, z]} m={M.rubber} /><B s={[0.018, 0.015, 0.1]} p={[-0.008, 0, z]} m={M.blue} /></group>)}<B s={[0.048, 0.01, 0.1]} p={[0, -0.002, -0.67]} r={0.004} m={M.nickel} /><B s={[0.026, 0.014, 0.08]} p={[0, 0, -0.67]} m={M.rubber} /><C r={0.034} h={0.012} p={[0, 0, -0.82]} m={M.nickel} seg={20} /><C r={0.02} h={0.016} p={[0, 0, -0.82]} m={M.rubber} seg={18} /></Bake>
      </group>
      <group position={[-l / 2 - 0.005, 0, 0]}>{Array.from({ length: slots }, (_, i) => (state.covers && i < 2 ? null : <mesh key={i} geometry={plate('cover', outline(1.16, 0.17, 0.01), Array.from({ length: 7 }, (_, k) => rect(-0.42 + k * 0.14, 0, 0.09, 0.06)), 0.014)} material={M.zinc} rotation={[0, -Math.PI / 2, 0]} position={[0, pcieTop - i * 0.203 + 0.02, c.boardZ + 0.68]} castShadow />))}</group>
      {state.ioShield && <mesh geometry={plate(`ios${itx}`, rect(0, 0, 0.46, itx ? 1.14 : 1.46), [rect(0, 0, 0.36, itx ? 1.04 : 1.3)], 0.012)} material={M.zinc} position={[-l / 2 - 0.012, top - 0.76, c.boardZ + 0.22]} rotation={[0, -Math.PI / 2, 0]} />}
      <Many g={geo('standoff', () => new THREE.CylinderGeometry(0.036, 0.036, 0.085, 6).rotateX(Math.PI / 2))} m={M.brass} at={stand} />
      <Slide to={panelOffset ?? [0, 0, state.panel ? e * 2.4 : 2.6]} speed={4} visible={!!panelOffset || !!state.panel}>
        <group position={[0, h / 2 + 0.02, w / 2]}>
          <B s={[l - 0.03, h - 0.07, 0.035]} m={state.solidPanel ? f.shell : M.glass} castShadow={!!state.solidPanel} />
          {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => <group key={`${x}${y}`} position={[x * (l / 2 - 0.14), y * (h / 2 - 0.16), 0]}><C r={0.055} h={0.05} p={[0, 0, 0.03]} rot={[Math.PI / 2, 0, 0]} m={M.alu} seg={24} /><C r={0.065} h={0.012} p={[0, 0, 0.02]} rot={[Math.PI / 2, 0, 0]} m={M.rubber} seg={24} /></group>)}
        </group>
      </Slide>
    </group>
  );
}
