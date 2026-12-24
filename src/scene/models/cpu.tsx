'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { CPU } from '@/sim/types';
import { M, box, contactMat, geo, labelMat, labelTexture, mat, plane, plate, rect } from '../gfx';
import type { V3 } from '../layout';
import { Bake, B, C, Hinge, Many, X, mm } from './primitives';

const triangle = (k: string, s: number) => geo(k, () => new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(s, 0), new THREE.Vector2(0, s)])));

/** Square with notches cut into its sides, like the heat spreader of a socket AM5 processor. */
function notched(w: number, h: number, at: number[], deep: number, wide: number): [number, number][] {
  const out: [number, number][] = [];
  const side = (len: number, put: (a: number, b: number) => [number, number]) => { out.push(put(-len / 2, 0)); for (const q of at) { const c = q * len; out.push(put(c - wide / 2, 0), put(c - wide / 2, deep), put(c + wide / 2, deep), put(c + wide / 2, 0)); } };
  side(w, (a, b) => [a, -h / 2 + b]); side(h, (a, b) => [w / 2 - b, a]); side(w, (a, b) => [-a, h / 2 - b]); side(h, (a, b) => [-w / 2 + b, -a]);
  return out;
}

export function CpuModel({ part, explode = 0 }: { part: CPU; explode?: number }) {
  const w = mm(part.size.w); const h = mm(part.size.l); const lga = part.package === 'LGA'; const am5 = part.socket === 'AM5'; const intel = part.socket.startsWith('LGA');
  const lab = labelMat(`ihs${part.id}`, () => labelTexture(`ihs${part.id}`, 512, 512, { bg: '#d3d6da', fg: '#5b6068', lines: [
    { t: part.name.split(' ')[0], s: 0.14, y: 0.27, x: 0.5, a: 'center' }, { t: part.name.split(' ').slice(1).join(' '), s: 0.105, y: 0.43, x: 0.5, a: 'center', w: 500 },
    { t: part.socket, s: 0.065, y: 0.63, x: 0.5, a: 'center', w: 500 }, { t: `${part.year}  PCA-${part.cores}C${part.threads}T`, s: 0.05, y: 0.74, x: 0.5, a: 'center', w: 500 }] }), 0.75, 0.34);
  const iw = w * 0.84; const ih = h * 0.84; const cut = 0.022;
  const pins = useMemo<V3[]>(() => (lga ? [] : Array.from({ length: 24 * 24 }, (_, i): V3 => [(i % 24 - 11.5) * w / 26, (Math.floor(i / 24) - 11.5) * h / 26, -0.025]).filter((p) => (Math.abs(p[0]) > w * 0.17 || Math.abs(p[1]) > h * 0.17) && !(p[0] < -w * 0.4 && p[1] < -h * 0.4))), [lga, w, h]);
  // Two keying notches near the top edge. They only line up with the socket one way round.
  const body = plate(`sub${part.id}`, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h * 0.27], [w / 2 - cut, h * 0.27], [w / 2 - cut, h * 0.33], [w / 2, h * 0.33], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, h * 0.33], [-w / 2 + cut, h * 0.33], [-w / 2 + cut, h * 0.27], [-w / 2, h * 0.27]], [], 0.016);
  return (
    <Bake id={`cpu${part.id}`} off={explode > 0}>
      <X g={body} m={M.fibre} />
      <X g={plane(w * 0.95, h * 0.95)} m={contactMat(lga)} p={[0, 0, -0.0085]} rot={[0, Math.PI, 0]} />
      {pins.length > 0 && <Many g={geo('pin', () => new THREE.CylinderGeometry(0.0024, 0.0018, 0.036, 6).rotateX(Math.PI / 2))} m={M.gold} at={pins} shadow={false} />}
      <X g={triangle('tri', 0.05)} m={M.gold} p={[-w / 2 + 0.006, -h / 2 + 0.006, 0.0095]} shadow={false} />
      {!intel && <Many g={box(0.013, 0.007, 0.008)} m={M.ceramic} at={am5 ? [-1, 1].flatMap((s) => [-0.105, -0.085, 0.085, 0.105].flatMap((q): V3[] => [[s * (iw / 2 - 0.006), q, 0.011], [q, s * (ih / 2 - 0.006), 0.011]])) : [-1, 1].flatMap((s) => [-0.12, -0.06, 0, 0.06, 0.12].map((y): V3 => [s * (w / 2 - 0.016), y, 0.01]))} shadow={false} />}
      <B s={[w * 0.36, h * 0.3, 0.012]} p={[0, 0, 0.014 + explode * 0.09]} m={mat('die', { color: '#5d7bb8', metalness: 0.85, roughness: 0.12 })} />
      <group position={[0, 0, explode * 0.24]}>
        {intel ? <><X g={plate(`ihsb${part.id}`, rect(0, 0, iw, ih), [], 0.012, 0.002)} m={M.nickel} p={[0, 0, 0.014]} /><X g={plate(`ihst${part.id}`, rect(0, 0, iw * 0.84, ih * 0.92), [], 0.022, 0.005)} m={M.nickel} p={[0, 0, 0.026]} /></>
          : <X g={am5 ? plate(`ihs${part.id}`, notched(iw, ih, [-0.24, 0.24], 0.03, 0.05), [], 0.028, 0.004) : plate(`ihs${part.id}`, rect(0, 0, iw, ih), [], 0.028, 0.007)} m={M.nickel} p={[0, 0, 0.023]} />}
        <X g={plane(iw * 0.74, ih * 0.76)} m={lab} p={[0, 0, 0.0376]} shadow={false} />
      </group>
    </Bake>
  );
}

export function Socket({ part, open, hasCpu }: { part: { socket: string }; open: boolean; hasCpu: boolean }) {
  const pga = part.socket === 'AM4'; const intel = part.socket.startsWith('LGA1');
  const w = intel ? 0.375 : 0.4; const h = intel ? 0.45 : 0.4; const frame = pga ? mat('sockPga', { color: '#e6dfc8', roughness: 0.6 }) : M.plastic;
  return (
    <group>
      <Bake id={`sock${part.socket}`}>
        <X g={plate(`sock${intel}`, rect(0, 0, w + 0.14, h + 0.16), [rect(0, 0, w + 0.012, h + 0.012)], 0.055, 0.004)} m={frame} p={[0, 0, 0.0275]} />
        <X g={plane(w + 0.012, h + 0.012)} m={contactMat(!pga)} p={[0, 0, 0.02]} />
        {/* The keys that match the two notches of the processor. */}
        {[-1, 1].map((s) => <B key={s} s={[0.02, 0.022, 0.05]} p={[s * (w / 2 + 0.004), h * 0.3, 0.03]} m={frame} />)}
        <X g={triangle('tri2', 0.04)} m={M.gold} p={[-w / 2 - 0.056, -h / 2 - 0.066, 0.0565]} shadow={false} />
        {/* Mounting frame for the cooler, with a threaded post at each corner. */}
        {!intel && [-1, 1].map((s) => <group key={s}><B s={[0.86, 0.09, 0.05]} p={[0, s * 0.44, 0.03]} r={0.012} m={M.plastic} /><B s={[0.16, 0.04, 0.06]} p={[0, s * 0.485, 0.045]} r={0.01} m={M.plastic} /></group>)}
        {[1, -1].flatMap((x) => [1, -1].map((y) => <C key={`${x}${y}`} r={0.026} h={0.05} p={[x * (intel ? 0.375 : 0.4), y * (intel ? 0.375 : 0.44), 0.045]} rot={[Math.PI / 2, 0, 0]} m={M.zinc} seg={14} />))}
      </Bake>
      {!pga && (
        <Hinge at={[0, h / 2 + 0.09, 0.06]} axis="x" angle={open ? -1.95 : 0}>
          <X g={plate(`load${intel}`, [[-w / 2 - 0.08, 0], [-w / 2 - 0.08, -h - 0.14], [-w * 0.2, -h - 0.18], [w * 0.2, -h - 0.18], [w / 2 + 0.08, -h - 0.14], [w / 2 + 0.08, 0]], [rect(0, -(h + 0.18) / 2, w * 0.86, h * 0.86)], 0.018, 0.004)} m={M.zinc} p={[0, 0, hasCpu ? 0.022 : 0.012]} />
        </Hinge>
      )}
      <Hinge at={[w / 2 + 0.11, h / 2 + 0.04, 0.05]} axis="x" angle={open ? -1.75 : 0}>
        <C r={0.012} h={h + 0.16} p={[0, -(h + 0.16) / 2, 0]} m={M.nickel} seg={12} />
        <B s={[0.07, 0.022, 0.022]} p={[0.03, -(h + 0.16), 0]} r={0.008} m={M.nickel} />
      </Hinge>
    </group>
  );
}
