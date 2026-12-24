'use client';
import * as THREE from 'three';
import type { PSU } from '@/sim/types';
import { M, box, cyl, geo, labelMat, labelTexture, outline, pinMat, plane, plate } from '../gfx';
import type { V3 } from '../layout';
import { Fan, type Spin } from './fan';
import { Bake, B, C, Many, Screw, X, mm } from './primitives';

export function PsuModel({ part, spin = 0, explode: e = 0, on = false }: { part: PSU; spin?: Spin; explode?: number; on?: boolean }) {
  const L = mm(part.size.l); const H = mm(part.size.h); const W = mm(part.size.w); const fr = Math.min(L, W) * 0.43;
  const lab = labelMat(`psu${part.id}`, () => labelTexture(`psu${part.id}`, 900, 520, { bg: '#20252c', fg: '#f3f6fa', accent: part.efficiency.includes('Gold') || part.efficiency.includes('Platinum') ? '#d4a441' : '#7f8b9a', lines: [{ t: 'Volt', s: 0.2, y: 0.2 }, { t: `${part.watts} W`, s: 0.27, y: 0.48 }, { t: part.efficiency, s: 0.085, y: 0.7, w: 500 }, { t: part.modular === 'none' ? 'Fixed cables' : 'Fully modular', s: 0.075, y: 0.8, w: 500 }] }));
  // Rating plate on the far side, as on a real unit.
  const plateMat = labelMat(`psur${part.id}`, () => labelTexture(`psur${part.id}`, 900, 420, { bg: '#e9ecf0', fg: '#1f2937', lines: [{ t: `Volt ${part.watts} W`, s: 0.13, y: 0.14 }, { t: '100-240 V~  50-60 Hz', s: 0.075, y: 0.32, w: 500 }, { t: '+12 V    +5 V    +3.3 V    -12 V    +5 VSB', s: 0.07, y: 0.5 }, { t: 'Do not remove this cover. No user-serviceable parts inside.', s: 0.062, y: 0.86, w: 600 }] }));
  const port = (y: number, z: number, c: number, r: number, t: string) => (
    <group key={`${y}${z}`} position={[L / 2 + 0.012, y, z]} rotation={[0, Math.PI / 2, 0]}>
      <B s={[c * 0.042 + 0.02, r * 0.045 + 0.02, 0.036]} r={0.006} m={M.plastic} /><X g={plane(c * 0.04, r * 0.043)} m={pinMat(c, r)} p={[0, 0, 0.0185]} shadow={false} />
      <X g={plane(0.2, 0.034)} m={labelMat(`pp${t}`, () => labelTexture(`pp${t}`, 320, 54, { bg: '#24272c', fg: '#cbd5e1', lines: [{ t, s: 0.72, y: 0.55, x: 0.5, a: 'center' }] }))} p={[0, -r * 0.0225 - 0.032, 0.0006]} shadow={false} />
    </group>
  );
  return (
    <group>
      <Bake id={`psu${part.id}${e > 0}`} off={e > 0}>
        <X g={plate(`psubox${L}${W}`, outline(L, W, 0.03), [], H - 0.04, 0.012)} m={M.steel} p={[0, 0.02, 0]} rot={[Math.PI / 2, 0, 0]} />
        <X g={plane(L * 0.84, H * 0.72)} m={lab} p={[0, 0.02, W / 2 + 0.002]} shadow={false} /><X g={plane(L * 0.84, H * 0.6)} m={plateMat} p={[0, 0.02, -W / 2 - 0.002]} rot={[0, Math.PI, 0]} shadow={false} />
        {e > 0 && <>
          <B s={[L * 0.92, 0.016, W * 0.9]} p={[0, H / 2 - 0.09, 0]} m={M.fibre} />
          <B s={[0.36, 0.3, 0.34]} p={[0.05, H / 2 - 0.26, 0.05]} r={0.02} m={M.copper} /><B s={[0.42, 0.24, 0.2]} p={[0.05, H / 2 - 0.26, 0.05]} r={0.01} m={M.plastic} />
          <Many g={cyl(0.13, 0.13, 0.36, 24)} m={M.aluDark} at={[[-L * 0.3, H / 2 - 0.29, -W * 0.22], [-L * 0.3, H / 2 - 0.29, W * 0.02]]} />
          <Many g={cyl(0.05, 0.05, 0.2, 14)} m={M.alu} at={[0, 1, 2, 3, 4].map((i): V3 => [L * 0.36, H / 2 - 0.2, -W * 0.3 + i * 0.14])} />
          <Many g={box(L * 0.4, 0.34, 0.02)} m={M.alu} at={[[0, H / 2 - 0.27, -W * 0.3], [0, H / 2 - 0.27, W * 0.33]]} />
        </>}
      </Bake>
      <group position={[0, -e * 0.5, 0]}>
        <Bake id={`psugrille${fr}${H}`}>
          <X g={plate(`psub${L}${W}`, outline(L, W, 0.03), [{ c: [0, 0], r: fr }], 0.03, 0.004)} m={M.steel} p={[0, -H / 2 + 0.005, 0]} rot={[Math.PI / 2, 0, 0]} />
          {[0.2, 0.36, 0.52, 0.68, 0.84, 1].map((k) => <X key={k} g={geo(`tr${fr}${k}`, () => new THREE.TorusGeometry(fr * k, 0.008, 6, 56))} m={M.gunmetal} p={[0, -H / 2 - 0.012, 0]} rot={[Math.PI / 2, 0, 0]} />)}
          <B s={[fr * 2, 0.012, 0.018]} p={[0, -H / 2 - 0.012, 0]} m={M.gunmetal} /><B s={[0.018, 0.012, fr * 2]} p={[0, -H / 2 - 0.012, 0]} m={M.gunmetal} />
          <C r={fr * 0.2} h={0.014} p={[0, -H / 2 - 0.014, 0]} m={M.gunmetal} seg={28} />
        </Bake>
        <group position={[0, -H / 2 + 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}><Fan size={fr * 2.1} depth={0.12} spin={spin} frame={false} count={11} /></group>
      </group>
      <group position={[-L / 2 - 0.004, 0, 0]}>
        <Bake id={`psurear${L}${H}`}>
          <X g={plane(W * 0.92, H * 0.86)} m={M.honeycomb} rot={[0, -Math.PI / 2, 0]} p={[-0.003, 0.02, 0]} shadow={false} />
          <B s={[0.02, 0.4, 0.62]} p={[0, 0.02, W * 0.3 - 0.13]} r={0.008} m={M.steel} />
          <B s={[0.03, 0.26, 0.32]} p={[-0.006, 0.02, W * 0.3]} r={0.01} m={M.plastic} /><B s={[0.03, 0.18, 0.24]} p={[-0.01, 0.02, W * 0.3]} r={0.03} m={M.rubber} />
          <Many g={box(0.03, 0.045, 0.02)} m={M.nickel} at={[[-0.014, 0.06, W * 0.3], [-0.014, 0, W * 0.3 - 0.07], [-0.014, 0, W * 0.3 + 0.07]]} shadow={false} />
          <B s={[0.03, 0.2, 0.13]} p={[-0.006, 0.02, W * 0.3 - 0.32]} m={M.plastic} />
          {[[H / 2 - 0.07, W / 2 - 0.07], [H / 2 - 0.07, -W / 2 + 0.07], [-H / 2 + 0.14, W / 2 - 0.07], [-H / 2 + 0.1, -W / 2 + 0.07]].map(([y, z]) => <Screw key={`${y}${z}`} p={[-0.012, y, z]} rot={[0, 0, Math.PI / 2]} />)}
        </Bake>
        <B s={[0.03, 0.16, 0.1]} p={[-0.02, 0.02, W * 0.3 - 0.32]} rot={[0, 0, on ? 0.16 : -0.16]} m={M.rubber} />
        <B s={[0.006, 0.05, 0.012]} p={[-0.036, on ? 0.055 : -0.02, W * 0.3 - 0.32]} rot={[0, 0, on ? 0.16 : -0.16]} m={M.white} />
      </group>
      {part.modular !== 'none' && <Bake id={`psuports${L}${W}`}>{port(0.22, -0.4 * W / 1.5, 10, 2, 'MAIN')}{port(0.22, 0.05, 4, 2, 'CPU')}{port(0.22, 0.32, 4, 2, 'CPU 2')}{port(0.02, 0.05, 4, 2, 'PCIe')}{port(0.02, 0.32, 4, 2, 'PCIe 2')}{port(-0.2, -0.35 * W / 1.5, 6, 1, 'SATA')}{port(-0.2, 0.02, 6, 1, 'SATA 2')}{port(-0.2, 0.36 * W / 1.5, 6, 1, 'SATA 3')}</Bake>}
    </group>
  );
}
