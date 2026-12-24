'use client';
import type { RAM } from '@/sim/types';
import { M, box, labelMat, labelTexture, mat, plane, plate, rect } from '../gfx';
import type { V3 } from '../layout';
import { Glow } from './fan';
import { Bake, B, Hinge, Many, X } from './primitives';

const LEN = 1.33;
/** Look of each module: bare board, painted spreader, or spreader with a light bar. */
const STYLE: Record<string, { cover: string | null; metal: number; ink: string; bar?: boolean; accent?: string }> = {
  'ddr4-8-3200': { cover: null, metal: 0, ink: '#1a1c20' }, 'ddr4-16-3600': { cover: '#a92a2a', metal: 0.55, ink: '#f4e9e6' }, 'ddr5-16-5600': { cover: '#3a4049', metal: 0.7, ink: '#e4e8ee' },
  'ddr5-32-6000': { cover: '#cfd4da', metal: 0.8, ink: '#23272e', bar: true }, 'ddr5-16-7600': { cover: '#20232a', metal: 0.6, ink: '#e9c98a', bar: true, accent: '#c8894f' },
};
const FACE: [V3, V3] = [[Math.PI / 2, Math.PI / 2, 0], [Math.PI / 2, -Math.PI / 2, 0]];

export function RamModel({ part, explode = 0, lit = false }: { part: RAM; explode?: number; lit?: boolean }) {
  const h = part.size.h / 100; const ddr5 = part.gen === 'DDR5'; const notch = ddr5 ? 0.035 : 0.085; const st = STYLE[part.id] ?? STYLE['ddr5-16-5600'];
  const pcb = mat(st.cover ? 'rampcb' : 'rampcbG', { color: st.cover ? '#12181a' : '#17613f', roughness: 0.5 });
  const cover = st.cover ? mat(`ramc${part.id}`, { color: st.cover, metalness: st.metal, roughness: 0.42 }) : null;
  const face = labelMat(`ram${part.id}`, () => labelTexture(`ram${part.id}`, 1024, 220, { bg: st.cover ?? '#f1f2f4', fg: st.ink, lines: [{ t: 'Slate', s: 0.42, y: 0.5, x: 0.05 }, { t: `${part.gen}-${part.mts}`, s: 0.24, y: 0.36, x: 0.95, a: 'right' }, { t: `${part.gb} GB  CL${part.cl}  1.${ddr5 ? '1' : '2'} V`, s: 0.17, y: 0.66, x: 0.95, a: 'right', w: 500 }] }), st.metal * 0.7, 0.45);
  const top = h - (st.bar ? 0.055 : 0.0); const L = LEN / 2; const z0 = 0.07; const hh = top - z0;
  const pcbH = cover ? hh * 0.62 : h - 0.06; const shape: [number, number][] = [[-L + 0.02, 0], [L - 0.02, 0], [L - 0.02, hh * 0.62], [L - 0.12, hh], [0.2, hh], [0.12, hh * 0.86], [-0.12, hh * 0.86], [-0.2, hh], [-L + 0.12, hh], [-L + 0.02, hh * 0.62]];
  // Local axes match a slot: length on y, contact edge at the bottom of z.
  return (
    <group>
      <Bake id={`ram${part.id}`} off={explode > 0}>
        {/* The key notch splits the contact edge into two unequal parts. */}
        <B s={[0.012, L - notch - 0.012, 0.05]} p={[0, (L + notch + 0.012) / 2 - 0.004, 0.025]} m={pcb} /><B s={[0.012, L + notch - 0.012, 0.05]} p={[0, (-L + notch - 0.012) / 2 + 0.004, 0.025]} m={pcb} />
        <B s={[0.012, LEN - 0.01, pcbH]} p={[0, 0, 0.05 + pcbH / 2]} m={pcb} />
        <Many g={box(0.0138, 0.0064, 0.034)} m={M.gold} at={Array.from({ length: 122 }, (_, i): V3 => [0, -0.63 + i * 0.0104, 0.019]).filter((p) => Math.abs(p[1] - notch) > 0.02)} shadow={false} />
        <Many g={box(0.013, 0.105, 0.095, 0.003)} m={M.chip} at={[-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, i): V3 => [s * 0.0115, -0.56 + i * 0.16, Math.max(0.16, h * 0.52)]))} />
        {ddr5 && <B s={[0.014, 0.06, 0.05]} p={[0.011, 0.02, h * 0.3]} m={M.chip} />}
        <Many g={box(0.006, 0.012, 0.007)} m={M.ceramic} at={Array.from({ length: 26 }, (_, i): V3 => [0.008, -0.6 + i * 0.048, 0.085])} shadow={false} />
        {!cover && <X g={plane(0.9, 0.15)} m={face} p={[0.0185, 0.1, Math.max(0.16, h * 0.52)]} rot={FACE[0]} shadow={false} />}
        {cover && [1, -1].map((s, i) => (
          <group key={s} position={[s * explode * 0.22, 0, 0]}>
            <X g={plate(`rs${part.id}`, shape, [], 0.016, 0.004)} m={cover} p={[s * 0.027, 0, z0]} rot={FACE[i]} />
            <X g={plane(0.98, hh * 0.52)} m={face} p={[s * 0.0356, 0, z0 + hh * 0.42]} rot={FACE[i]} shadow={false} />
            {[-1, 1].map((q) => <B key={q} s={[0.006, 0.09, 0.012]} p={[s * 0.036, q * (L - 0.14), z0 + hh * 0.72]} rot={[q * 0.7, 0, 0]} m={st.accent ? mat('ramacc', { color: st.accent, metalness: 0.9, roughness: 0.3 }) : M.alu} />)}
          </group>
        ))}
        {cover && !st.bar && <group position={[0, 0, explode * 0.14]}><B s={[0.066, 0.86, 0.016]} p={[0, 0, h - 0.012]} r={0.006} m={cover} /></group>}
      </Bake>
      {st.bar && <group position={[0, 0, explode * 0.14]}><Glow g={box(0.05, LEN - 0.2, 0.06, 0.018)} p={[0, 0, h - 0.035]} on={lit} strength={0.8} /></group>}
    </group>
  );
}

export function DimmSlot({ open, second }: { open: boolean; second: boolean }) {
  const m = second ? mat('dimm2', { color: '#5d646e', roughness: 0.55 }) : M.plastic;
  return (
    <group>
      <Bake id={`dimm${second}`}>
        <X g={plate('dimm', rect(0, 0, 0.068, 1.44), [rect(0, 0.0, 0.018, 1.34)], 0.085, 0.004)} m={m} p={[0, 0, 0.0425]} />
        <Many g={box(0.004, 0.006, 0.05)} m={M.gold} at={Array.from({ length: 60 }, (_, i): V3 => [i % 2 ? 0.0085 : -0.0085, -0.63 + i * 0.0213, 0.05])} shadow={false} />
        {[-1, 1].map((s) => <B key={s} s={[0.074, 0.07, 0.1]} p={[0, s * 0.735, 0.05]} r={0.008} m={m} />)}
      </Bake>
      {[-1, 1].map((s) => <Hinge key={s} at={[0, s * 0.735, 0.05]} axis="x" angle={open ? -s * 0.55 : 0}><B s={[0.05, 0.036, 0.15]} p={[0, 0, 0.065]} r={0.01} m={M.white} /><B s={[0.05, 0.07, 0.022]} p={[0, s * 0.012, 0.135]} r={0.008} m={M.white} /></Hinge>)}
    </group>
  );
}
