'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import * as THREE from 'three';
import { part } from '@/sim/build';
import type { BuildConfiguration, L, SlotId } from '@/sim/types';
import { prefersReducedMotion } from '@/store/settings';
import { Cables } from './Cables';
import { boardMatrix, slotPose, type V3 } from './layout';
import { BoardModel, CaseModel, Fan, PartModel } from './models';

/** Where each part travels when the computer comes apart, in scene units. */
const AWAY: Partial<Record<SlotId, V3>> = {
  motherboard: [0, 0, 1.5], cpu: [0, 0.1, 2.7], cooler: [-0.35, 0.3, 4.3], dimm2: [0.5, 0.5, 2.5], dimm4: [0.95, 0.5, 2.5], m2_1: [-0.2, -0.25, 2.4], pcie1: [0.1, -0.75, 3.5],
  psu: [-0.7, -0.1, 3], fanFront1: [1.35, 0.15, 0.6], fanFront2: [1.35, -0.2, 0.6], fanRear: [-1.6, 0.3, 0.4],
};
const LABEL: Partial<Record<SlotId, { t: L; at: V3 }>> = {
  motherboard: { t: { en: 'Motherboard', ms: 'Papan induk' }, at: [1.15, -1.1, 0.1] }, cpu: { t: { en: 'CPU', ms: 'CPU' }, at: [0.24, 0.1, 0.05] }, cooler: { t: { en: 'CPU cooler', ms: 'Penyejuk CPU' }, at: [-0.4, -0.86, 1] },
  dimm4: { t: { en: 'Memory', ms: 'Memori' }, at: [0.08, 0.62, 0.3] }, m2_1: { t: { en: 'NVMe drive', ms: 'Pemacu NVMe' }, at: [-0.42, -0.12, 0] }, pcie1: { t: { en: 'Graphics card', ms: 'Kad grafik' }, at: [2.3, -0.2, 0.9] },
  psu: { t: { en: 'Power supply', ms: 'Bekalan kuasa' }, at: [0.2, -0.45, 0.8] }, fanFront1: { t: { en: 'Intake fans', ms: 'Kipas masuk' }, at: [0, 0.62, 0] }, fanRear: { t: { en: 'Exhaust fan', ms: 'Kipas keluar' }, at: [0, 0.62, 0] },
};

function Away({ by, p, delay = 0, children }: { by: V3; p: RefObject<number>; delay?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const k = THREE.MathUtils.smootherstep(THREE.MathUtils.clamp(p.current * 1.3 - delay, 0, 1), 0, 1);
    ref.current!.position.set(by[0] * k, by[1] * k, by[2] * k);
  });
  return <group ref={ref}>{children}</group>;
}

/** Labels are plain page elements placed over the canvas. Each frame moves them to their 3D anchor. */
export type Tags = RefObject<Map<string, HTMLElement>>;
export const HERO_LABELS = Object.entries(LABEL).map(([id, v]) => ({ id, t: v!.t }));

function Anchor({ id, at, tags, show = true }: { id: string; at: V3; tags: Tags; show?: boolean }) {
  const ref = useRef<THREE.Group>(null); const v = useMemo(() => new THREE.Vector3(), []); const { camera, size } = useThree();
  useFrame(() => {
    const el = tags.current?.get(id); if (!el) return;
    ref.current!.getWorldPosition(v).project(camera);
    el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`;
    el.style.opacity = show && v.z < 1 ? '1' : '0';
  });
  useEffect(() => () => { const el = tags.current?.get(id); if (el) el.style.opacity = '0'; }, [id, tags]);
  return <group ref={ref} position={at} />;
}

export interface HeroProps { build: BuildConfiguration; explode: RefObject<number>; turning: boolean; panel: boolean; on: boolean; led: 'CPU' | null; clearance?: { gpu: number; limit: number; fits: boolean } | null; tags: Tags }

export function HeroScene({ build: b, explode, turning, panel, on, led, clearance, tags }: HeroProps) {
  const root = useRef<THREE.Group>(null); const light = useRef<THREE.PointLight>(null); const harness = useRef<THREE.Group>(null); const clock = useRef(0);
  const [apart, setApart] = useState(false);
  const eased = useRef(0);
  const bm = useMemo(() => boardMatrix(b), [b]); const mb = part(b, 'motherboard', 'motherboard')!; const box = part(b, 'case', 'case')!;
  useFrame(({ invalidate }, dt) => {
    const d = Math.min(dt, 0.05); const calm = prefersReducedMotion();
    if ((turning && !calm) || Math.abs(eased.current - explode.current) > 0.0005) invalidate();
    eased.current = calm ? Math.round(explode.current) : THREE.MathUtils.damp(eased.current, explode.current, 7, d);
    if (turning && !calm) clock.current += d;
    const goal = turning && !calm ? Math.sin(clock.current * 0.26) * 0.55 - 0.12 : 0;
    root.current!.rotation.y = calm ? goal : THREE.MathUtils.damp(root.current!.rotation.y, goal, 2.2, d);
    light.current!.intensity = THREE.MathUtils.damp(light.current!.intensity, on ? 26 : 9, 1.6, d);
    harness.current!.visible = eased.current < 0.04;
    const a = eased.current > 0.72; if (a !== apart) setApart(a);
  });
  const spin = on ? 20 * (prefersReducedMotion() ? 0.12 : 1) : 0;
  const place = (slot: SlotId, model: ReactNode, delay = 0) => (
    <Away key={slot} by={AWAY[slot] ?? [0, 0, 0]} p={eased} delay={delay}>
      <group matrixAutoUpdate={false} matrix={slotPose(b, slot).matrix}>{model}</group>
      <group position={new THREE.Vector3().setFromMatrixPosition(slotPose(b, slot).matrix)}>{LABEL[slot] && <Anchor id={slot} at={LABEL[slot]!.at} tags={tags} show={apart} />}</group>
    </Away>
  );
  const m = (slot: SlotId, s = 0) => (b.slots[slot] ? place(slot, <PartModel id={b.slots[slot]!.id} spin={s} on={b.psuSwitch} />, 0.05) : null);
  return (
    <group ref={root}>
      <pointLight ref={light} position={[0.7, 3.6, 0.95]} distance={6} decay={1.7} color="#eef4ff" intensity={0} />
      <CaseModel part={box} explode={apart ? 1 : 0} state={{ panel, standoffs: 'correct', ioShield: true, covers: true, board: mb, on, ledOk: true }} />
      <Away by={AWAY.motherboard!} p={eased}>
        <group matrixAutoUpdate={false} matrix={bm}><BoardModel part={mb} state={{ hasCpu: true, dimmFilled: ['dimm2', 'dimm4'], m2Heatsink: !apart, battery: true, standby: true, led, screws: true }} /></group>
        <group position={new THREE.Vector3().setFromMatrixPosition(bm)}><Anchor id="motherboard" at={LABEL.motherboard!.at} tags={tags} show={apart} /></group>
      </Away>
      {place('cpu', <PartModel id={b.slots.cpu!.id} />, 0.1)}
      {m('dimm2')}{m('dimm4')}{m('m2_1')}
      {place('cooler', <PartModel id={b.slots.cooler!.id} spin={spin} />, 0.25)}
      {m('pcie1', led ? 0 : spin * 0.7)}
      {m('psu', spin * 0.45)}
      {(['fanFront1', 'fanFront2', 'fanRear'] as SlotId[]).map((s) => place(s, <group rotation={[0, s === 'fanRear' ? Math.PI : 0, 0]}><Fan spin={spin * 0.8} light={on} lit={on} /></group>, 0.1))}
      <group ref={harness}><Cables build={b} onPick={() => {}} skip={['ac']} /></group>
      {clearance && <Ruler {...clearance} tags={tags} y={slotPose(b, 'pcie1').matrix.elements[13] - 0.55} from={-box.size.l / 200 + 0.2} z={1.35} />}
    </group>
  );
}

/** A dimension line for the length of the graphics card against the limit of the case. */
function Ruler({ gpu, limit, fits, y, from, z, tags }: { gpu: number; limit: number; fits: boolean; y: number; from: number; z: number; tags: Tags }) {
  const c = fits ? '#34c759' : '#ff453a'; const g = gpu / 100; const m = limit / 100;
  const bar = (x: number, h: number, color: string) => <mesh position={[from + x, y, z]}><boxGeometry args={[0.014, h, 0.014]} /><meshBasicMaterial color={color} /></mesh>;
  return (
    <group>
      <mesh position={[from + g / 2, y, z]}><boxGeometry args={[g, 0.016, 0.016]} /><meshBasicMaterial color={c} /></mesh>
      {bar(0, 0.22, c)}{bar(g, 0.22, c)}{bar(m, 0.4, '#f5f5f7')}
      <Anchor id="gpu-mm" at={[from + g / 2, y - 0.2, z]} tags={tags} /><Anchor id="case-mm" at={[from + m, y + 0.36, z]} tags={tags} />
    </group>
  );
}
