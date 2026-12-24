'use client';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion, useSettings } from '@/store/settings';
import { M, blades, box, geo, labelMat, labelTexture, outline, plate } from '../gfx';
import type { V3 } from '../layout';
import { Bake, C, Many, X } from './primitives';

export type Spin = number;

/** A part that lights up. The colour follows the lighting setting: cool white, a slow colour cycle, or off. */
export function Glow({ g, p, rot, on, phase = 0, strength = 1 }: { g: THREE.BufferGeometry; p?: V3; rot?: V3; on: boolean; phase?: number; strength?: number }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cfd6e0', emissive: '#dfe9ff', emissiveIntensity: 0, roughness: 0.4 }), []);
  const t = useRef(on ? 9 : 0);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ invalidate }, raw) => {
    if (on && useSettings.getState().rgb === 'spectrum' && !prefersReducedMotion()) invalidate();
    const dt = Math.min(raw, 0.05); t.current = on ? t.current + dt : 0; const mode = useSettings.getState().rgb; const still = prefersReducedMotion();
    // One pass through the colours at start-up, then the chosen resting colour.
    const k = still ? 1 : THREE.MathUtils.smoothstep(t.current, 0.2, 3.2);
    if (mode === 'spectrum') mat.emissive.setHSL((phase * 0.35 + (still ? 0.55 : t.current * 0.045)) % 1, 0.95, 0.56); else mat.emissive.setHSL((0.62 + (1 - k)) % 1, 0.75 - 0.35 * k, 0.6 + 0.24 * k);
    mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, on && mode !== 'off' ? (mode === 'spectrum' ? 2.6 : 1.55) * strength : 0, 4, dt);
  });
  return <mesh geometry={g} material={mat} position={p} rotation={rot} />;
}

const sticker = (brand: string, note: string) => labelMat(`fanhub-${brand}`, () => labelTexture(`fanhub-${brand}`, 256, 256, { bg: '#e8ebef', fg: '#22262d', lines: [{ t: brand, s: brand.length > 6 ? 0.17 : 0.2, y: 0.42, x: 0.5, a: 'center' }, { t: note, s: 0.1, y: 0.6, x: 0.5, a: 'center', w: 500 }] }), 0.1, 0.45);

/** Fan with its frame. Air leaves on the strut side, at negative z. */
export function Fan({ size = 1.2, depth = 0.25, spin = 0, light = false, frame = true, lit, count = 9, brand = 'Breeze', note = '120 PWM' }: { size?: number; depth?: number; spin?: Spin; light?: boolean; frame?: boolean; lit?: boolean; count?: number; brand?: string; note?: string }) {
  const ref = useRef<THREE.Group>(null); const v = useRef(0);
  useFrame(({ invalidate }, dt) => { if (spin > 0 || v.current > 0.02) invalidate(); v.current = THREE.MathUtils.damp(v.current, spin, 1.6, Math.min(dt, 0.05)); if (ref.current) ref.current.rotation.z -= v.current * Math.min(dt, 0.05); });
  const R = size / 2 - 0.045; const ring = geo(`ring${R}`, () => new THREE.TorusGeometry(R + 0.012, 0.012, 8, 72)); const corner = size / 2 - 0.09;
  return (
    <group>
      {frame && (
        <Bake id={`fan${size},${depth}`}>
          <X g={plate(`fan${size},${depth}`, outline(size, size, 0.075), [{ c: [0, 0], r: R }, ...[1, -1].flatMap((x) => [1, -1].map((y) => ({ c: [x * corner, y * corner] as [number, number], r: 0.022 })))], depth, 0.012)} m={M.plastic} />
          <Many g={plate('fanpad', outline(0.15, 0.15, 0.03), [{ c: [0, 0], r: 0.024 }], 0.02)} m={M.rubberBlue} at={[1, -1].flatMap((x) => [1, -1].flatMap((y) => [1, -1].map((z): V3 => [x * corner, y * corner, z * (depth / 2 + 0.002)])))} shadow={false} />
          <Many g={box(R * 0.74, 0.04, 0.03, 0.008)} m={M.plastic} at={[0.42, 2.0, 3.58, 5.1].map((a): [V3, V3] => [[Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, -depth / 2 + 0.02], [0, 0, a + 0.18]])} shadow={false} />
          <C r={R * 0.33} h={0.05} p={[0, 0, -depth / 2 + 0.03]} rot={[Math.PI / 2, 0, 0]} m={M.plastic} seg={32} />
        </Bake>
      )}
      {lit !== undefined && <><Glow g={ring} p={[0, 0, depth / 2 + 0.003]} on={lit} /><Glow g={ring} p={[0, 0, -depth / 2 - 0.003]} on={lit} phase={0.5} /></>}
      <group ref={ref}>
        <mesh geometry={blades(R - 0.02, count, depth * 0.72)} material={light ? M.bladeLight : M.blade} castShadow />
        <C r={R * 0.33} r2={R * 0.34} h={depth * 0.7} p={[0, 0, 0.012]} rot={[Math.PI / 2, 0, 0]} m={M.plastic} seg={36} />
        <X g={geo(`hub${R}`, () => new THREE.CircleGeometry(R * 0.27, 36))} m={sticker(brand, note)} p={[0, 0, depth * 0.35 + 0.0135]} shadow={false} />
      </group>
    </group>
  );
}
