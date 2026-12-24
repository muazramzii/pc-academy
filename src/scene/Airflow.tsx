'use client';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FAN_SLOTS, fanRuns, isOn, part } from '@/sim/build';
import type { BuildConfiguration } from '@/sim/types';
import { prefersReducedMotion, useLang } from '@/store/settings';
import { canvasTexture, geo } from './gfx';
import { caseLayout, type V3 } from './layout';

/** A small sign that always faces the camera. */
export function Plate({ text, at }: { text: string; at: V3 }) {
  const map = canvasTexture(`plate-${text}`, 384, 88, (c, W, H) => { c.fillStyle = 'rgba(14,20,30,0.88)'; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 16); c.fill(); c.fillStyle = '#f8fafc'; c.font = '600 48px "Manrope Variable", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 3, W - 24); });
  return <sprite position={at} scale={[1.05, 0.24, 1]} raycast={() => null}><spriteMaterial map={map} transparent depthTest={false} toneMapped={false} /></sprite>;
}

/** Moving dots along the paths the simulated air takes, with an arrow and a word at each fan. An illustration, not fluid dynamics. */
export function Airflow({ b }: { b: BuildConfiguration }) {
  const N = 260; const ref = useRef<THREE.InstancedMesh>(null); const { x } = useLang();
  const box = part(b, 'case', 'case');
  const { lanes, fans } = useMemo(() => {
    if (!box) return { lanes: [], fans: [] };
    const c = caseLayout(box); const V = (...a: [number, number, number]) => new THREE.Vector3(...a);
    const on = FAN_SLOTS.filter((s) => fanRuns(b, s)).map((id) => ({ id, p: V(...c.fans[id]), dir: b.fanDirection[id], v: b.fanSpeed[id] }));
    const outside = (p: THREE.Vector3, id: string) => (id === 'fanTop' ? p.clone().add(V(0, 1.15, 0)) : id === 'fanRear' ? V(-c.l / 2 - 1.3, p.y, p.z) : V(c.l / 2 + 1.2, p.y, p.z));
    const ins = on.filter((f) => f.dir === 'intake'); const outs = on.filter((f) => f.dir === 'exhaust');
    if (part(b, 'cooler', 'cooler')?.type === 'aio' && isOn(b, 'cpuFan')) outs.push({ id: 'fanTop', p: V(0, c.h - 0.2, 0.12), dir: 'exhaust', v: 1 });
    const mid = V(0.1, c.h * 0.55, 0.25); const curves: { k: THREE.CatmullRomCurve3; speed: number; share: number }[] = [];
    const add = (pts: THREE.Vector3[], v: number, share: number) => curves.push({ k: new THREE.CatmullRomCurve3(pts), speed: 0.06 + 0.28 * v, share });
    for (const i of ins) for (const o of outs) add([outside(i.p, i.id), i.p, mid.clone().lerp(i.p, 0.4), mid.clone().lerp(o.p, 0.5), o.p, outside(o.p, o.id)], (i.v + o.v) / 2, i.v * o.v);
    // With no partner, air turns around inside and finds its way out slowly.
    if (!outs.length) for (const i of ins) add([outside(i.p, i.id), i.p, mid.clone().lerp(i.p, 0.4), mid.clone().add(V(-0.7, 0.5, 0)), mid.clone().add(V(-0.3, -0.9, 0.1)), mid.clone().add(V(0.5, -0.6, 0))], i.v * 0.45, i.v);
    if (!ins.length) for (const o of outs) add([mid.clone().add(V(0.7, -0.8, 0)), mid.clone().add(V(0.2, 0.2, 0)), mid.clone().lerp(o.p, 0.6), o.p, outside(o.p, o.id)], o.v * 0.45, o.v);
    if (!on.length && !outs.length) add([mid.clone().add(V(0.4, -0.7, 0)), mid.clone().add(V(0.5, 0.4, 0)), mid.clone().add(V(-0.3, 0.8, 0)), mid.clone().add(V(-0.6, 0, 0)), mid.clone().add(V(-0.1, -0.8, 0))], 0, 1);
    if (!b.sidePanel) add([mid.clone().add(V(0, -0.4, 0)), mid.clone().add(V(0.1, 0.3, 0.8)), mid.clone().add(V(0.1, 1.1, 2.4))], 0.15, 0.7);
    return { lanes: curves, fans: on.map((f) => ({ ...f, tip: outside(f.p, f.id).lerp(f.p, 0.45) })) };
  }, [b, box]);
  // Busy lanes carry more of the dots.
  const pick = useMemo(() => { const sum = lanes.reduce((n, q) => n + q.share, 0); let left = 0; return lanes.flatMap((q, i) => { left += (q.share / sum) * N; const n = Math.floor(left); left -= n; return Array<number>(n).fill(i); }); }, [lanes]);
  const o = useMemo(() => new THREE.Object3D(), []); const cool = useMemo(() => new THREE.Color('#6fb7ff'), []); const hot = useMemo(() => new THREE.Color('#ff8a3c'), []); const col = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock, invalidate }) => {
    if (!ref.current || !lanes.length) return; if (!prefersReducedMotion()) invalidate();
    for (let i = 0; i < N; i++) {
      const lane = lanes[pick[i] ?? 0]; const t = (i * 0.618 + (prefersReducedMotion() ? 0 : clock.elapsedTime) * lane.speed * (0.7 + ((i * 37) % 10) / 16)) % 1;
      lane.k.getPoint(t, o.position); const s = 0.42 * Math.sin(i * 12.9); const u = 0.42 * Math.cos(i * 7.7);
      o.position.y += s * 0.9; o.position.z += u * 0.9; o.scale.setScalar(Math.sin(t * Math.PI) * 1 + 0.15); o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix); ref.current.setColorAt(i, col.copy(cool).lerp(hot, THREE.MathUtils.smoothstep(t, 0.35, 0.8)));
    }
    ref.current.instanceMatrix.needsUpdate = true; if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });
  if (!lanes.length) return null;
  const turn = (f: (typeof fans)[number]): V3 => { const inn = f.dir === 'intake'; return f.id === 'fanTop' ? [0, 0, inn ? Math.PI : 0] : [0, 0, (f.id === 'fanRear') === inn ? -Math.PI / 2 : Math.PI / 2]; };
  return (
    <>
      <instancedMesh ref={ref} args={[geo('puff', () => new THREE.SphereGeometry(0.024, 8, 6)), undefined, N]} frustumCulled={false} raycast={() => null}><meshBasicMaterial transparent opacity={0.8} /></instancedMesh>
      {fans.map((f) => (
        <group key={f.id} position={f.tip} raycast={() => null}>
          <group rotation={turn(f)} scale={0.6 + 0.5 * f.v}><mesh geometry={geo('arrow-head', () => new THREE.ConeGeometry(0.13, 0.26, 18))} position={[0, 0.2, 0]}><meshBasicMaterial color={f.dir === 'intake' ? '#6fb7ff' : '#ff8a3c'} /></mesh><mesh geometry={geo('arrow-tail', () => new THREE.CylinderGeometry(0.045, 0.045, 0.34, 12))} position={[0, -0.08, 0]}><meshBasicMaterial color={f.dir === 'intake' ? '#6fb7ff' : '#ff8a3c'} /></mesh></group>
          <Plate text={`${f.dir === 'intake' ? x('Intake', 'Masuk') : x('Exhaust', 'Keluar')} ${Math.round(f.v * 100)}%`} at={[0, f.id === 'fanTop' ? 0.4 : 0.32, 0]} />
        </group>
      ))}
    </>
  );
}
