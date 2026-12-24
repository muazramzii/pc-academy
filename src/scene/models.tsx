'use client';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { getPart } from '@/data/hardware';
import { prefersReducedMotion } from '@/store/settings';
import type { BuildConfiguration, CPU, Case, Cooler, GPU, Motherboard, PSU, RAM, Storage } from '@/sim/types';
import { M, blades, box, canvasTexture, contactMat, cyl, emissive, geo, labelMat, labelTexture, mat, pcbTexture, pinMat, plane, plate, rect } from './gfx';
import { boardLayout, caseLayout, type V3 } from './layout';

const mm = (n: number) => n / 100;
type G = ThreeElements['group'];

export function B({ s, p, m, r = 0, rot, ...rest }: { s: V3; p?: V3; m: THREE.Material; r?: number; rot?: V3 } & Omit<ThreeElements['mesh'], 'scale'>) {
  return <mesh geometry={box(s[0], s[1], s[2], r)} material={m} position={p} rotation={rot} castShadow receiveShadow {...rest} />;
}
function C({ r, r2, h, p, m, rot, seg }: { r: number; r2?: number; h: number; p?: V3; m: THREE.Material; rot?: V3; seg?: number }) {
  return <mesh geometry={cyl(r, r2 ?? r, h, seg)} material={m} position={p} rotation={rot} castShadow receiveShadow />;
}

/** Many copies of one mesh. */
export function Many({ g, m, at, shadow = true }: { g: THREE.BufferGeometry; m: THREE.Material; at: (V3 | [V3, V3])[]; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const key = JSON.stringify(at);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    (JSON.parse(key) as typeof at).forEach((a, i) => {
      const nested = Array.isArray(a[0]);
      o.position.set(...((nested ? a[0] : a) as V3));
      o.rotation.set(...((nested ? a[1] : [0, 0, 0]) as V3));
      o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [key]);
  return <instancedMesh key={at.length} ref={ref} args={[g, m, at.length]} castShadow={shadow} receiveShadow />;
}

/** Rotates its children toward an angle, for levers, clips and plates. */
function Hinge({ at, axis, angle, children }: { at: V3; axis: 'x' | 'y' | 'z'; angle: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => { const g = ref.current!; g.rotation[axis] = THREE.MathUtils.damp(g.rotation[axis], angle, 9, Math.min(dt, 0.05)); });
  return <group position={at}><group ref={ref}>{children}</group></group>;
}

/** Slides its children to an offset, for exploded views and insertion. */
export function Slide({ to, speed = 7, children, ...rest }: { to: V3; speed?: number; children: ReactNode } & Omit<G, 'position'>) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const p = ref.current!.position; const d = Math.min(dt, 0.05);
    p.x = THREE.MathUtils.damp(p.x, to[0], speed, d); p.y = THREE.MathUtils.damp(p.y, to[1], speed, d); p.z = THREE.MathUtils.damp(p.z, to[2], speed, d);
  });
  return <group ref={ref} {...rest}>{children}</group>;
}

const Screw = ({ p, rot = [Math.PI / 2, 0, 0], s = 1 }: { p: V3; rot?: V3; s?: number }) => (
  <group position={p} rotation={rot} scale={s}><C r={0.032} h={0.018} m={M.nickel} seg={14} /><B s={[0.036, 0.004, 0.008]} p={[0, 0.0095, 0]} m={M.plastic} /><B s={[0.008, 0.004, 0.036]} p={[0, 0.0095, 0]} m={M.plastic} /></group>
);

// ---------- Fans ----------

export type Spin = number;
/** Light ring of a case fan. It runs once through the colours at start-up, then rests on cool white. */
function LightRing({ r, z, on }: { r: number; z: number; on: boolean }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#15171c', emissive: '#dfe9ff', emissiveIntensity: 0, roughness: 0.5 }), []);
  const t = useRef(on ? 9 : 0); const still = useMemo(() => on && prefersReducedMotion(), [on]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05); t.current = on ? t.current + dt : 0;
    const k = still ? 1 : THREE.MathUtils.smoothstep(t.current, 0.2, 3.2);
    mat.emissive.setHSL((0.62 + (1 - k)) % 1, 0.75 - 0.35 * k, 0.6 + 0.24 * k);
    mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, on ? 1.5 : 0, 4, dt);
  });
  return <mesh material={mat} position={[0, 0, z]} geometry={geo(`ring${r}`, () => new THREE.TorusGeometry(r, 0.011, 8, 72))} />;
}

export function Fan({ size = 1.2, depth = 0.25, spin = 0, light = false, frame = true, lit }: { size?: number; depth?: number; spin?: Spin; light?: boolean; frame?: boolean; lit?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const v = useRef(0);
  useFrame((_, dt) => { v.current = THREE.MathUtils.damp(v.current, spin, 1.6, Math.min(dt, 0.05)); if (ref.current) ref.current.rotation.z -= v.current * Math.min(dt, 0.05); });
  const R = size / 2 - 0.045;
  return (
    <group>
      {frame && <mesh geometry={plate(`fan${size},${depth}`, rect(0, 0, size, size), [{ c: [0, 0], r: R }], depth)} material={M.plastic} castShadow receiveShadow />}
      {lit !== undefined && <><LightRing r={R + 0.004} z={depth / 2 + 0.004} on={lit} /><LightRing r={R + 0.004} z={-depth / 2 - 0.004} on={lit} /></>}
      {frame && <Many g={box(0.17, 0.17, depth + 0.012, 0.03)} m={M.plasticSoft} at={[1, -1].flatMap((x) => [1, -1].map((y): V3 => [x * (size / 2 - 0.09), y * (size / 2 - 0.09), 0]))} shadow={false} />}
      {frame && <Many g={box(R, 0.035, 0.03)} m={M.plastic} at={[0.4, 2.0, 3.6, 5.1].map((a): [V3, V3] => [[Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, -depth / 2 + 0.02], [0, 0, a]])} shadow={false} />}
      <group ref={ref}>
        <mesh geometry={blades(R - 0.02, 9, depth * 0.72)} material={light ? M.bladeLight : M.blade} castShadow />
        <C r={R * 0.34} h={depth * 0.72} rot={[Math.PI / 2, 0, 0]} m={M.plastic} seg={32} />
        <C r={R * 0.24} h={0.006} p={[0, 0, depth * 0.365]} rot={[Math.PI / 2, 0, 0]} m={M.aluDark} seg={32} />
      </group>
    </group>
  );
}

// ---------- CPU ----------

export function CpuModel({ part, explode = 0 }: { part: CPU; explode?: number }) {
  const w = mm(part.size.w); const h = mm(part.size.l); const lga = part.package === 'LGA';
  const lab = labelMat(`ihs${part.id}`, () => labelTexture(`ihs${part.id}`, 512, 512, { bg: '#c9cbcf', fg: '#54585f', lines: [
    { t: part.name.split(' ')[0], s: 0.13, y: 0.3, x: 0.5, a: 'center' }, { t: part.name.split(' ').slice(1).join(' '), s: 0.1, y: 0.46, x: 0.5, a: 'center', w: 500 },
    { t: part.socket, s: 0.065, y: 0.66, x: 0.5, a: 'center', w: 500 }, { t: `${part.year}  PCA-${part.cores}C${part.threads}T`, s: 0.05, y: 0.76, x: 0.5, a: 'center', w: 500 }] }), 0.9, 0.32);
  const iw = w * 0.82; const ih = h * 0.82;
  const pins = useMemo<V3[]>(() => (lga ? [] : Array.from({ length: 22 * 22 }, (_, i): V3 => [(i % 22 - 10.5) * w / 24, (Math.floor(i / 22) - 10.5) * h / 24, -0.025]).filter((p) => Math.abs(p[0]) > w * 0.17 || Math.abs(p[1]) > h * 0.17)), [lga, w, h]);
  return (
    <group>
      <B s={[w, h, 0.016]} m={M.fibre} />
      <mesh geometry={plane(w * 0.96, h * 0.96)} material={contactMat(lga)} position={[0, 0, -0.0085]} rotation={[0, Math.PI, 0]} />
      {pins.length > 0 && <Many g={geo('pin', () => new THREE.CylinderGeometry(0.0022, 0.0018, 0.034, 5).rotateX(Math.PI / 2))} m={M.gold} at={pins} shadow={false} />}
      <mesh geometry={geo('tri', () => new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.045, 0), new THREE.Vector2(0, 0.045)])))} material={M.gold} position={[-w / 2 + 0.008, -h / 2 + 0.008, 0.0095]} />
      <Many g={box(0.014, 0.008, 0.008)} m={M.alu} at={[-1, 1].flatMap((s) => [-0.12, -0.06, 0, 0.06, 0.12].map((y): V3 => [s * (w / 2 - 0.018), y, 0.01]))} shadow={false} />
      <B s={[w * 0.36, h * 0.3, 0.012]} p={[0, 0, 0.014 + explode * 0.09]} m={mat('die', { color: '#5d6b86', metalness: 0.8, roughness: 0.18 })} />
      <group position={[0, 0, explode * 0.24]}>
        <B s={[iw, ih, 0.012]} p={[0, 0, 0.014]} m={M.nickel} />
        <B s={[iw * 0.86, ih * 0.9, 0.022]} p={[0, 0, 0.026]} r={0.008} m={M.nickel} />
        <mesh geometry={plane(iw * 0.82, ih * 0.86)} material={lab} position={[0, 0, 0.0376]} />
      </group>
    </group>
  );
}

function Socket({ part, open, hasCpu }: { part: { socket: string }; open: boolean; hasCpu: boolean }) {
  const pga = part.socket === 'AM4';
  const intel = part.socket.startsWith('LGA1');
  const w = intel ? 0.375 : 0.4; const h = intel ? 0.45 : 0.4;
  const inner = contactMat(true);
  return (
    <group>
      <mesh geometry={plate(`sock${intel}`, rect(0, 0, w + 0.14, h + 0.16), [rect(0, 0, w + 0.012, h + 0.012)], 0.055)} material={pga ? mat('sockPga', { color: '#cfc9b6', roughness: 0.7 }) : M.plastic} position={[0, 0, 0.0275]} castShadow receiveShadow />
      <mesh geometry={plane(w + 0.012, h + 0.012)} material={inner} position={[0, 0, 0.02]} />
      <mesh geometry={geo('tri2', () => new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.036, 0), new THREE.Vector2(0, 0.036)])))} material={M.gold} position={[-w / 2 - 0.055, -h / 2 - 0.06, 0.0565]} />
      {!pga && (
        <Hinge at={[0, h / 2 + 0.09, 0.06]} axis="x" angle={open ? -1.95 : 0}>
          <mesh geometry={plate(`load${intel}`, rect(0, -(h + 0.18) / 2, w + 0.16, h + 0.18), [rect(0, -(h + 0.18) / 2, w * 0.86, h * 0.86)], 0.016)} material={M.nickel} position={[0, 0, hasCpu ? 0.022 : 0.012]} castShadow />
        </Hinge>
      )}
      <Hinge at={[w / 2 + 0.11, h / 2 + 0.04, 0.05]} axis="x" angle={open ? -1.75 : 0}>
        <C r={0.011} h={h + 0.16} p={[0, -(h + 0.16) / 2, 0]} m={M.nickel} seg={10} />
        <B s={[0.05, 0.02, 0.02]} p={[0.02, -(h + 0.16), 0]} m={M.nickel} />
      </Hinge>
    </group>
  );
}

// ---------- Memory ----------

export function RamModel({ part, explode = 0 }: { part: RAM; explode?: number }) {
  const len = 1.33; const h = mm(part.size.h); const ddr5 = part.gen === 'DDR5';
  const notch = ddr5 ? 0.035 : 0.085;
  const face = labelMat(`ram${part.id}`, () => labelTexture(`ram${part.id}`, 1024, 256, { bg: ddr5 ? '#1c1f25' : '#30343c', fg: '#d9dce2', lines: [{ t: 'Slate', s: 0.34, y: 0.42, x: 0.06 }, { t: `${part.gen}-${part.mts}`, s: 0.2, y: 0.36, x: 0.94, a: 'right' }, { t: `${part.gb} GB  CL${part.cl}`, s: 0.15, y: 0.62, x: 0.94, a: 'right', w: 500 }] }), 0.6, 0.42);
  const spread = ddr5 ? M.aluDark : M.grey;
  // Local axes match a slot: length on y, contact edge at the bottom of z.
  return (
    <group>
      <B s={[0.012, len / 2 - notch / 2 - 0.02, h - 0.03]} p={[0, len / 4 + notch / 2 + 0.01, h / 2 - 0.015]} m={mat('rampcb', { color: '#0f1a16', roughness: 0.6 })} />
      <B s={[0.012, len / 2 + notch / 2 - 0.02, h - 0.03]} p={[0, -len / 4 + notch / 4, h / 2 - 0.015]} m={mat('rampcb', { color: '#0f1a16', roughness: 0.6 })} />
      <Many g={box(0.0135, 0.0062, 0.036)} m={M.gold} at={Array.from({ length: 120 }, (_, i): V3 => [0, -0.62 + i * 0.0104, 0.018]).filter((p) => Math.abs(p[1] - notch) > 0.02)} shadow={false} />
      <Many g={box(0.014, 0.1, 0.09)} m={M.plastic} at={[-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, i): V3 => [s * 0.011, -0.55 + i * 0.157, h * 0.55]))} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * explode * 0.22, 0, 0]}>
          <B s={[0.014, len - 0.02, h - 0.07]} p={[s * 0.026, 0, h / 2 + 0.03]} r={0.005} m={spread} />
          <mesh geometry={plane(len - 0.12, h - 0.12)} material={face} position={[s * 0.0336, 0, h / 2 + 0.035]} rotation={s > 0 ? [Math.PI / 2, Math.PI / 2, 0] : [Math.PI / 2, -Math.PI / 2, 0]} />
        </group>
      ))}
      <group position={[0, 0, explode * 0.14]}>
        <B s={[0.066, len - 0.06, 0.03]} p={[0, 0, h + 0.01]} r={0.01} m={ddr5 ? M.alu : spread} />
      </group>
    </group>
  );
}

function DimmSlot({ open }: { open: boolean }) {
  return (
    <group>
      <mesh geometry={plate('dimm', rect(0, 0, 0.066, 1.42), [rect(0, 0.03, 0.018, 1.33)], 0.08)} material={M.plastic} position={[0, 0, 0.04]} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <Hinge key={s} at={[0, s * 0.72, 0.045]} axis="x" angle={open ? -s * 0.5 : 0}><B s={[0.056, 0.05, 0.12]} p={[0, 0, 0.05]} r={0.01} m={M.grey} /></Hinge>
      ))}
    </group>
  );
}

// ---------- Storage ----------

export function StorageModel({ part, explode = 0 }: { part: Storage; explode?: number }) {
  if (part.form === 'M.2') {
    const nv = part.protocol === 'nvme';
    const lab = labelMat(`m2${part.id}`, () => labelTexture(`m2${part.id}`, 768, 220, { bg: nv ? '#17191e' : '#e6e7ea', fg: nv ? '#e8eaee' : '#1a1c20', lines: [{ t: part.name.replace('Flint ', 'Flint  '), s: 0.24, y: 0.36 }, { t: nv ? `M.2 2280  PCIe ${part.pcieGen}.0 x4  NVMe` : 'M.2 2280  SATA 6 Gb/s', s: 0.14, y: 0.68, w: 500 }] }));
    return (
      <group>
        <B s={[0.8, 0.22, 0.009]} m={mat('m2pcb', { color: '#10151c', roughness: 0.6 })} />
        <Many g={box(0.034, 0.0052, 0.011)} m={M.gold} at={Array.from({ length: 20 }, (_, i): V3 => [-0.385, -0.098 + i * 0.0103, 0]).filter((_, i) => i !== 14 && (nv || i !== 5))} shadow={false} />
        <B s={[0.16, 0.13, 0.013]} p={[-0.2, 0, 0.011]} m={M.nickel} />
        <Many g={box(0.17, 0.16, 0.012)} m={M.plastic} at={[[0.05, 0, 0.011], [0.25, 0, 0.011]]} />
        <mesh geometry={plane(0.66, 0.19)} material={lab} position={[0.02, 0, 0.0195 + explode * 0.12]} />
      </group>
    );
  }
  if (part.form === '2.5') {
    const lab = labelMat('ssd25', () => labelTexture('ssd25', 512, 720, { bg: '#1b1e24', fg: '#e7e9ee', lines: [{ t: 'Flint', s: 0.12, y: 0.16 }, { t: 'SATA SSD', s: 0.055, y: 0.27, w: 500 }, { t: '500 GB', s: 0.075, y: 0.82 }, { t: '6 Gb/s', s: 0.04, y: 0.9, w: 500 }] }));
    return (
      <group>
        <B s={[0.7, 1, 0.03]} p={[0, 0, -0.02]} r={0.008} m={M.aluDark} />
        <B s={[0.56, 0.5, 0.012]} p={[0, -0.2, 0.004 + explode * 0.12]} m={M.fibre} />
        <Many g={box(0.14, 0.2, 0.014)} m={M.plastic} at={[-0.16, 0, 0.16].map((x): V3 => [x, -0.16, 0.014 + explode * 0.12])} />
        <group position={[0, 0, explode * 0.32]}><B s={[0.7, 1, 0.034]} p={[0, 0, 0.018]} r={0.008} m={M.steelLight} /><mesh geometry={plane(0.6, 0.86)} material={lab} position={[0, 0.02, 0.0358]} /></group>
        <B s={[0.22, 0.03, 0.03]} p={[-0.1, -0.5, 0]} m={M.plastic} /><B s={[0.12, 0.03, 0.03]} p={[0.17, -0.5, 0]} m={M.plastic} />
        <Many g={box(0.008, 0.034, 0.012)} m={M.gold} at={Array.from({ length: 22 }, (_, i): V3 => [-0.2 + i * 0.0195, -0.503, 0.004])} shadow={false} />
      </group>
    );
  }
  const lab = labelMat('hdd', () => labelTexture('hdd', 760, 520, { bg: '#d9dbdf', fg: '#17191d', lines: [{ t: 'Basalt', s: 0.17, y: 0.2 }, { t: 'Hard disk drive', s: 0.075, y: 0.36, w: 500 }, { t: '4 TB', s: 0.2, y: 0.66 }, { t: '5400 rpm  SATA 6 Gb/s  12 V 5 V', s: 0.055, y: 0.86, w: 500 }] }));
  return (
    <group>
      <B s={[1.47, 0.2, 1.02]} p={[0, -0.03, 0]} r={0.02} m={M.aluDark} />
      <C r={0.46} h={0.012} p={[-0.2, 0.078, 0]} m={M.nickel} seg={48} /><C r={0.13} h={0.02} p={[-0.2, 0.084, 0]} m={M.alu} seg={32} />
      <B s={[0.62, 0.012, 0.05]} p={[0.28, 0.092, 0.2]} rot={[0, 0.6, 0]} m={M.alu} />
      <group position={[0, explode * 0.5, 0]}><B s={[1.44, 0.05, 1]} p={[0, 0.105, 0]} r={0.015} m={M.alu} /><mesh geometry={plane(1.1, 0.75)} material={lab} position={[0.02, 0.1315, 0]} rotation={[-Math.PI / 2, 0, 0]} /></group>
      <B s={[1.2, 0.02, 0.8]} p={[0, -0.14 - explode * 0.25, 0]} m={M.fibre} />
      <B s={[0.05, 0.06, 0.26]} p={[-0.73, -0.06, 0.12]} m={M.plastic} /><B s={[0.05, 0.06, 0.14]} p={[-0.73, -0.06, -0.3]} m={M.plastic} />
    </group>
  );
}

// ---------- Coolers ----------

export function CoolerModel({ part, spin = 0, explode = 0, film = false, block = false }: { part: Cooler; spin?: Spin; explode?: number; film?: boolean; block?: boolean }) {
  const filmMesh = film ? <B s={[0.42, 0.42, 0.006]} p={[0, 0, -0.004]} m={M.film} /> : null;
  if (part.type === 'stock') {
    const h = mm(part.heightMm);
    return (
      <group>
        {filmMesh}
        <C r={0.2} h={0.06} p={[0, 0, 0.03]} rot={[Math.PI / 2, 0, 0]} m={M.copper} seg={40} />
        <C r={0.15} h={h * 0.5} p={[0, 0, h * 0.3]} rot={[Math.PI / 2, 0, 0]} m={M.alu} seg={32} />
        <Many g={box(0.32, 0.01, h * 0.5)} m={M.alu} at={Array.from({ length: 44 }, (_, i): [V3, V3] => { const a = (i / 44) * Math.PI * 2; return [[Math.cos(a) * 0.29, Math.sin(a) * 0.29, h * 0.32], [0, 0, a + 0.25]]; })} />
        <group position={[0, 0, h * 0.78 + explode * 0.5]}><Fan size={0.98} depth={0.2} spin={spin} /></group>
        {[1, -1].flatMap((x) => [1, -1].map((y) => <group key={`${x}${y}`} position={[x * 0.42, y * 0.42, 0]}><C r={0.035} h={h * 0.72} p={[0, 0, h * 0.3]} rot={[Math.PI / 2, 0, 0]} m={M.plastic} seg={12} /><Screw p={[0, 0, h * 0.68]} s={1.4} /></group>))}
      </group>
    );
  }
  if (part.type === 'aio') {
    const lab = labelMat('pump', () => labelTexture('pump', 256, 256, { bg: '#0b0c0e', fg: '#e6e8ec', lines: [{ t: 'Breeze', s: 0.17, y: 0.46, x: 0.5, a: 'center' }, { t: 'Liquid', s: 0.09, y: 0.62, x: 0.5, a: 'center', w: 500 }] }), 0.1, 0.12);
    return (
      <group>
        {filmMesh}
        <B s={[0.56, 0.56, 0.05]} p={[0, 0, 0.025]} r={0.02} m={M.copper} />
        <group position={[0, 0, explode * 0.3]}>
          <C r={0.34} h={0.34} p={[0, 0, 0.22]} rot={[Math.PI / 2, 0, 0]} m={M.plastic} seg={56} />
          <C r={0.345} h={0.018} p={[0, 0, 0.36]} rot={[Math.PI / 2, 0, 0]} m={spin > 0 ? emissive('#dfe9ff', 1.6) : M.grey} seg={56} />
          <C r={0.33} h={0.05} p={[0, 0, 0.4]} rot={[Math.PI / 2, 0, 0]} m={M.plastic} seg={56} />
          <mesh geometry={geo('pumpface', () => new THREE.CircleGeometry(0.3, 48))} material={lab} position={[0, 0, 0.4262]} />
        </group>
        {[1, -1].flatMap((x) => [1, -1].map((y) => <group key={`${x}${y}`}><B s={[0.3, 0.07, 0.025]} p={[x * 0.32, y * 0.32, 0.06]} rot={[0, 0, x * y * 0.78]} m={M.steelLight} /><Screw p={[x * 0.42, y * 0.42, 0.09]} s={1.5} /></group>))}
        {block && <group position={[0, 1.5 + explode * 0.4, 0.3]}><Radiator part={part} spin={spin} explode={explode} /></group>}
        {block && [-1, 1].map((k) => <Tube key={k} x={k * 0.1} end={part.radiatorMm === 360 ? 1.88 : 1.28} up={explode * 0.4} lift={explode * 0.3} n={k} />)}
      </group>
    );
  }
  const H = mm(part.heightMm); const small = part.heightMm < 140; const wy = small ? 0.92 : 1.2; const finTop = H - 0.03; const finFrom = 0.44;
  const n = Math.round((finTop - finFrom) / 0.024);
  const pipes = [-0.3, -0.1, 0.1, 0.3];
  return (
    <group>
      {filmMesh}
      <B s={[0.4, 0.42, 0.05]} p={[0, 0, 0.025]} r={0.01} m={M.copper} /><B s={[0.34, 0.5, 0.1]} p={[0, 0, 0.1]} r={0.015} m={M.alu} />
      {pipes.map((y) => [-1, 1].map((s) => <C key={`${y}${s}`} r={0.03} h={finTop - 0.12} p={[s * 0.09, y * wy * 1.05, finTop / 2 + 0.07]} rot={[Math.PI / 2, 0, 0]} m={M.nickel} seg={14} />))}
      <Many g={geo(`fin${wy}`, () => plate(`fin${wy}`, [[-0.24, -wy / 2], [0.2, -wy / 2], [0.24, -wy / 2 + 0.06], [0.24, wy / 2 - 0.06], [0.2, wy / 2], [-0.24, wy / 2]], [], 0.006).clone())} m={M.fin} at={Array.from({ length: n }, (_, i): V3 => [0, 0, finFrom + i * 0.024])} />
      <B s={[0.5, wy, 0.022]} p={[0, 0, finTop]} r={0.008} m={M.steel} />
      <Many g={cyl(0.034, 0.034, 0.03, 14)} m={M.nickel} at={pipes.flatMap((y) => [-1, 1].map((s): [V3, V3] => [[s * 0.09, y * wy * 1.05, finTop + 0.018], [Math.PI / 2, 0, 0]]))} />
      <group position={[0.375 + explode * 0.7, 0, (finTop + finFrom) / 2 + 0.03]} rotation={[0, Math.PI / 2, 0]}><Fan size={small ? 0.92 : 1.2} spin={spin} light /></group>
      <B s={[0.1, 1.02, 0.03]} p={[0, 0, 0.16]} m={M.steelLight} />
      {[-0.45, 0.45].map((y) => <Screw key={y} p={[0, y, 0.18]} s={1.6} />)}
    </group>
  );
}

/** Coolant hose from the pump head to the end tank of the radiator. */
function Tube({ x, end, up, lift, n }: { x: number; end: number; up: number; lift: number; n: number }) {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.3, x, 0.2 + lift), new THREE.Vector3(0.75, x, 0.24 + lift), new THREE.Vector3(end + 0.28 + n * 0.09, 0.45, 0.3), new THREE.Vector3(end + 0.26 + n * 0.09, 1.1 + up, 0.3 + n * 0.25), new THREE.Vector3(end + 0.08, 1.42 + up, 0.3 + n * 0.32),
  ]), 40, 0.055, 12), [x, end, up, lift, n]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={M.rubber} castShadow />;
}

export function Radiator({ part, spin = 0, explode = 0 }: { part: Cooler; spin?: Spin; explode?: number }) {
  const n = part.radiatorMm === 360 ? 3 : 2; const L = n * 1.2;
  return (
    <group>
      <mesh geometry={plate(`rad${n}`, rect(0, 0, L + 0.34, 1.2), [rect(0, 0, L, 1.06)], 0.27)} material={M.plastic} rotation={[Math.PI / 2, 0, 0]} castShadow />
      <Many g={box(0.008, 0.24, 1.06)} m={M.aluDark} at={Array.from({ length: n * 42 }, (_, i): V3 => [-L / 2 + (i + 0.5) * (L / (n * 42)), 0, 0])} shadow={false} />
      <Many g={box(L, 0.2, 0.02)} m={M.plastic} at={Array.from({ length: 9 }, (_, i): V3 => [0, 0, -0.46 + i * 0.115])} shadow={false} />
      {Array.from({ length: n }, (_, i) => <group key={i} position={[-L / 2 + 0.6 + i * 1.2, -0.262 - explode * 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}><Fan spin={spin} light /></group>)}
    </group>
  );
}

// ---------- Graphics card ----------

const Port = ({ kind, p, rot }: { kind: 'DP' | 'HDMI' | 'USB' | 'USBC' | 'LAN' | 'AUDIO'; p: V3; rot?: V3 }) => {
  const s: Record<string, V3> = { DP: [0.03, 0.05, 0.16], HDMI: [0.03, 0.045, 0.14], USB: [0.03, 0.055, 0.13], USBC: [0.03, 0.03, 0.09], LAN: [0.03, 0.12, 0.14], AUDIO: [0.03, 0.06, 0.06] };
  const v = s[kind];
  return (
    <group position={p} rotation={rot}>
      <B s={[0.03, v[1] + 0.016, v[2] + 0.016]} m={kind === 'AUDIO' ? M.plasticSoft : M.nickel} r={0.004} />
      <B s={v} p={[-0.004, 0, 0]} m={kind === 'USB' ? M.blue : M.rubber} />
    </group>
  );
};

export function GpuModel({ part, spin = 0, explode = 0 }: { part: GPU; spin?: Spin; explode?: number }) {
  const L = mm(part.size.l); const W = mm(part.size.w); const T = mm(part.size.h);
  const fans = L < 2 ? 1 : L < 2.8 ? 2 : 3; const fd = Math.min(W * 0.84, (L - 0.2) / fans - 0.04);
  const lab = labelMat(`gpu${part.id}`, () => labelTexture(`gpu${part.id}`, 1024, 150, { bg: '#14161a', fg: '#e8eaee', lines: [{ t: 'Vantage', s: 0.52, y: 0.5, x: 0.03 }, { t: part.name.split(' ')[1], s: 0.52, y: 0.5, x: 0.97, a: 'right', w: 500 }] }), 0.3, 0.4);
  const e = explode;
  return (
    <group>
      <group position={[0, e * 0.35, 0]}>
        <B s={[L - 0.1, 0.02, W - 0.12]} p={[L / 2 + 0.03, 0.03, W / 2 + 0.05]} r={0.008} m={M.aluDark} />
        <mesh geometry={plane(Math.min(1.3, L * 0.5), 0.19)} material={lab} position={[L * 0.6, 0.0408, W * 0.55]} rotation={[-Math.PI / 2, 0, 0]} />
        <Many g={box(0.4, 0.004, 0.02)} m={M.plastic} at={Array.from({ length: 7 }, (_, i): V3 => [L - 0.32, 0.0405, 0.22 + i * 0.09])} shadow={false} />
      </group>
      <B s={[L - 0.16, 0.016, W - 0.1]} p={[L / 2, 0.008, W / 2 + 0.03]} m={mat('gpupcb', { color: '#11151b', roughness: 0.6 })} />
      <group>
        <B s={[0.17, 0.016, 0.1]} p={[0.595, 0.008, -0.015]} m={mat('gpupcb', { color: '#11151b', roughness: 0.6 })} /><B s={[0.7, 0.016, 0.1]} p={[1.06, 0.008, -0.015]} m={mat('gpupcb', { color: '#11151b', roughness: 0.6 })} />
        <Many g={box(0.0062, 0.0185, 0.06)} m={M.gold} at={Array.from({ length: 78 }, (_, i): V3 => [0.52 + i * 0.0112, 0.008, -0.034]).filter((p) => p[0] < 0.675 || p[0] > 0.72)} shadow={false} />
      </group>
      <B s={[0.34, 0.03, 0.34]} p={[L * 0.42, -0.02, W * 0.5]} m={mat('gpudie', { color: '#46536c', metalness: 0.8, roughness: 0.2 })} />
      <Many g={box(0.13, 0.02, 0.11)} m={M.plastic} at={[[-0.32, -0.2], [-0.32, 0.05], [-0.32, 0.28], [0.32, -0.2], [0.32, 0.05], [0.32, 0.28]].map(([x, z]): V3 => [L * 0.42 + x, -0.012, W * 0.48 + z])} />
      <group position={[0, -e * 0.45, 0]}>
        <Many g={box(0.007, T - 0.2, W - 0.2)} m={M.alu} at={Array.from({ length: Math.round((L - 0.3) / 0.03) }, (_, i): V3 => [0.16 + i * 0.03, -T / 2 + 0.03, W / 2 + 0.03])} shadow={false} />
        {[0.3, 0.5, 0.7].map((z) => <C key={z} r={0.028} h={L - 0.4} p={[L / 2, -0.07, W * z]} rot={[0, 0, Math.PI / 2]} m={M.copper} seg={12} />)}
      </group>
      <group position={[0, -e * 0.95, 0]}>
        <mesh geometry={plate(`gsh${part.id}`, rect(0, 0, L - 0.06, W - 0.04), Array.from({ length: fans }, (_, i) => ({ c: [(i - (fans - 1) / 2) * (fd + 0.05), 0] as [number, number], r: fd / 2 })), 0.09)} material={M.plastic} position={[L / 2 + 0.02, -T + 0.09, W / 2 + 0.03]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow />
        <B s={[L - 0.06, T - 0.16, 0.022]} p={[L / 2 + 0.02, -T / 2 + 0.02, W + 0.004]} r={0.008} m={M.plastic} />
        <mesh geometry={plane(Math.min(1.5, L * 0.55), 0.17)} material={lab} position={[L * 0.4, -T / 2 + 0.02, W + 0.0165]} />
        <B s={[0.024, T - 0.1, W - 0.04]} p={[L - 0.02, -T / 2 + 0.02, W / 2 + 0.03]} r={0.008} m={M.plastic} />
        {Array.from({ length: fans }, (_, i) => <group key={i} position={[L / 2 + 0.02 + (i - (fans - 1) / 2) * (fd + 0.05), -T + 0.1, W / 2 + 0.03]} rotation={[Math.PI / 2, 0, 0]}><Fan size={fd} depth={0.13} spin={spin} frame={false} /></group>)}
      </group>
      <B s={[0.016, T + 0.06, W + 0.12]} p={[0, -T / 2 + 0.05, W / 2]} m={M.nickel} />
      <Port kind="HDMI" p={[-0.012, -0.08, 0.28]} />{[0.48, 0.68, 0.88].map((z) => <Port key={z} kind="DP" p={[-0.012, -0.08, z]} />)}
      {part.power.type === '8-pin' && Array.from({ length: part.power.count }, (_, i) => <group key={i}><B s={[0.2, 0.1, 0.09]} p={[L * 0.72 + i * 0.23 - (part.power.count - 1) * 0.115, -0.08, W - 0.02]} m={M.plastic} /><mesh geometry={plane(0.18, 0.084)} material={pinMat(4, 2)} position={[L * 0.72 + i * 0.23 - (part.power.count - 1) * 0.115, -0.08, W + 0.0256]} /></group>)}
      {part.power.type === '12V-2x6' && <group><B s={[0.22, 0.1, 0.09]} p={[L * 0.72, -0.08, W - 0.02]} m={M.plastic} /><mesh geometry={plane(0.2, 0.07)} material={pinMat(6, 2)} position={[L * 0.72, -0.08, W + 0.0256]} /></group>}
    </group>
  );
}

// ---------- Power supply ----------

export function PsuModel({ part, spin = 0, explode = 0, on = false }: { part: PSU; spin?: Spin; explode?: number; on?: boolean }) {
  const L = mm(part.size.l); const H = mm(part.size.h); const W = mm(part.size.w);
  const lab = labelMat(`psu${part.id}`, () => labelTexture(`psu${part.id}`, 900, 520, { bg: '#17191d', fg: '#eceef2', lines: [{ t: 'Volt', s: 0.2, y: 0.24 }, { t: `${part.watts} W`, s: 0.27, y: 0.55 }, { t: part.efficiency, s: 0.085, y: 0.8, w: 500 }, { t: part.modular === 'none' ? 'Fixed cables' : 'Fully modular', s: 0.075, y: 0.9, w: 500 }] }));
  const fr = Math.min(L, W) * 0.43;
  const port = (y: number, z: number, c: number, r: number) => <group key={`${y}${z}`} position={[L / 2 + 0.012, y, z]} rotation={[0, Math.PI / 2, 0]}><B s={[c * 0.042, r * 0.045, 0.03]} m={M.plastic} /><mesh geometry={plane(c * 0.04, r * 0.043)} material={pinMat(c, r)} position={[0, 0, 0.0155]} /></group>;
  return (
    <group>
      <B s={[L, H - 0.04, W]} p={[0, 0.02, 0]} r={0.015} m={M.steel} />
      <mesh geometry={plane(L * 0.84, H * 0.72)} material={lab} position={[0, 0.02, W / 2 + 0.002]} />
      <B s={[L * 0.92, 0.016, W * 0.9]} p={[0, H / 2 - 0.09, 0]} m={M.fibre} />
      <B s={[0.36, 0.3, 0.34]} p={[0.05, H / 2 - 0.26, 0.05]} r={0.02} m={M.copper} /><B s={[0.42, 0.24, 0.2]} p={[0.05, H / 2 - 0.26, 0.05]} r={0.01} m={M.plastic} />
      <Many g={cyl(0.13, 0.13, 0.36, 24)} m={M.aluDark} at={[[-L * 0.3, H / 2 - 0.29, -W * 0.22], [-L * 0.3, H / 2 - 0.29, W * 0.02]]} />
      <Many g={cyl(0.05, 0.05, 0.2, 14)} m={M.alu} at={[0, 1, 2, 3, 4].map((i): V3 => [L * 0.36, H / 2 - 0.2, -W * 0.3 + i * 0.14])} />
      <Many g={box(L * 0.4, 0.34, 0.02)} m={M.alu} at={[[0, H / 2 - 0.27, -W * 0.3], [0, H / 2 - 0.27, W * 0.33]]} />
      <group position={[0, -explode * 0.5, 0]}>
        <mesh geometry={plate(`psub${L}${W}`, rect(0, 0, L, W), [{ c: [0, 0], r: fr }], 0.03)} material={M.steel} position={[0, -H / 2 + 0.005, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <group position={[0, -H / 2 + 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}><Fan size={fr * 2.1} depth={0.12} spin={spin} frame={false} /></group>
        <Many g={geo(`tor${fr}`, () => new THREE.TorusGeometry(1, 0.012, 6, 48))} m={M.nickel} at={[]} />
        {[0.32, 0.55, 0.78, 1].map((k) => <mesh key={k} geometry={geo(`tr${fr}${k}`, () => new THREE.TorusGeometry(fr * k, 0.008, 6, 56))} material={M.steelLight} position={[0, -H / 2 - 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} />)}
        <B s={[fr * 2, 0.012, 0.02]} p={[0, -H / 2 - 0.012, 0]} m={M.steelLight} /><B s={[0.02, 0.012, fr * 2]} p={[0, -H / 2 - 0.012, 0]} m={M.steelLight} />
      </group>
      <group position={[-L / 2 - 0.004, 0, 0]}>
        <mesh geometry={plane(W * 0.94, H * 0.88)} material={M.mesh} rotation={[0, -Math.PI / 2, 0]} position={[-0.002, 0.02, 0]} />
        <B s={[0.03, 0.26, 0.32]} p={[-0.006, 0.02, W * 0.3]} r={0.01} m={M.plastic} /><Many g={box(0.03, 0.045, 0.02)} m={M.nickel} at={[[-0.012, 0.06, W * 0.3], [-0.012, 0, W * 0.3 - 0.07], [-0.012, 0, W * 0.3 + 0.07]]} shadow={false} />
        <B s={[0.03, 0.2, 0.13]} p={[-0.006, 0.02, W * 0.3 - 0.32]} m={M.plastic} /><B s={[0.03, 0.16, 0.1]} p={[-0.02, 0.02, W * 0.3 - 0.32]} rot={[0, 0, on ? 0.16 : -0.16]} m={M.rubber} />
        {[[H / 2 - 0.07, W / 2 - 0.07], [H / 2 - 0.07, -W / 2 + 0.07], [-H / 2 + 0.14, W / 2 - 0.07], [-H / 2 + 0.1, -W / 2 + 0.07]].map(([y, z]) => <Screw key={`${y}${z}`} p={[-0.01, y, z]} rot={[0, 0, Math.PI / 2]} />)}
      </group>
      {part.modular !== 'none' && <>{port(0.22, -0.4 * W / 1.5, 10, 2)}{port(0.22, 0.05, 4, 2)}{port(0.22, 0.3, 4, 2)}{port(0.02, 0.05, 4, 2)}{port(0.02, 0.3, 4, 2)}{port(-0.2, -0.35 * W / 1.5, 6, 1)}{port(-0.2, 0.02, 6, 1)}{port(-0.2, 0.36 * W / 1.5, 6, 1)}</>}
    </group>
  );
}

// ---------- Motherboard ----------

const COLORS: Record<string, [string, string]> = { aurora: ['#0f1215', '#1f262d'], summit: ['#101823', '#1d2c3f'], nova: ['#c8cbd1', '#b2b6be'] };

export interface BoardState { socketOpen?: boolean; hasCpu?: boolean; dimmLoose?: string[]; dimmFilled?: string[]; m2Heatsink?: boolean; battery?: boolean; standby?: boolean; led?: 'CPU' | 'DRAM' | 'VGA' | 'BOOT' | null; code?: string | null; screws?: boolean }

function Plug({ s, p, c, r, m = M.plastic }: { s: V3; p: V3; c: number; r: number; m?: THREE.Material }) {
  return <group position={p}><B s={s} p={[0, 0, s[2] / 2]} m={m} /><mesh geometry={plane(s[0] * 0.88, s[1] * 0.88)} material={pinMat(c, r)} position={[0, 0, s[2] + 0.001]} /></group>;
}

export function BoardModel({ part, state = {}, explode = 0 }: { part: Motherboard; state?: BoardState; explode?: number }) {
  const l = boardLayout(part); const R = l.w / 2; const T = l.h / 2; const Lx = -R;
  const fam = part.id.split('-')[0]; const [base, trace] = COLORS[fam]; const itx = part.form === 'ITX';
  const sinkM = fam === 'nova' ? M.alu : M.aluDark;
  const h = l.headers; const names = { dimm1: 'A1', dimm2: 'A2', dimm3: 'B1', dimm4: 'B2' } as Record<string, string>;
  const tex = useMemo(() => labelMat(`board${part.id}`, () => pcbTexture(part.id, l.w, l.h, base, trace, [
    ...Object.entries(l.dimms).map(([k, d]) => ({ x: d![0], y: d![1] - 0.79, t: names[k], s: 0.045 })),
    { x: h.atx24![0] - 0.13, y: h.atx24![1], t: 'ATX_PWR', s: 0.034, r: -Math.PI / 2 }, { x: h.eps1![0], y: h.eps1![1] - 0.12, t: 'CPU_PWR1', s: 0.034 },
    { x: h.cpuFan![0], y: h.cpuFan![1] - 0.07, t: 'CPU_FAN', s: 0.026 }, { x: h.pump![0], y: h.pump![1] - 0.07, t: 'AIO_PUMP', s: 0.026 },
    ...(itx ? [] : [{ x: h.fpPower![0] - 0.06, y: h.fpPower![1] + 0.08, t: 'F_PANEL', s: 0.032 }, { x: h.hdAudio![0], y: h.hdAudio![1] + 0.07, t: 'HD_AUDIO', s: 0.03 }]),
    { x: l.pcie[0][0] + 0.6, y: l.pcie[0][1] - 0.075, t: `PCIEX16  GEN ${part.pcie[0].gen}`, s: 0.03 },
    ...(part.profile.debug !== 'none' ? ['CPU', 'DRAM', 'VGA', 'BOOT'].map((t, i) => ({ x: l.leds[0] - 0.12, y: l.leds[1] - i * 0.04, t, s: 0.026 })) : []),
    { x: l.battery[0], y: l.battery[1] - 0.15, t: 'CR2032', s: 0.026 },
  ]), 0.15, 0.55), [part.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const code = part.profile.debug === 'leds+code' && state.code;
  const e = explode;
  const caps = useMemo<[V3, V3][]>(() => [...Array.from({ length: 7 }, (_, i): V3 => [l.socket[0] - 0.3 + i * 0.1, l.socket[1] - 0.44, 0.045]), ...(itx ? [] : Array.from({ length: 5 }, (_, i): V3 => [Lx + 0.12 + i * 0.09, -T + 0.24, 0.045]))].map((p) => [p, [Math.PI / 2, 0, 0]]), [l.socket[0], l.socket[1], Lx, T, itx]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      <mesh geometry={plate(`pcb${part.id}`, rect(0, 0, l.w, l.h), l.holes.map((c) => ({ c, r: 0.021 })), 0.016)} material={mat(`edge${fam}`, { color: base, roughness: 0.6 })} position={[0, 0, -0.009]} castShadow receiveShadow />
      <mesh geometry={plane(l.w, l.h)} material={tex} position={[0, 0, 0.0005]} receiveShadow />
      <Many g={geo('ring', () => new THREE.RingGeometry(0.022, 0.042, 20))} m={M.nickel} at={l.holes.map((p): V3 => [p[0], p[1], 0.002])} shadow={false} />
      {state.screws && l.holes.map((p) => <Screw key={p.join()} p={[p[0], p[1], 0.012]} />)}
      <group position={[l.socket[0], l.socket[1], 0]}><Socket part={part} open={!!state.socketOpen} hasCpu={!!state.hasCpu} /></group>
      <Many g={box(0.07, 0.07, 0.05, 0.01)} m={M.grey} at={[...Array.from({ length: 7 }, (_, i): V3 => [l.socket[0] - 0.42, l.socket[1] + 0.32 - i * 0.1, 0.025]), ...Array.from({ length: 4 }, (_, i): V3 => [l.socket[0] - 0.24 + i * 0.1, l.socket[1] + 0.44, 0.025])]} />
      <Many g={cyl(0.03, 0.03, 0.09, 16)} m={M.aluDark} at={caps} />
      {Object.entries(l.dimms).map(([k, d]) => <group key={k} position={[d![0], d![1], 0]}><DimmSlot open={!!state.dimmLoose?.includes(k) || !!state.dimmFilled && !state.dimmFilled.includes(k)} /></group>)}
      {l.pcie.map((p, i) => (
        <group key={i} position={[p[0], p[1], 0]}>
          <mesh geometry={plate('pcie', rect(0, 0, 0.92, 0.078), [rect(0, 0, 0.88, 0.02)], 0.11)} material={i === 0 ? M.nickel : M.plastic} position={[0, 0, 0.055]} castShadow />
          <B s={[0.88, 0.05, 0.02]} p={[0, 0, 0.02]} m={M.plastic} /><B s={[0.07, 0.09, 0.13]} p={[0.51, 0, 0.065]} r={0.01} m={M.plasticSoft} />
        </group>
      ))}
      {l.m2.map((p, i) => <group key={i} position={[p[0], p[1], 0]}><B s={[0.07, 0.24, 0.045]} p={[-0.43, 0, 0.022]} m={M.plastic} /><C r={0.028} h={0.034} p={[0.41, 0, 0.017]} rot={[Math.PI / 2, 0, 0]} m={M.brass} seg={16} /></group>)}
      {state.m2Heatsink && <Slide to={[0, 0, e * 0.55]}><group position={[l.m2[0][0], l.m2[0][1], 0.095]}><B s={[0.94, 0.26, 0.05]} r={0.012} m={sinkM} /><Many g={box(0.9, 0.008, 0.012)} m={M.plastic} at={Array.from({ length: 6 }, (_, i): V3 => [0, -0.09 + i * 0.036, 0.024])} shadow={false} /></group></Slide>}
      <group position={[0, 0, e * 0.6]}>
        <B s={[0.24, itx ? 0.8 : 0.92, 0.32]} p={[Lx + 0.33, l.socket[1] - 0.02, 0.21]} r={0.025} m={sinkM} />
        <Many g={box(0.2, 0.012, 0.03)} m={M.plastic} at={Array.from({ length: 11 }, (_, i): V3 => [Lx + 0.33, l.socket[1] - 0.36 + i * 0.068, 0.365])} shadow={false} />
        {!itx && <><B s={[0.62, 0.15, 0.24]} p={[l.socket[0] - 0.02, T - 0.22, 0.17]} r={0.02} m={sinkM} /><Many g={box(0.012, 0.13, 0.03)} m={M.plastic} at={Array.from({ length: 9 }, (_, i): V3 => [l.socket[0] - 0.28 + i * 0.065, T - 0.22, 0.285])} shadow={false} /></>}
        {!itx && <group position={[l.chipset[0], l.chipset[1], 0.05]}><B s={[0.62, 0.56, 0.08]} r={0.02} m={sinkM} /><mesh geometry={plane(0.5, 0.14)} material={labelMat(`cs${part.id}`, () => labelTexture(`cs${part.id}`, 512, 140, { bg: fam === 'nova' ? '#b9bdc4' : '#3c4048', fg: fam === 'nova' ? '#2a2d33' : '#c9ccd3', lines: [{ t: part.chipset, s: 0.62, y: 0.52, x: 0.5, a: 'center' }] }), 0.7, 0.42)} position={[0, 0, 0.0412]} /></group>}
      </group>
      <group position={[Lx + 0.1, l.socket[1] + (itx ? -0.02 : 0.02), 0]}>
        <B s={[0.24, itx ? 1.1 : 1.36, 0.4]} p={[0, 0, 0.2]} r={0.015} m={M.steelLight} />
        <Port kind="HDMI" p={[-0.12, 0.05, 0.12]} /><Port kind="DP" p={[-0.12, -0.08, 0.12]} />
        {[0.44, 0.36, 0.28].map((y) => [0.12, 0.28].map((z) => <Port key={`${y}${z}`} kind="USB" p={[-0.12, y, z]} />))}
        <Port kind="LAN" p={[-0.12, -0.25, 0.12]} /><Port kind="USBC" p={[-0.12, -0.25, 0.29]} />{[-0.4, -0.48].map((y) => [0.1, 0.2, 0.3].map((z) => <Port key={`${y}${z}`} kind="AUDIO" p={[-0.12, y, z]} />))}
      </group>
      <Plug s={[0.1, 0.52, 0.12]} p={[h.atx24![0], h.atx24![1], 0]} c={2} r={12} />
      <Plug s={[0.19, 0.1, 0.12]} p={[h.eps1![0], h.eps1![1], 0]} c={4} r={2} />{part.eps > 1 && h.eps2 && <Plug s={[0.19, 0.1, 0.12]} p={[h.eps2[0], h.eps2[1], 0]} c={4} r={2} />}
      {(['cpuFan', 'pump', 'fanTop', 'fanRear', 'fanFront1', 'fanFront2'] as const).map((k) => h[k] && <Plug key={k} s={[0.105, 0.045, 0.05]} p={[h[k]![0], h[k]![1], 0]} c={4} r={1} m={k === 'cpuFan' || k === 'pump' ? M.white : M.plastic} />)}
      {!itx && <Plug s={[0.17, 0.06, 0.035]} p={[h.fpPower![0] - 0.06, h.fpPower![1], 0]} c={5} r={2} />}
      {!itx && <Plug s={[0.13, 0.06, 0.035]} p={[h.hdAudio![0], h.hdAudio![1], 0]} c={5} r={2} />}
      <Plug s={[0.07, 0.24, 0.09]} p={[h.usb3![0], h.usb3![1], 0]} c={2} r={10} m={M.blue} />{part.usbC && <Plug s={[0.06, 0.1, 0.08]} p={[h.usbC![0], h.usbC![1], 0]} c={2} r={6} />}
      <Plug s={[0.09, 0.13, 0.06]} p={[h.sataData1![0], h.sataData1![1], 0]} c={1} r={7} /><Plug s={[0.09, 0.13, 0.06]} p={[h.sataData2![0], h.sataData2![1], 0]} c={1} r={7} />
      <group position={[l.battery[0], l.battery[1], 0]}><C r={0.115} h={0.03} p={[0, 0, 0.015]} rot={[Math.PI / 2, 0, 0]} m={M.plastic} seg={36} />{state.battery !== false && <C r={0.1} h={0.032} p={[0, 0, 0.034]} rot={[Math.PI / 2, 0, 0]} m={M.nickel} seg={36} />}</group>
      {part.profile.debug !== 'none' && (['CPU', 'DRAM', 'VGA', 'BOOT'] as const).map((n, i) => <B key={n} s={[0.034, 0.02, 0.016]} p={[l.leds[0], l.leds[1] - i * 0.04, 0.008]} m={state.led === n ? emissive(n === 'CPU' ? '#ff453a' : n === 'DRAM' ? '#ffb340' : n === 'VGA' ? '#ffffff' : '#34c759', 5) : M.white} />)}
      {part.profile.debug !== 'none' && state.led && <pointLight position={[l.leds[0], l.leds[1] - 0.05, 0.14]} intensity={0.25} distance={0.9} color={state.led === 'CPU' ? '#ff453a' : state.led === 'DRAM' ? '#ffb340' : state.led === 'VGA' ? '#ffffff' : '#34c759'} />}
      {part.profile.standbyLed && <B s={[0.03, 0.03, 0.016]} p={[l.standby[0], l.standby[1], 0.008]} m={state.standby ? emissive('#34c759', 4) : M.white} />}
      {part.profile.debug === 'leds+code' && <group position={[l.leds[0] - 0.02, l.leds[1] + 0.13, 0]}><B s={[0.17, 0.11, 0.05]} p={[0, 0, 0.025]} m={M.plastic} />{code && <mesh geometry={plane(0.14, 0.09)} material={mat(`seg${code}`, () => { const t = canvasTexture(`seg${code}`, 128, 80, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 80); c.fillStyle = '#ff5a4a'; c.font = '700 68px ui-monospace, monospace'; c.textAlign = 'center'; c.fillText(code, 64, 64); }); return { map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 1.5 }; })} position={[0, 0, 0.051]} />}</group>}
    </group>
  );
}

// ---------- Case ----------

export interface CaseState { covers?: boolean; standoffs?: BuildConfiguration['standoffs']; ioShield?: boolean; panel?: boolean; on?: boolean; ledOk?: boolean; board?: Motherboard; hasPsu?: boolean; pressed?: boolean }

export function CaseModel({ part, state = {}, explode = 0, panelOffset, onPower }: { part: Case; state?: CaseState; explode?: number; panelOffset?: V3; onPower?: () => void }) {
  const c = caseLayout(part); const { l, h, w } = c; const t = 0.03; const e = explode;
  const top = c.boardCorner[1]; const itx = part.id === 'frame-mini';
  const bl = state.board ? boardLayout(state.board) : null;
  const bx = c.boardCorner[0]; const slots = itx ? 2 : part.id === 'frame-micro' ? 4 : 7;
  const pcieTop = itx ? c.shroud + 0.34 : top - 1.72;
  const wBoard = itx ? 1.7 : 2.44;
  const holes = bl ? bl.holes.map(([x, y]): V3 => [bx + bl.w / 2 + x, top - bl.h / 2 + y, c.trayZ + 0.05]) : [];
  const st = state.standoffs ?? 'none';
  const stand = st === 'none' ? [] : st === 'missing' ? holes.filter((_, i) => i % 2 === 0) : st === 'extra' ? [...holes, [bx + 0.7, top - 1.2, c.trayZ + 0.05] as V3, [bx + 1.1, top - 1.9, c.trayZ + 0.05] as V3] : holes;
  const backHoles = [
    rect(c.boardZ + 0.22, top - 0.76, 0.46, itx ? 1.14 : 1.46), { c: [c.fans.fanRear[2], c.fans.fanRear[1]] as [number, number], r: 0.56 },
    rect(c.boardZ + 0.68, pcieTop - (slots - 1) * 0.1 + 0.02, 1.2, slots * 0.203), rect(0, 0.52, Math.min(1.46, w - 0.24), itx ? 0.62 : 0.84),
  ];
  const cover = box(0.014, 0.17, 1.16);
  return (
    <group>
      <B s={[l, t, w]} p={[0, 0.05, 0]} m={M.steel} />
      <Many g={box(0.3, 0.05, 0.16, 0.02)} m={M.rubber} at={[1, -1].flatMap((x) => [1, -1].map((z): V3 => [x * (l / 2 - 0.35), 0.015, z * (w / 2 - 0.2)]))} />
      <mesh geometry={plate(`back${part.id}`, [[-w / 2, 0.05], [w / 2, 0.05], [w / 2, h], [-w / 2, h]], backHoles, t)} material={M.steel} position={[-l / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[1, 1, 1]} castShadow receiveShadow />
      <mesh geometry={plate(`tray${part.id}`, [[-l / 2, c.shroud], [l / 2 - 0.4, c.shroud], [l / 2 - 0.4, h - 0.05], [-l / 2, h - 0.05]], [
        rect(bx + 0.98, top - 0.76, 0.9, 0.9), rect(bx + 0.5, top + 0.13, 0.5, 0.12), rect(bx + wBoard + 0.16, top - 0.9, 0.16, 0.7), rect(bx + wBoard + 0.16, top - (itx ? 1.4 : 2), 0.16, itx ? 0.3 : 0.6)], 0.02)} material={M.steelLight} position={[0, 0, c.trayZ]} castShadow receiveShadow />
      <B s={[l, h - 0.05, 0.02]} p={[0, h / 2 + 0.02, -w / 2 - e * 0.8]} m={M.steel} />
      <mesh geometry={plate(`top${part.id}`, rect(0, 0, l, w), [rect(-0.3, 0, l * 0.66, w * 0.66)], t)} material={M.steel} position={[0, h + e * 0.55, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow />
      <mesh geometry={plane(l * 0.68, w * 0.68)} material={M.mesh} position={[-0.3, h + 0.012 + e * 0.75, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={plate(`shr${part.id}`, rect(0, 0, l - 0.1, w - 0.1), [rect(bx + wBoard * 0.55 - 0.05, -w * 0.22, 0.7, 0.16), rect(0.75, -w * 0.22, 0.4, 0.16)], 0.02)} material={M.steelLight} position={[0, c.shroud, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow />
      {!itx && <group position={[c.bay2[0], c.bay2[1], 0]}><B s={[1.56, 0.02, 1.14]} p={[0, -0.18, 0]} m={M.steelLight} /><B s={[1.56, 0.02, 1.14]} p={[0, 0.2, 0]} m={M.steelLight} /><B s={[0.02, 0.36, 1.14]} p={[0.78, 0.01, 0]} m={M.steelLight} /></group>}
      <group position={[l / 2 + e * 0.7, 0, 0]}>
        <mesh geometry={plate(`front${part.id}`, [[-w / 2, 0.05], [w / 2, 0.05], [w / 2, h + 0.015], [-w / 2, h + 0.015]], [rect(0, h * 0.52, w * 0.74, h * 0.74)], 0.06)} material={M.plastic} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow />
        <mesh geometry={plane(w * 0.76, h * 0.76)} material={M.mesh} position={[0.012, h * 0.52, 0]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={plane(w * 0.72, h * 0.72)} material={M.mesh} position={[-0.05 - e * 0.25, h * 0.52, 0]} rotation={[0, Math.PI / 2, 0]} />
      </group>
      <group position={[l / 2 - 0.3, h + 0.02 + e * 0.55, 0.62 * w / 2.2]}>
        <group onClick={onPower ? (ev) => { ev.stopPropagation(); onPower(); } : undefined}>
          <C r={0.085} h={0.03} p={[0, state.pressed ? 0.004 : 0.014, 0]} m={M.alu} seg={32} />
          <mesh geometry={geo('pwr', () => new THREE.TorusGeometry(0.098, 0.009, 8, 40))} material={state.on && state.ledOk ? emissive('#ffffff', 2.5) : M.grey} position={[0, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]} />
        </group>
        <B s={[0.05, 0.012, 0.13]} p={[0, 0, -0.3]} m={M.blue} /><B s={[0.05, 0.012, 0.13]} p={[0, 0, -0.5]} m={M.blue} /><B s={[0.032, 0.012, 0.09]} p={[0, 0, -0.68]} m={M.rubber} /><C r={0.03} h={0.012} p={[0, 0, -0.84]} m={M.rubber} seg={18} />
      </group>
      <group position={[-l / 2 - 0.005, 0, 0]}>{Array.from({ length: slots }, (_, i) => (state.covers && i < 2 ? null : <mesh key={i} geometry={cover} material={M.steelLight} position={[0, pcieTop - i * 0.203 + 0.02, c.boardZ + 0.68]} castShadow />))}</group>
      {state.ioShield && <mesh geometry={plate(`ios${itx}`, rect(0, 0, 0.46, itx ? 1.14 : 1.46), [rect(0, 0, 0.36, itx ? 1.04 : 1.3)], 0.012)} material={M.nickel} position={[-l / 2 - 0.012, top - 0.76, c.boardZ + 0.22]} rotation={[0, -Math.PI / 2, 0]} />}
      <Many g={geo('standoff', () => new THREE.CylinderGeometry(0.036, 0.036, 0.085, 6).rotateX(Math.PI / 2))} m={M.brass} at={stand} />
      <Slide to={panelOffset ?? [0, 0, state.panel ? e * 2.4 : 2.6]} speed={4} visible={!!panelOffset || !!state.panel}>
        <group position={[0, h / 2 + 0.02, w / 2]}>
          <B s={[l - 0.03, h - 0.07, 0.035]} m={M.glass} castShadow={false} />
          {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => <C key={`${x}${y}`} r={0.055} h={0.05} p={[x * (l / 2 - 0.14), y * (h / 2 - 0.16), 0.02]} rot={[Math.PI / 2, 0, 0]} m={M.alu} seg={24} />)}
        </group>
      </Slide>
    </group>
  );
}

// ---------- Peripherals ----------

export type ScreenKind = 'off' | 'nosignal' | 'post' | 'f1' | 'noboot' | 'bios' | 'loading' | 'desktop';
export function MonitorModel({ screen = 'off', lines = [], lang = 'en' }: { screen?: ScreenKind; lines?: string[]; lang?: 'en' | 'ms' }) {
  const W = 6.1; const H = 3.5;
  const { tex, material } = useMemo(() => {
    const el = document.createElement('canvas'); el.width = 1024; el.height = 588;
    const tx = new THREE.CanvasTexture(el); tx.colorSpace = THREE.SRGBColorSpace;
    return { tex: tx, material: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: tx, emissiveIntensity: 0.95, roughness: 0.25 }) };
  }, []);
  const text = lines.join('\n');
  useLayoutEffect(() => {
    const el = tex.image as HTMLCanvasElement; const c = el.getContext('2d')!; const ms = lang === 'ms';
    c.fillStyle = '#020203'; c.fillRect(0, 0, 1024, 588);
    c.fillStyle = '#e8eaee'; c.textAlign = 'center'; const F = '"Manrope Variable", system-ui, sans-serif';
    if (screen === 'nosignal') { c.fillStyle = '#15233a'; c.fillRect(312, 234, 400, 120); c.fillStyle = '#e8eaee'; c.font = `600 40px ${F}`; c.fillText(ms ? 'Tiada isyarat' : 'No signal', 512, 308); }
    if (screen === 'loading') { c.font = `600 44px ${F}`; c.fillText('Academy OS', 512, 280); c.font = `400 24px ${F}`; c.fillStyle = '#9297a3'; c.fillText(ms ? 'Memulakan' : 'Starting', 512, 330); }
    if (screen === 'desktop') {
      const g = c.createLinearGradient(0, 0, 0, 588); g.addColorStop(0, '#12304f'); g.addColorStop(1, '#0a1726'); c.fillStyle = g; c.fillRect(0, 0, 1024, 588);
      c.fillStyle = '#0b111b'; c.fillRect(0, 540, 1024, 48); c.fillStyle = '#f5f5f7'; c.font = `700 52px ${F}`; c.fillText(ms ? 'Selamat datang' : 'Welcome', 512, 262); c.font = `400 25px ${F}`; c.fillText(ms ? 'Komputer anda berjaya dimulakan.' : 'Your computer started successfully.', 512, 312);
      c.textAlign = 'left'; c.font = `600 20px ${F}`; c.fillText('Academy OS', 24, 571);
    }
    if (['post', 'f1', 'noboot', 'bios'].includes(screen)) {
      c.textAlign = 'left'; c.font = '400 25px ui-monospace, Consolas, monospace'; c.fillStyle = screen === 'bios' ? '#cfe4ff' : '#d3d6dc';
      text.split('\n').forEach((t, i) => c.fillText(t, 44, 66 + i * 38));
    }
    tex.needsUpdate = true;
  }, [screen, text, lang, tex]);
  return (
    <group>
      <B s={[1.9, 0.06, 1.5]} p={[0, 0.03, 0]} r={0.025} m={M.aluDark} /><B s={[0.42, 1.8, 0.14]} p={[0, 0.9, -0.35]} r={0.04} m={M.aluDark} /><B s={[0.7, 0.7, 0.18]} p={[0, 2.5, -0.2]} r={0.05} m={M.plastic} />
      <B s={[W, H, 0.13]} p={[0, 2.75, 0]} r={0.05} m={M.plastic} />
      <mesh geometry={plane(W - 0.14, H - 0.16)} material={material} position={[0, 2.76, 0.067]} />
      <B s={[0.08, 0.018, 0.02]} p={[W / 2 - 0.3, 1.0, 0.06]} m={screen === 'off' ? M.grey : emissive('#ffffff', 1.4)} />
    </group>
  );
}

export function KeyboardModel() {
  const keys = useMemo(() => {
    const out: V3[] = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 17; i++) if (!(r === 5 && i > 3 && i < 9)) out.push([-1.62 + i * 0.2 + (i > 13 ? 0.06 : 0), 0.21, -0.48 + r * 0.19]);
    return out;
  }, []);
  return <group><B s={[3.6, 0.14, 1.32]} p={[0, 0.09, 0]} r={0.05} m={M.aluDark} /><Many g={box(0.17, 0.1, 0.16, 0.025)} m={M.plasticSoft} at={keys} /><B s={[0.98, 0.1, 0.16]} p={[-0.32, 0.21, 0.47]} r={0.025} m={M.plasticSoft} /></group>;
}
export function MouseModel() {
  return <group><mesh geometry={geo('mouse', () => { const g = new THREE.SphereGeometry(0.5, 36, 24); g.scale(0.62, 0.55, 1.2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.1); g.computeVertexNormals(); return g; })} material={M.plasticSoft} position={[0, 0.06, 0]} castShadow /><B s={[0.05, 0.08, 0.17]} p={[0, 0.32, -0.3]} r={0.02} m={M.grey} /><B s={[0.008, 0.02, 0.42]} p={[0, 0.315, -0.3]} m={M.rubber} /></group>;
}

/** Any part by catalogue id, in its installed orientation. */
export function PartModel({ id, spin = 0, explode = 0, film, on, screen, lines, lang, block }: { id: string; spin?: Spin; explode?: number; film?: boolean; on?: boolean; screen?: ScreenKind; lines?: string[]; lang?: 'en' | 'ms'; block?: boolean }) {
  const p = getPart(id);
  switch (p.category) {
    case 'cpu': return <CpuModel part={p} explode={explode} />;
    case 'motherboard': return <BoardModel part={p} explode={explode} state={{ m2Heatsink: block, standby: on }} />;
    case 'ram': return <RamModel part={p} explode={explode} />;
    case 'gpu': return <GpuModel part={p} spin={spin} explode={explode} />;
    case 'storage': return <StorageModel part={p} explode={explode} />;
    case 'psu': return <PsuModel part={p} spin={spin} explode={explode} on={on} />;
    case 'cooler': return <CoolerModel part={p} spin={spin} explode={explode} film={film} block={block} />;
    case 'case': return <CaseModel part={p} explode={explode} state={{ panel: true }} />;
    case 'fan': return <Fan spin={spin} lit={!!on} />;
    case 'peripheral': return p.kind === 'monitor' ? <MonitorModel screen={screen} lines={lines} lang={lang} /> : p.kind === 'keyboard' ? <KeyboardModel /> : <MouseModel />;
  }
}
