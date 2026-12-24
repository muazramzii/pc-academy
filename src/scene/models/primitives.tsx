'use client';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, box, cyl } from '../gfx';
import type { V3 } from '../layout';

export const mm = (n: number) => n / 100;
type G = ThreeElements['group'];

export function B({ s, p, m, r = 0, rot, ...rest }: { s: V3; p?: V3; m: THREE.Material; r?: number; rot?: V3 } & Omit<ThreeElements['mesh'], 'scale'>) {
  return <mesh geometry={box(s[0], s[1], s[2], r)} material={m} position={p} rotation={rot} castShadow receiveShadow {...rest} />;
}
export function C({ r, r2, h, p, m, rot, seg }: { r: number; r2?: number; h: number; p?: V3; m: THREE.Material; rot?: V3; seg?: number }) {
  return <mesh geometry={cyl(r, r2 ?? r, h, seg)} material={m} position={p} rotation={rot} castShadow receiveShadow />;
}
/** One mesh of any shared geometry. */
export function X({ g, m, p, rot, shadow = true }: { g: THREE.BufferGeometry; m: THREE.Material; p?: V3; rot?: V3; shadow?: boolean }) {
  return <mesh geometry={g} material={m} position={p} rotation={rot} castShadow={shadow} receiveShadow />;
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
export function Hinge({ at, axis, angle, children }: { at: V3; axis: 'x' | 'y' | 'z'; angle: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null); const start = useRef(angle);
  useFrame((_, dt) => { const g = ref.current!; g.rotation[axis] = THREE.MathUtils.damp(g.rotation[axis], angle, 9, Math.min(dt, 0.05)); });
  return <group position={at}><group ref={ref} rotation={axis === 'x' ? [start.current, 0, 0] : axis === 'y' ? [0, start.current, 0] : [0, 0, start.current]}>{children}</group></group>;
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

/** Cross-head screw. Its axis points along y before rotation. */
export const Screw = ({ p, rot = [Math.PI / 2, 0, 0], s = 1 }: { p: V3; rot?: V3; s?: number }) => (
  <group position={p} rotation={rot} scale={s}><C r={0.027} r2={0.034} h={0.02} m={M.nickel} seg={16} /><B s={[0.034, 0.004, 0.0075]} p={[0, 0.0095, 0]} m={M.rubber} /><B s={[0.0075, 0.004, 0.034]} p={[0, 0.0095, 0]} m={M.rubber} /></group>
);

// ---------- Baking ----------

interface Baked { parts: { g: THREE.BufferGeometry; m: THREE.Material; shadow: boolean }[]; boxes: { inv: THREE.Matrix4; box: THREE.Box3; mat: THREE.Matrix4 }[] }
const baked = new Map<string, Baked>();

function bake(root: THREE.Object3D): Baked {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(); const groups = new Map<string, { m: THREE.Material; shadow: boolean; list: THREE.BufferGeometry[] }>(); const boxes: Baked['boxes'] = [];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const local = inv.clone().multiply(mesh.matrixWorld); const inst = mesh as THREE.InstancedMesh;
    const mats = inst.isInstancedMesh ? Array.from({ length: inst.count }, (_, i) => { const q = new THREE.Matrix4(); inst.getMatrixAt(i, q); return local.clone().multiply(q); }) : [local];
    const k = `${mesh.material.uuid}${mesh.castShadow}`; let g = groups.get(k); if (!g) { g = { m: mesh.material, shadow: mesh.castShadow, list: [] }; groups.set(k, g); }
    const src = mesh.geometry; src.computeBoundingBox();
    for (const q of mats) {
      const c = new THREE.BufferGeometry(); const n = src.attributes.position.count;
      c.setAttribute('position', src.attributes.position.clone()); c.setAttribute('normal', src.attributes.normal.clone()); c.setAttribute('uv', src.attributes.uv ? src.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      c.setIndex(src.index ? Array.from(src.index.array) : Array.from({ length: n }, (_, i) => i));
      c.applyMatrix4(q); g.list.push(c);
      // Small parts are never the thing being picked, so they stay out of the hit test.
      const size = src.boundingBox!.getSize(new THREE.Vector3()); if (Math.max(size.x, size.y, size.z) > 0.08) boxes.push({ inv: q.clone().invert(), box: src.boundingBox!.clone(), mat: q });
    }
  });
  return { parts: [...groups.values()].filter((q) => q.list.length).map(({ m, shadow, list }) => { const g = mergeGeometries(list)!; list.forEach((q) => q.dispose()); g.computeBoundingSphere(); return { g, m, shadow }; }), boxes };
}

/** Hit test against the outline boxes of the original pieces, which costs far less than testing every triangle. */
const boxRaycast = (boxes: Baked['boxes']) => function (this: THREE.Object3D, ray: THREE.Raycaster, hits: THREE.Intersection[]) {
  const toLocal = this.matrixWorld.clone().invert(); const base = ray.ray.clone().applyMatrix4(toLocal); const r = new THREE.Ray(); const p = new THREE.Vector3(); let best: THREE.Vector3 | null = null; let d = Infinity;
  for (const b of boxes) {
    r.copy(base).applyMatrix4(b.inv); if (!r.intersectBox(b.box, p)) continue;
    const w = p.clone().applyMatrix4(b.mat).applyMatrix4(this.matrixWorld); const q = w.distanceTo(ray.ray.origin); if (q < d) { d = q; best = w; }
  }
  if (best && d >= ray.near && d <= ray.far) hits.push({ distance: d, point: best, object: this });
};
const noRaycast = () => {};

function BakedGroup({ id, children }: { id: string; children: ReactNode }) {
  const src = useRef<THREE.Group>(null); const [b, setB] = useState(() => baked.get(id));
  useLayoutEffect(() => { if (b) return; const made = baked.get(id) ?? bake(src.current!); baked.set(id, made); setB(made); }, [b, id]);
  if (!b) return <group ref={src}>{children}</group>;
  const hit = boxRaycast(b.boxes);
  return <>{b.parts.map((q, i) => <mesh key={i} geometry={q.g} material={q.m} castShadow={q.shadow} receiveShadow raycast={i ? noRaycast : hit} />)}</>;
}

/**
 * Joins every piece that never moves into one mesh per material. A motherboard goes from about 150 draw calls to 20.
 * `id` has to name everything that changes the shape. The result is kept for as long as the page is open.
 */
export const Bake = ({ id, off, children }: { id: string; off?: boolean; children: ReactNode }) => (off ? <>{children}</> : <BakedGroup key={id} id={id}>{children}</BakedGroup>);
