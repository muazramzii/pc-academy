'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Cooler } from '@/sim/types';
import { M, box, cyl, geo, labelMat, labelTexture, outline, plate, rect } from '../gfx';
import type { V3 } from '../layout';
import { Fan, Glow, type Spin } from './fan';
import { Bake, B, C, Many, Screw, X, mm } from './primitives';

const FLAT: V3 = [Math.PI / 2, 0, 0];
/** Same order as the screw plan: top left, top right, bottom left, bottom right. */
const CORNERS: [number, number][] = [[-1, 1], [1, 1], [-1, -1], [1, -1]];

/** One fin stack with its heat pipes. `x` is the centre of the stack along the airflow. */
function Stack({ x, w, wy, from, top, pipes }: { x: number; w: number; wy: number; from: number; top: number; pipes: number[] }) {
  const n = Math.round((top - from) / 0.024); const a = w / 2;
  // The saw-tooth leading edge is what most tower coolers use to cut fan noise.
  const teeth = Array.from({ length: 9 }, (_, i): [number, number] => [a - (i % 2 ? 0.03 : 0), wy / 2 - 0.06 - (i / 8) * (wy - 0.12)]);
  const fin = plate(`fin${w},${wy}`, [[-a, -wy / 2], [a - 0.04, -wy / 2], ...teeth.reverse(), [a - 0.04, wy / 2], [-a, wy / 2]], [], 0.007);
  return (
    <group position={[x, 0, 0]}>
      <Many g={fin} m={M.fin} at={Array.from({ length: n }, (_, i): V3 => [0, 0, from + i * 0.024])} />
      {[-1, 1].map((s) => <B key={s} s={[w * 0.7, 0.008, top - from]} p={[-0.01, s * wy / 2, (top + from) / 2]} m={M.fin} />)}
      <X g={plate(`lid${w},${wy}`, outline(w + 0.02, wy, 0.05), [], 0.026, 0.006)} m={M.plastic} p={[0, 0, top + 0.004]} />
      <Many g={cyl(0.034, 0.028, 0.03, 16)} m={M.nickel} at={pipes.flatMap((y) => [-1, 1].map((s): [V3, V3] => [[s * 0.075, y * wy, top + 0.026], FLAT]))} />
    </group>
  );
}

/** Heat pipe that leaves the base sideways and turns up into the fins. */
const pipe = (x: number, y: number, up: number) => geo(`hp${x},${y},${up}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, y * 0.45, 0.085), new THREE.Vector3(x * 0.55, y * 0.6, 0.09), new THREE.Vector3(x, y * 0.95, 0.24), new THREE.Vector3(x, y, 0.42), new THREE.Vector3(x, y, up),
], false, 'centripetal'), 28, 0.029, 10));

/** Fastener that sinks and turns as it is tightened. `k` runs from 0, loose, to 1, tight. */
const Fastener = ({ p, k, s }: { p: V3; k: number; s: number }) => <group position={[p[0], p[1], p[2] + (1 - k) * 0.055]} rotation={[0, 0, -k * Math.PI * 1.5]}><Screw p={[0, 0, 0]} s={s} /></group>;

export function CoolerModel({ part, spin = 0, explode = 0, film = false, block = false, lit, tight }: { part: Cooler; spin?: Spin; explode?: number; film?: boolean; block?: boolean; lit?: boolean; /** How far each fastener is turned in, 0 to 1. Left out when all are tight. */ tight?: number[] }) {
  const filmMesh = film ? <B s={[0.42, 0.42, 0.006]} p={[0, 0, -0.004]} m={M.film} /> : null;
  const glow = lit ?? spin > 0;
  if (part.type === 'stock') {
    const h = mm(part.heightMm);
    return (
      <group>
        {filmMesh}
        <Bake id={`stock${h}`}>
          <C r={0.2} h={0.06} p={[0, 0, 0.03]} rot={FLAT} m={M.copper} seg={40} />
          <C r={0.15} h={h * 0.5} p={[0, 0, h * 0.3]} rot={FLAT} m={M.alu} seg={32} />
          <Many g={box(0.3, 0.009, h * 0.5)} m={M.alu} at={Array.from({ length: 48 }, (_, i): [V3, V3] => { const a = (i / 48) * Math.PI * 2; return [[Math.cos(a) * 0.29, Math.sin(a) * 0.29, h * 0.32], [0, 0, a + 0.25]]; })} />
          {[1, -1].flatMap((x) => [1, -1].map((y) => <group key={`${x}${y}`} position={[x * 0.42, y * 0.42, 0]}><C r={0.035} h={h * 0.72} p={[0, 0, h * 0.3]} rot={FLAT} m={M.plastic} seg={14} /><C r={0.06} h={0.05} p={[0, 0, h * 0.62]} rot={FLAT} m={M.plastic} seg={18} /></group>))}
        </Bake>
        {CORNERS.map(([x, y], i) => <Fastener key={i} p={[x * 0.42, y * 0.42, h * 0.67]} s={1.3} k={tight?.[i] ?? 1} />)}
        <group position={[0, 0, h * 0.78 + explode * 0.5]}><Fan size={0.98} depth={0.2} spin={spin} count={7} /></group>
      </group>
    );
  }
  if (part.type === 'aio') {
    const lab = labelMat('pump', () => labelTexture('pump', 256, 256, { bg: '#11161d', fg: '#eef2f7', lines: [{ t: 'Breeze', s: 0.17, y: 0.46, x: 0.5, a: 'center' }, { t: 'Liquid', s: 0.09, y: 0.62, x: 0.5, a: 'center', w: 500 }] }), 0.1, 0.16);
    return (
      <group>
        {filmMesh}
        <Bake id="pumpbase">
          <X g={plate('coldplate', outline(0.56, 0.56, 0.04), [], 0.05, 0.006)} m={M.copper} p={[0, 0, 0.025]} />
          {[1, -1].flatMap((x) => [1, -1].map((y) => <group key={`${x}${y}`}><B s={[0.3, 0.07, 0.025]} p={[x * 0.32, y * 0.32, 0.062]} rot={[0, 0, x * y * 0.78]} m={M.zinc} /><C r={0.045} h={0.07} p={[x * 0.42, y * 0.42, 0.1]} rot={FLAT} m={M.gunmetal} seg={18} /></group>))}
        </Bake>
        {CORNERS.map(([x, y], i) => <Fastener key={i} p={[x * 0.42, y * 0.42, 0.14]} s={1.2} k={tight?.[i] ?? 1} />)}
        <group position={[0, 0, explode * 0.3]}>
          <Bake id="pumphead">
            <C r={0.33} r2={0.345} h={0.3} p={[0, 0, 0.2]} rot={FLAT} m={M.plastic} seg={56} />
            <C r={0.33} h={0.05} p={[0, 0, 0.4]} rot={FLAT} m={M.plastic} seg={56} />
            {[-0.1, 0.1].map((y) => <C key={y} r={0.065} h={0.09} p={[0.36, y, 0.2]} rot={[0, 0, Math.PI / 2]} m={M.gunmetal} seg={20} />)}
            <X g={geo('pumpface', () => new THREE.CircleGeometry(0.3, 48))} m={lab} p={[0, 0, 0.4262]} shadow={false} />
          </Bake>
          <Glow g={cyl(0.343, 0.343, 0.022, 56)} p={[0, 0, 0.364]} rot={FLAT} on={glow} />
        </group>
        {block && <group position={[0, 1.5 + explode * 0.4, 0.3]}><Radiator part={part} spin={spin} explode={explode} lit={glow} /></group>}
        {block && [-1, 1].map((k) => <Tube key={k} x={k * 0.1} end={part.radiatorMm === 360 ? 1.88 : 1.28} up={explode * 0.4} lift={explode * 0.3} n={k} />)}
      </group>
    );
  }
  const H = mm(part.heightMm); const small = part.heightMm < 140; const twin = !!part.twin; const wy = small ? 0.92 : twin ? 1.32 : 1.2; const top = H - 0.045; const from = 0.44;
  const rows = twin ? [-0.38, -0.23, -0.08, 0.08, 0.23, 0.38] : small ? [-0.25, 0, 0.25] : [-0.33, -0.11, 0.11, 0.33];
  const stacks = twin ? [-0.42, 0.42] : [0]; const w = twin ? 0.42 : 0.48;
  const fan = (x: number, k: number, push = 0) => (
    <group key={`f${k}`} position={[x + explode * push, 0, (top + from) / 2 + 0.03]} rotation={[0, Math.PI / 2, 0]}>
      <Fan size={small ? 0.92 : 1.2} spin={spin} light count={twin ? 7 : 9} />
      {/* Wire clips that hook the fan to the fins. */}
      {[-1, 1].map((s) => <C key={s} r={0.008} h={small ? 0.8 : 1.06} p={[0, s * (small ? 0.475 : 0.615), 0]} rot={[0, 0, Math.PI / 2]} m={M.nickel} seg={8} />)}
    </group>
  );
  return (
    <group>
      {filmMesh}
      <Bake id={`tower${part.id}`}>
        <X g={plate('cbase', outline(0.4, 0.44, 0.02), [], 0.05, 0.004)} m={M.nickel} p={[0, 0, 0.025]} /><B s={[0.36, twin ? 0.62 : 0.5, 0.09]} p={[0, 0, 0.1]} r={0.015} m={M.alu} />
        {stacks.flatMap((sx) => rows.flatMap((y) => [-1, 1].map((s) => <X key={`${sx}${y}${s}`} g={pipe(sx + s * 0.075, y * wy, top)} m={M.nickel} />)))}
        {stacks.map((x) => <Stack key={x} x={x} w={w} wy={wy} from={from} top={top} pipes={rows} />)}
        <B s={[0.1, 1.02, 0.03]} p={[0, 0, 0.17]} r={0.008} m={M.zinc} />
        {[-0.45, 0.45].map((y) => <group key={y}><C r={0.05} h={0.08} p={[0, y, 0.19]} rot={FLAT} m={M.gunmetal} seg={18} /></group>)}
      </Bake>
      {[0.45, -0.45].map((y, i) => <Fastener key={i} p={[0, y, 0.235]} s={1.3} k={tight?.[i] ?? 1} />)}
      {twin ? [fan(0.76, 0, 0.7), fan(0, 1)] : fan(0.375, 0, 0.7)}
    </group>
  );
}

/** Coolant hose from the pump head to the end tank of the radiator. */
function Tube({ x, end, up, lift, n }: { x: number; end: number; up: number; lift: number; n: number }) {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.3, x, 0.2 + lift), new THREE.Vector3(0.75, x, 0.24 + lift), new THREE.Vector3(end + 0.28 + n * 0.09, 0.45, 0.3), new THREE.Vector3(end + 0.26 + n * 0.09, 1.1 + up, 0.3 + n * 0.25), new THREE.Vector3(end + 0.08, 1.42 + up, 0.3 + n * 0.32),
  ]), 40, 0.055, 12), [x, end, up, lift, n]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={M.hose} castShadow />;
}

export function Radiator({ part, spin = 0, explode = 0, lit = false }: { part: Cooler; spin?: Spin; explode?: number; lit?: boolean }) {
  const n = part.radiatorMm === 360 ? 3 : 2; const L = n * 1.2;
  return (
    <group>
      <Bake id={`rad${n}`}>
        <X g={plate(`rad${n}`, outline(L + 0.34, 1.2, 0.03), [rect(0, 0, L, 1.06)], 0.27, 0.01)} m={M.plastic} rot={FLAT} />
        <Many g={box(0.008, 0.24, 1.06)} m={M.finDark} at={Array.from({ length: n * 42 }, (_, i): V3 => [-L / 2 + (i + 0.5) * (L / (n * 42)), 0, 0])} shadow={false} />
        <Many g={box(L, 0.2, 0.022)} m={M.gunmetal} at={Array.from({ length: 9 }, (_, i): V3 => [0, 0, -0.46 + i * 0.115])} shadow={false} />
      </Bake>
      {Array.from({ length: n }, (_, i) => <group key={i} position={[-L / 2 + 0.6 + i * 1.2, -0.262 - explode * 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}><Fan spin={spin} light lit={lit} /></group>)}
    </group>
  );
}
