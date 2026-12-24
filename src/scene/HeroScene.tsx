'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import * as THREE from 'three';
import { awayAt, LAST, panelOffAt } from '@/data/teardown';
import { part } from '@/sim/build';
import type { BuildConfiguration, L, SlotId } from '@/sim/types';
import { wake } from './pulse';
import { prefersReducedMotion } from '@/store/settings';
import { Airflow } from './Airflow';
import { Cables } from './Cables';
import { geo } from './gfx';
import { boardMatrix, ghostOffset, slotPose, type V3 } from './layout';
import { BoardModel, CaseModel, Fan, PartModel } from './models';

/** Where each part travels when the computer comes apart, in scene units. */
const AWAY: Partial<Record<SlotId, V3>> = {
  motherboard: [0, 0, 1.5], cpu: [0, 0.1, 2.7], cooler: [-0.35, 0.3, 4.3], dimm2: [0.5, 0.5, 2.5], dimm4: [0.95, 0.5, 2.5], m2_1: [-0.2, -0.25, 2.4], pcie1: [0.1, -0.75, 3.5],
  psu: [-0.7, -0.1, 3], fanFront1: [1.35, 0.15, 0.6], fanFront2: [1.35, -0.2, 0.6], fanRear: [-1.6, 0.3, 0.4], fanTop: [0, 1.3, 0],
};
const LABEL: Partial<Record<SlotId, { t: L; at: V3 }>> = {
  motherboard: { t: { en: 'Motherboard', ms: 'Papan induk' }, at: [1.15, -1.1, 0.1] }, cpu: { t: { en: 'CPU', ms: 'CPU' }, at: [0.24, 0.1, 0.05] }, cooler: { t: { en: 'CPU cooler', ms: 'Penyejuk CPU' }, at: [-0.4, -0.86, 1] },
  dimm4: { t: { en: 'Memory', ms: 'Memori' }, at: [0.08, 0.62, 0.3] }, m2_1: { t: { en: 'NVMe drive', ms: 'Pemacu NVMe' }, at: [-0.42, -0.12, 0] }, pcie1: { t: { en: 'Graphics card', ms: 'Kad grafik' }, at: [2.3, -0.2, 0.9] },
  psu: { t: { en: 'Power supply', ms: 'Bekalan kuasa' }, at: [0.2, -0.45, 0.8] }, fanFront1: { t: { en: 'Intake fans', ms: 'Kipas masuk' }, at: [0, 0.62, 0] }, fanRear: { t: { en: 'Exhaust fan', ms: 'Kipas keluar' }, at: [0, 0.62, 0] },
};

/** Carries a part along its way out. `p` is the scroll position, from the complete computer to the rebuilt one. */
function Away({ slot, p, children }: { slot: SlotId; p: RefObject<number>; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null); const by = AWAY[slot] ?? [0, 0, 0];
  useFrame(() => { const k = awayAt(slot, p.current); ref.current!.position.set(by[0] * k, by[1] * k, by[2] * k); });
  return <group ref={ref}>{children}</group>;
}

/** A module held over its slot until it is turned the right way and pressed in. */
function Lifted({ turned, seated, children }: { turned: boolean; seated: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = ref.current!; const d = prefersReducedMotion() ? 1 : 1 - Math.exp(-8 * Math.min(dt, 0.05)); const z = seated ? 0 : 1.15; const a = turned ? 0 : Math.PI;
    g.position.z += (z - g.position.z) * d; g.rotation.z += (a - g.rotation.z) * d;
    if (Math.abs(z - g.position.z) > 0.001 || Math.abs(a - g.rotation.z) > 0.001) wake(150);
  });
  return <group ref={ref} position={[0, 0, seated ? 0 : 1.15]} rotation={[0, 0, turned ? 0 : Math.PI]}>{children}</group>;
}

function Outline({ size, at }: { size: V3; at: V3 }) {
  const s = size.map((v) => v + 0.04) as V3;
  return <lineSegments position={at} geometry={geo(`hero-line${s.join()}`, () => new THREE.EdgesGeometry(new THREE.BoxGeometry(...s)))} raycast={() => null}><lineBasicMaterial color="#22d3ee" depthTest={false} transparent /></lineSegments>;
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

export interface HeroProps {
  build: BuildConfiguration;
  /** Scroll position of the teardown, 0 to LAST. */
  along: RefObject<number>;
  turning: boolean; panel: boolean; on: boolean; led: 'CPU' | null; air?: boolean;
  /** The second memory module while the visitor fits it. */
  module?: { turned: boolean; seated: boolean } | null;
  clearance?: { gpu: number; limit: number; fits: boolean } | null;
  tags: Tags;
  /** Opens a part that was clicked. */
  onPart?: (id: string) => void;
}

export function HeroScene({ build: b, along, turning, panel, on, led, air, module, clearance, tags, onPart }: HeroProps) {
  const root = useRef<THREE.Group>(null); const light = useRef<THREE.PointLight>(null); const harness = useRef<THREE.Group>(null); const clock = useRef(0);
  const [stop, setStop] = useState(0); const [hover, setHover] = useState<SlotId | null>(null); const gl = useThree((q) => q.gl);
  const eased = useRef(0);
  const bm = useMemo(() => boardMatrix(b), [b]); const mb = part(b, 'motherboard', 'motherboard')!; const box = part(b, 'case', 'case')!;
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05); const calm = prefersReducedMotion(); const goalS = calm ? Math.round(along.current) : along.current;
    if ((turning && !calm) || Math.abs(eased.current - goalS) > 0.0005) wake(150);
    eased.current = calm ? goalS : THREE.MathUtils.damp(eased.current, goalS, 7, d);
    if (turning && !calm) clock.current += d;
    const goal = turning && !calm ? Math.sin(clock.current * 0.26) * 0.55 - 0.12 : 0;
    root.current!.rotation.y = calm ? goal : THREE.MathUtils.damp(root.current!.rotation.y, goal, 2.2, d);
    light.current!.intensity = THREE.MathUtils.damp(light.current!.intensity, on ? 26 : 9, 1.6, d);
    harness.current!.visible = eased.current < 1.12 || eased.current > LAST - 0.06;
    const now = Math.floor(eased.current * 4 + 0.001) / 4; if (now !== stop) setStop(now);
  });
  useEffect(() => () => { gl.domElement.style.cursor = ''; }, [gl]);
  useEffect(() => { wake(900); });
  const open = panelOffAt(stop); const bare = stop >= 5.75 && stop < LAST - 0.5;
  const spin = on ? 20 * (prefersReducedMotion() ? 0.12 : 1) : 0;
  const place = (slot: SlotId, model: ReactNode) => {
    const id = b.slots[slot]?.id; const pose = slotPose(b, slot);
    return (
      <Away key={slot} slot={slot} p={eased}>
        <group matrixAutoUpdate={false} matrix={pose.matrix}
          onPointerOver={onPart && ((e) => { e.stopPropagation(); setHover(slot); gl.domElement.style.cursor = 'pointer'; })} onPointerOut={onPart && (() => { setHover((h) => (h === slot ? null : h)); gl.domElement.style.cursor = ''; })}
          onClick={onPart && id ? (e) => { if (e.delta > 5) return; e.stopPropagation(); onPart(id); } : undefined}>
          {model}{hover === slot && <Outline size={pose.size} at={ghostOffset(slot, pose.size)} />}
        </group>
        <group position={new THREE.Vector3().setFromMatrixPosition(pose.matrix)}>{LABEL[slot] && <Anchor id={slot} at={LABEL[slot]!.at} tags={tags} show={awayAt(slot, stop) > 0.6 || hover === slot || (slot === 'dimm4' && !!module && !module.seated)} />}</group>
      </Away>
    );
  };
  const m = (slot: SlotId, s = 0) => (b.slots[slot] ? place(slot, <PartModel id={b.slots[slot]!.id} spin={s} on={b.psuSwitch} />) : null);
  const inSlot = ['dimm2', ...(module && !module.seated ? [] : ['dimm4'])];
  return (
    <group ref={root}>
      <pointLight ref={light} position={[0.7, 3.6, 0.95]} distance={6} decay={1.7} color="#eef4ff" intensity={0} />
      <CaseModel part={box} explode={bare ? 1 : 0} state={{ panel: panel && !open, standoffs: 'correct', ioShield: true, covers: true, board: mb, on, ledOk: true }} />
      <Away slot="motherboard" p={eased}>
        <group matrixAutoUpdate={false} matrix={bm}><BoardModel part={mb} state={{ hasCpu: true, dimmFilled: inSlot, m2Heatsink: stop < 4 || stop > LAST - 0.3, battery: true, standby: true, led, screws: true }} /></group>
        <group position={new THREE.Vector3().setFromMatrixPosition(bm)}><Anchor id="motherboard" at={LABEL.motherboard!.at} tags={tags} show={bare} /></group>
      </Away>
      {place('cpu', <PartModel id={b.slots.cpu!.id} />)}
      {m('dimm2')}
      {b.slots.dimm4 && place('dimm4', module ? <Lifted {...module}><PartModel id={b.slots.dimm4.id} on={b.psuSwitch} /></Lifted> : <PartModel id={b.slots.dimm4.id} on={b.psuSwitch} />)}
      {m('m2_1')}
      {b.slots.cooler && place('cooler', <PartModel id={b.slots.cooler.id} spin={spin} />)}
      {m('pcie1', led ? 0 : spin * 0.7)}
      {m('psu', spin * 0.45)}
      {(['fanFront1', 'fanFront2', 'fanRear', 'fanTop'] as SlotId[]).filter((s) => b.slots[s]).map((s) => { const runs = b.cables[s as 'fanRear'] !== 'off'; const back = b.fanDirection[s as 'fanRear'] === 'exhaust'; return place(s, <group rotation={[0, back ? Math.PI : 0, 0]}><Fan spin={runs ? spin * 0.8 : 0} light={on && runs} lit={on && runs} /></group>); })}
      <group ref={harness}><Cables build={b} onPick={() => {}} skip={['ac']} /></group>
      {air && <Airflow b={b} />}
      {clearance && <Ruler {...clearance} tags={tags} y={slotPose(b, 'pcie1').matrix.elements[13] - 0.55} from={-box.size.l / 200 + 0.2} z={1.35} />}
    </group>
  );
}

/** A dimension line for the length of the graphics card against the limit of the case. */
function Ruler({ gpu, limit, fits, y, from, z, tags }: { gpu: number; limit: number; fits: boolean; y: number; from: number; z: number; tags: Tags }) {
  const c = fits ? '#22c55e' : '#ef4444'; const g = gpu / 100; const m = limit / 100;
  const bar = (x: number, h: number, color: string) => <mesh position={[from + x, y, z]}><boxGeometry args={[0.014, h, 0.014]} /><meshBasicMaterial color={color} /></mesh>;
  return (
    <group>
      <mesh position={[from + g / 2, y, z]}><boxGeometry args={[g, 0.016, 0.016]} /><meshBasicMaterial color={c} /></mesh>
      {bar(0, 0.22, c)}{bar(g, 0.22, c)}{bar(m, 0.4, '#f8fafc')}
      <Anchor id="gpu-mm" at={[from + g / 2, y - 0.2, z]} tags={tags} /><Anchor id="case-mm" at={[from + m, y + 0.36, z]} tags={tags} />
    </group>
  );
}
