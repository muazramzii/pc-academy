'use client';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { findPart, getPart } from '@/data/hardware';
import { candidateSlots } from '@/sim/assembly';
import { FAN_SLOTS, fanRuns, isOn, part } from '@/sim/build';
import { getAttachment, getConnector } from '@/sim/connectors';
import { DAB } from '@/sim/paste';
import { screwPlan } from '@/sim/screws';
import type { BuildConfiguration, Category, FanSlot, SlotId } from '@/sim/types';
import { currentEvent, useWorkshop, type Place, type Selection } from '@/store/workshop';
import { prefersReducedMotion, useLang, useSettings } from '@/store/settings';
import { Cables, ConnectorTargets } from './Cables';
import { M, box as boxGeo, canvasTexture, geo, shellMaterials } from './gfx';
import { boardLayout, boardMatrix, cableTarget, caseLayout, hubPose, posOf, slotPose, type Pose, type V3 } from './layout';
import { BoardModel, CaseModel, PartModel, Radiator, type ScreenKind } from './models';
import { wake } from './pulse';

const mm = (n: number) => n / 100;

/** Moves a group toward a world matrix. */
function Follow({ to, children }: { to: THREE.Matrix4; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const goal = useMemo(() => { const p = new THREE.Vector3(); const q = new THREE.Quaternion(); to.decompose(p, q, new THREE.Vector3()); return { p, q }; }, [to]);
  const start = useRef(true);
  const lift = useRef(0);
  useEffect(() => { if (start.current) { ref.current!.position.copy(goal.p); ref.current!.quaternion.copy(goal.q); start.current = false; } else if (!prefersReducedMotion() && ref.current!.position.distanceTo(goal.p) > 0.5) lift.current = 1; }, [goal]);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05); const g = ref.current!;
    if (prefersReducedMotion()) { g.position.copy(goal.p); g.quaternion.copy(goal.q); return; }
    lift.current = THREE.MathUtils.damp(lift.current, 0, 2.4, d);
    // Comes in from the open side, so the board does not pass through the case walls.
    const via = goal.p.clone().add(new THREE.Vector3(0, 0, lift.current * 4.2));
    g.position.lerp(via, 1 - Math.exp(-6 * d)); g.quaternion.slerp(goal.q, 1 - Math.exp(-6 * d));
  });
  return <group ref={ref}>{children}</group>;
}

/** Drops a part in along its mounting axis, and leaves it slightly proud until it is pressed home. */
function Insert({ seated, away, axis, children }: { seated: boolean; away: number; axis: V3; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const v = useRef(prefersReducedMotion() ? 0 : 1);
  useFrame((_, dt) => {
    const goal = away + (seated ? 0 : 0.075);
    v.current = prefersReducedMotion() ? goal : THREE.MathUtils.damp(v.current, goal, 7, Math.min(dt, 0.05));
    ref.current!.position.set(axis[0] * v.current, axis[1] * v.current, axis[2] * v.current);
  });
  return <group ref={ref}>{children}</group>;
}

const ghostOffset = (slot: SlotId, s: V3): V3 => {
  if (slot === 'pcie1') return [s[0] / 2, -0.14, s[2] / 2];
  if (slot === 'case' || slot === 'monitor' || slot === 'keyboard' || slot === 'mouse') return [0, s[1] / 2, 0];
  if (slot === 'psu' || slot.startsWith('fan') || slot.startsWith('bay')) return [0, 0, 0];
  if (slot === 'motherboard') return [0, 0, 0.05];
  return [0, 0, s[2] / 2];
};

const COLOR = { valid: '#22c55e', invalid: '#ef4444', partial: '#f59e0b', selected: '#4b8df8', hint: '#4b8df8', hover: '#22d3ee' };

/** Name beside a part, so that outlines never rely on colour alone. */
const Tag = ({ at, children }: { at: V3; children: ReactNode }) => <Html position={at} center zIndexRange={[15, 5]} style={{ pointerEvents: 'none' }}><span className="block whitespace-nowrap rounded-sm bg-panel/95 px-2 py-0.5 text-xs font-semibold text-text shadow-md">{children}</span></Html>;

function Ghost({ pose, slot, tone, onClick, fill = true, label }: { pose: Pose; slot: SlotId; tone: keyof typeof COLOR; onClick?: () => void; fill?: boolean; label?: ReactNode }) {
  const m = useRef<THREE.MeshBasicMaterial>(null);
  const [hover, setHover] = useState(false);
  useFrame(({ clock, invalidate }) => { if (!fill) return; if (!prefersReducedMotion()) invalidate(); if (m.current) m.current.opacity = (hover ? 0.34 : 0.14) + (prefersReducedMotion() ? 0.05 : 0.05 * Math.sin(clock.elapsedTime * 3.2)); });
  const pad = 0.03; const s = pose.size.map((v) => v + pad) as V3;
  const g = geo(`gh${s.join()}`, () => new THREE.BoxGeometry(...s));
  const e = geo(`ghe${s.join()}`, () => new THREE.EdgesGeometry(new THREE.BoxGeometry(...s)));
  // A blocked position is also crossed out.
  const cross = geo(`ghx${s.join()}`, () => { const [a, b, c] = s.map((v) => v / 2); return new THREE.BufferGeometry().setFromPoints([[-a, -b, c], [a, b, c], [-a, b, c], [a, -b, c], [-a, b, -c], [a, b, c], [-a, b, c], [a, b, -c]].map((p) => new THREE.Vector3(...p))); });
  return (
    <group matrixAutoUpdate={false} matrix={pose.matrix}>
      <group position={ghostOffset(slot, pose.size)}>
        {fill && <mesh geometry={g} onClick={onClick ? (ev) => { if (ev.delta > 5) return; ev.stopPropagation(); onClick(); } : undefined} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}><meshBasicMaterial ref={m} color={COLOR[tone]} transparent depthWrite={false} /></mesh>}
        <lineSegments geometry={e} raycast={() => null}><lineBasicMaterial color={COLOR[tone]} transparent opacity={0.95} depthTest={false} /></lineSegments>
        {tone === 'invalid' && <lineSegments geometry={cross} raycast={() => null}><lineBasicMaterial color={COLOR.invalid} transparent opacity={0.8} depthTest={false} /></lineSegments>}
        {label && <Tag at={[0, s[1] / 2, s[2] / 2]}>{label}</Tag>}
      </group>
    </group>
  );
}

function CableMarker({ build, sel, color }: { build: BuildConfiguration; sel: Selection; color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock, camera, invalidate }) => { if (!prefersReducedMotion()) invalidate(); ref.current?.quaternion.copy(camera.quaternion); ref.current?.scale.setScalar(prefersReducedMotion() ? 1 : 1 + 0.08 * Math.sin(clock.elapsedTime * 4)); });
  const t = cableTarget(build, sel.cable!);
  if (!t) return null;
  return <group ref={ref} position={t.pos}><mesh geometry={geo('ringMark', () => new THREE.RingGeometry(0.3, 0.335, 48))} raycast={() => null} renderOrder={10}><meshBasicMaterial color={color} depthTest={false} transparent /></mesh></group>;
}

/** The part in the user's hand. Drag it to a mounting point, or use the buttons and keyboard. */
function HeldPart() {
  const held = useWorkshop((s) => s.held)!; const build = useWorkshop((s) => s.build);
  const ref = useRef<THREE.Group>(null); const turn = useRef<THREE.Group>(null);
  const drag = useRef<{ plane: THREE.Plane; off: THREE.Vector3 } | null>(null);
  const { camera, gl, size, controls } = useThree();
  const cat = getPart(held.id).category; const mode = useWorkshop((s) => s.mode);
  const targets = useMemo(() => {
    const { valid, invalid } = candidateSlots(build, held.id);
    const list: { slot: SlotId; place?: Place; pose: Pose; ok: boolean }[] = [];
    for (const slot of [...valid, ...invalid]) {
      const ok = valid.includes(slot);
      if (slot === 'motherboard') {
        if (mode !== 'demo') list.push({ slot, place: 'bench', pose: slotPose(build, slot, held.id, 'bench'), ok });
        if (build.slots.case) list.push({ slot, place: 'case', pose: slotPose(build, slot, held.id, 'case'), ok });
      } else list.push({ slot, pose: slotPose(build, slot, held.id), ok });
    }
    return list;
  }, [build, held.id, mode]);
  const home = targets.find((t) => t.slot === 'dimm2') ?? targets.find((t) => t.slot === 'dimm4') ?? targets[0];
  const base = (mode === 'demo' && cat === 'motherboard' && targets.find((t) => t.place === 'case')) || home;
  useEffect(() => {
    if (!base) { ref.current?.position.set(-3, 1.4, 3); return; }
    const away = cat === 'motherboard' || cat === 'gpu' || cat === 'psu' ? 2.2 : cat === 'case' ? 0 : cat === 'cooler' ? 1.7 : 0.95;
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(cat === 'cpu' ? 0.45 : 0.5);
    const p = posOf(base.pose.matrix).addScaledVector(base.pose.normal, away).add(cat === 'case' ? new THREE.Vector3(0, 0.6, 0) : side);
    ref.current!.position.copy(p);
    const q = new THREE.Quaternion(); base.pose.matrix.decompose(new THREE.Vector3(), q, new THREE.Vector3()); ref.current!.quaternion.copy(q);
  }, [held.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const axis = cat === 'psu' ? 'x' : cat === 'peripheral' || cat === 'case' ? 'y' : 'z';
  useFrame((_, dt) => { const g = turn.current!; const goal = (held.turns * Math.PI) / 2; g.rotation[axis] = THREE.MathUtils.damp(g.rotation[axis], goal < g.rotation[axis] - 0.01 ? goal + Math.PI * 2 : goal, 11, Math.min(dt, 0.05)); if (g.rotation[axis] > Math.PI * 2 - 0.004) g.rotation[axis] = 0; });

  useEffect(() => {
    const el = gl.domElement; const ray = new THREE.Raycaster();
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera); };
    const move = (e: PointerEvent) => {
      if (!drag.current) return; at(e);
      const hit = ray.ray.intersectPlane(drag.current.plane, new THREE.Vector3());
      if (hit) ref.current!.position.copy(hit.add(drag.current.off));
    };
    const up = () => {
      if (!drag.current) return;
      drag.current = null; if (controls) (controls as unknown as { enabled: boolean }).enabled = true;
      const px = (v: THREE.Vector3) => { const p = v.clone().project(camera); return new THREE.Vector2(((p.x + 1) / 2) * size.width, ((1 - p.y) / 2) * size.height); };
      const me = px(ref.current!.position);
      const near = targets.map((t) => ({ t, d: px(posOf(t.pose.matrix)).distanceTo(me) })).sort((a, b) => a.d - b.d)[0];
      const st = useWorkshop.getState();
      if (near && near.d < Math.max(46, size.width * 0.055)) st.place(near.t.slot, near.t.place);
      else st.say({ en: 'Not over a mounting point yet. Drag the part until it lines up with a highlighted area.', ms: 'Belum berada di atas titik pemasangan. Seret bahagian sehingga sejajar dengan kawasan yang diserlahkan.' }, 'info');
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); if (controls) (controls as unknown as { enabled: boolean }).enabled = true; };
  }, [camera, gl, size, controls, targets]);

  const ghosts = useSettings((s) => s.ghosts); const { x } = useLang();
  return (
    <>
      {ghosts && targets.map((t) => <Ghost key={t.slot + (t.place ?? '')} pose={t.pose} slot={t.slot} tone={t.ok ? 'valid' : 'invalid'} label={t.ok ? undefined : x('Does not fit here', 'Tidak muat di sini')} onClick={() => useWorkshop.getState().place(t.slot, t.place)} />)}
      <group ref={ref} onPointerDown={(e) => {
        e.stopPropagation(); if (controls) (controls as unknown as { enabled: boolean }).enabled = false;
        const n = camera.getWorldDirection(new THREE.Vector3()).negate(); const p = ref.current!.position;
        drag.current = { plane: new THREE.Plane().setFromNormalAndCoplanarPoint(n, e.point), off: p.clone().sub(e.point) };
      }} onPointerOver={() => { gl.domElement.style.cursor = 'grab'; }} onPointerOut={() => { gl.domElement.style.cursor = ''; }}>
        <group ref={turn}><PartModel id={held.id} film={cat === 'cooler' && build.coolerFilm} /></group>
      </group>
    </>
  );
}

/** A small sign that always faces the camera. */
function Plate({ text, at }: { text: string; at: V3 }) {
  const map = canvasTexture(`plate-${text}`, 384, 88, (c, W, H) => { c.fillStyle = 'rgba(14,20,30,0.88)'; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 16); c.fill(); c.fillStyle = '#f8fafc'; c.font = '600 48px "Manrope Variable", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 3, W - 24); });
  return <sprite position={at} scale={[1.05, 0.24, 1]} raycast={() => null}><spriteMaterial map={map} transparent depthTest={false} toneMapped={false} /></sprite>;
}

/** Moving dots along the paths the simulated air takes, with an arrow and a word at each fan. An illustration, not fluid dynamics. */
function Airflow({ b }: { b: BuildConfiguration }) {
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

function Heat({ b, cpu, gpu }: { b: BuildConfiguration; cpu: number; gpu: number }) {
  const colour = (t: number) => new THREE.Color().setHSL(THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(t, 28, 98), 28, 98, 0.58, 0), 0.9, 0.52);
  const spot = (slot: SlotId, t: number, r: number, dx = 0) => {
    if (!b.slots[slot]) return null; const p = posOf(slotPose(b, slot).matrix);
    return <mesh key={slot} position={[p.x + dx, p.y - (dx ? 0.15 : 0), p.z + 0.6]} raycast={() => null}><sphereGeometry args={[r * (0.75 + t / 180), 28, 20]} /><meshBasicMaterial color={colour(t)} transparent opacity={0.16 + Math.max(0, t - 30) / 320} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>;
  };
  return <>{spot('cpu', cpu, 0.75)}{spot('pcie1', gpu, 0.8, 1.2)}</>;
}

/** What the simulated monitor shows right now. */
export function screenOf(s: ReturnType<typeof useWorkshop.getState>, l: (v: { en: string; ms: string }) => string, x: (en: string, ms: string) => string): { screen: ScreenKind; lines: string[] } {
  const { build: b, report: r, step, running } = s;
  if (!b.slots.monitor || !isOn(b, 'monitorPower') || !running || !r || step < 0) return { screen: 'off', lines: [] };
  if (!r.picture) return { screen: 'nosignal', lines: [] };
  const state = r.events[step].state;
  const mb = part(b, 'motherboard', 'motherboard');
  if (s.biosOpen) return { screen: 'bios', lines: [mb!.profile.biosName, '', x('Firmware setup is open.', 'Tetapan perisian tegar dibuka.'), x('Use the monitor panel to change settings.', 'Gunakan panel monitor untuk mengubah tetapan.')] };
  if (['STANDBY', 'POWER_BUTTON', 'POWER_VALIDATION', 'CPU_INIT', 'MEMORY_INIT'].includes(state)) return { screen: 'off', lines: [] };
  if (s.osOpen) return { screen: 'bios', lines: [x('System setup', 'Persediaan sistem'), '', x('The setup program is open.', 'Program persediaan dibuka.'), x('Use the monitor panel to continue.', 'Gunakan panel monitor untuk meneruskan.')] };
  if (state === 'OS_LOADING') return r.outcome === 'installer' ? { screen: 'bios', lines: [x('System setup', 'Persediaan sistem'), '', x('Started from the USB stick.', 'Bermula dari pemacu USB.')] } : { screen: 'loading', lines: [] };
  if (state === 'OPERATIONAL') return { screen: 'desktop', lines: [] };
  const cpu = findPart(r.detected.cpu ?? undefined, 'cpu');
  const lines = [mb!.profile.biosName, `CPU      ${cpu?.name ?? ''}`, `${x('Memory', 'Memori').padEnd(8)} ${r.detected.ramGb} GB ${mb!.memory}-${r.detected.ramMts}`, `${x('Graphics', 'Grafik').padEnd(8)} ${r.detected.gpu === 'igpu' ? x('Integrated', 'Bersepadu') : r.detected.gpu ? getPart(r.detected.gpu).name : ''}`];
  if (state !== 'GRAPHICS_INIT') { lines.push(''); r.detected.storage.forEach((d) => lines.push(`${x('Drive', 'Pemacu').padEnd(8)} ${getPart(d.id).name}`)); if (!r.detected.storage.length) lines.push(x('No drives detected', 'Tiada pemacu dikesan')); }
  if (['POST_COMPLETE', 'BIOS_AVAILABLE'].includes(state)) lines.push('', r.faults.some((f) => f.id === 'cpu-fan' || f.id === 'pump') ? x('CPU cooling error. Check the CPU fan and pump.', 'Ralat penyejukan CPU. Semak kipas CPU dan pam.') : l(r.events[step].note), x('Press Del to enter setup', 'Tekan Del untuk masuk ke tetapan'));
  if (state === 'BOOT_SEARCH') return { screen: 'noboot', lines: [...lines, '', x('No bootable device.', 'Tiada peranti boleh but.'), x('Insert a boot disk or check your drives.', 'Masukkan cakera but atau semak pemacu anda.')] };
  return { screen: 'post', lines };
}

const EXPLODE: Partial<Record<SlotId, number>> = { cooler: 2, cpu: 0.7, dimm1: 1, dimm2: 1, dimm3: 1, dimm4: 1, pcie1: 2.3, m2_1: 0.6, m2_2: 0.6, psu: 2.2, bay1: 1.3, bay2: 1.7, fanFront1: 0, fanFront2: 0 };

export function WorkshopScene({ hint, heat, hideDesk, tray }: { hint?: Selection | null; heat?: { cpu: number; gpu: number }; hideDesk?: boolean; tray?: string[] }) {
  const s = useWorkshop(); const { build: b, held, selected, xray, exploded, isolate } = s;
  const { l, x, lang } = useLang(); const gl = useThree((t) => t.gl);
  const event = currentEvent(s); const fans = s.running ? event?.fans ?? 'off' : 'off';
  const [twitch, setTwitch] = useState(false); const [hover, setHover] = useState<SlotId | null>(null);
  const over = (slot: SlotId | null) => { setHover(slot); gl.domElement.style.cursor = slot && !held ? 'pointer' : ''; };
  useEffect(() => { if (fans !== 'twitch') { setTwitch(false); return; } setTwitch(true); const t = setTimeout(() => setTwitch(false), 450); return () => clearTimeout(t); }, [fans, s.attempt]);
  const spinBase = fans === 'spin' ? 20 : twitch ? 9 : 0;
  const reduce = prefersReducedMotion() ? 0.12 : 1;
  const spin = (on: boolean) => (on ? spinBase * reduce : 0);
  const mb = part(b, 'motherboard', 'motherboard'); const box = part(b, 'case', 'case'); const cooler = part(b, 'cooler', 'cooler');

  useEffect(() => {
    const list = [...shellMaterials(b.slots.case?.id), M.plastic, M.plasticSoft];
    list.forEach((m) => { m.transparent = xray; m.opacity = xray ? 0.16 : 1; m.depthWrite = !xray; m.needsUpdate = true; });
    return () => list.forEach((m) => { m.transparent = false; m.opacity = 1; m.depthWrite = true; m.needsUpdate = true; });
  }, [xray, b.slots.case?.id]);
  useEffect(() => { wake(2200); });

  const pick = (sel: Selection) => { if (!held) s.select(sel, false); };
  const show = (slot: SlotId) => !(isolate && selected?.slot) || selected.slot === slot;
  const bm = useMemo(() => boardMatrix(b), [b]);
  const inv = useMemo(() => bm.clone().invert(), [bm]);
  const { screen, lines } = screenOf(s, l, x);
  const led = event?.led && b.slots.motherboard ? event.led : null;
  const filled = Object.keys(b.slots).filter((k) => k.startsWith('dimm'));

  const wrap = (slot: SlotId, model: ReactNode, local?: boolean) => {
    const it = b.slots[slot]!; if (!show(slot)) return null;
    const pose = slotPose(b, slot); const m = local ? inv.clone().multiply(pose.matrix) : pose.matrix;
    const flip = slot === 'psu' && b.psuFanBlocked; const isFan = slot.startsWith('fan');
    const outward = isFan ? (b.fanDirection[slot as FanSlot] === 'intake' ? 0 : Math.PI) : 0;
    const axis: V3 = slot === 'psu' || slot === 'bay2' ? [0, 0, 1] : slot === 'monitor' || slot === 'keyboard' || slot === 'mouse' ? [0, 1, 0] : [0, 0, 1];
    return (
      <group key={slot} matrixAutoUpdate={false} matrix={m} onClick={(e) => { if (e.delta > 5 || held) return; e.stopPropagation(); pick({ slot }); }} onPointerOver={(e) => { e.stopPropagation(); over(slot); }} onPointerOut={() => over(null)}>
        <Insert seated={it.seated && (slot.startsWith('m2') ? it.secured : true)} away={exploded ? EXPLODE[slot] ?? 0 : 0} axis={axis}>
          <group rotation={[flip ? Math.PI : 0, outward, 0]}>
            {slot.startsWith('m2') && !it.secured ? <group rotation={[0, -0.16, 0]}>{model}</group> : model}
          </group>
        </Insert>
      </group>
    );
  };
  const m = (slot: SlotId, extra: Partial<Parameters<typeof PartModel>[0]> = {}) => <PartModel id={b.slots[slot]!.id} {...extra} />;
  const has = (slot: SlotId) => !!b.slots[slot];
  const boardSlots = (['cpu', 'cooler', 'dimm1', 'dimm2', 'dimm3', 'dimm4', 'm2_1', 'm2_2', 'pcie1'] as SlotId[]).filter(has);
  const selState = selected?.slot && b.slots[selected.slot];
  const radiator = cooler?.type === 'aio' && has('cooler') && box && b.boardInCase;

  return (
    <>
      {!hideDesk && !has('case') && <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[5, 2.7]} /><meshBasicMaterial color="#2997ff" transparent opacity={0.06} /></mesh>}
      {has('case') && box && show('case') && (
        <group onClick={(e) => { if (e.delta > 5 || held) return; e.stopPropagation(); pick({ slot: 'case' }); }}>
          <CaseModel part={box} explode={exploded ? 0.6 : 0} state={{ covers: b.slotCoversOpen, standoffs: b.standoffs, ioShield: b.ioShield, panel: b.sidePanel, on: s.running, ledOk: isOn(b, 'fpPowerLed'), board: mb, backOff: s.focus.view === 'right' }} onPower={s.mode === 'demo' || s.mode === 'free' || s.mode === 'mission' || s.mode === 'challenge' ? () => (s.running ? s.shutDown() : s.power()) : undefined} />
        </group>
      )}
      {mb && (
        <Follow to={bm}>
          {show('motherboard') && (
            <group onClick={(e) => { if (e.delta > 5 || held) return; e.stopPropagation(); pick({ slot: 'motherboard' }); }} onPointerOver={(e) => { e.stopPropagation(); over('motherboard'); }} onPointerOut={() => over(null)}>
              <BoardModel part={mb} state={{ socketOpen: b.socketOpen, hasCpu: has('cpu'), dimmFilled: filled, dimmLoose: filled.filter((k) => !b.slots[k as SlotId]!.seated), m2Heatsink: b.m2Heatsink && !exploded, battery: b.cmosBattery, standby: !!b.slots.psu && isOn(b, 'ac') && b.psuSwitch && isOn(b, 'atx24') && !b.hidden.includes('psu-dead'), led, code: event?.code, screws: !b.boardInCase ? false : b.slots.motherboard?.secured ? true : b.turns.motherboard ?? false }} />
            </group>
          )}
          {boardSlots.map((slot) => wrap(slot, slot === 'cooler' ? m(slot, { spin: spin(isOn(b, 'cpuFan')), film: b.coolerFilm, tight: b.slots.cooler!.secured ? undefined : coolerTight(b) }) : slot === 'pcie1' ? m(slot, { spin: spin(!s.report || s.report.detected.gpu === b.slots.pcie1!.id) * 0.7 }) : m(slot), true))}
          {has('cpu') && !has('cooler') && b.paste !== 'none' && show('cpu') && <Paste b={b} at={boardLayout(mb).socket} />}
          {b.usb !== 'none' && b.boardInCase && !exploded && <mesh geometry={boxGeo(0.36, 0.12, 0.06, 0.012)} material={b.usb === 'installer' ? M.usb : M.plasticSoft} position={[-boardLayout(mb).w / 2 - 0.24, boardLayout(mb).h / 2 - 1.12, 0.2]} castShadow />}
        </Follow>
      )}
      {radiator && show('cooler') && <Aio b={b} spin={spin(isOn(b, 'cpuFan'))} lift={exploded ? 1.6 : 0} />}
      {has('psu') && wrap('psu', m('psu', { spin: fans === 'spin' ? 9 * reduce : 0, on: b.psuSwitch }))}
      {(['bay1', 'bay2'] as SlotId[]).filter(has).map((q) => wrap(q, m(q)))}
      {FAN_SLOTS.filter(has).map((q) => wrap(q, m(q, { spin: spin(fanRuns(b, q)) * 0.8 * b.fanSpeed[q], on: fans === 'spin' && fanRuns(b, q) })))}
      {b.fanHub && !exploded && !(isolate && selected?.slot) && <FanHub b={b} />}
      {has('monitor') && wrap('monitor', m('monitor', { screen, lines, lang }))}
      {has('keyboard') && wrap('keyboard', m('keyboard'))}
      {has('mouse') && wrap('mouse', m('mouse'))}
      {!exploded && !(isolate && selected?.slot) && <Cables build={b} onPick={(cable) => pick({ cable })} />}
      {!held && !exploded && !(isolate && selected?.slot) && <ConnectorTargets build={b} onPick={(cable) => pick({ cable })} onHover={(id) => { gl.domElement.title = id ? l(getConnector(id).name) : ''; }} />}
      {held && <HeldPart key={held.id} />}
      {!held && selected?.slot && selected.slot !== 'case' && !isolate && !exploded && selState && <Ghost pose={slotPose(b, selected.slot)} slot={selected.slot} tone={s.mode !== 'mission' && !selState.secured ? 'partial' : 'selected'} fill={false} />}
      {!held && selected?.slot && !selState && !physicalFitBlocked(b, selected.slot) && <Ghost pose={slotPose(b, selected.slot)} slot={selected.slot} tone="selected" />}
      {hover && !held && b.slots[hover] && hover !== selected?.slot && !exploded && <Ghost pose={slotPose(b, hover)} slot={hover} tone="hover" fill={false} label={getPart(b.slots[hover]!.id).name} />}
      {exploded && Object.entries(b.slots).filter(([slot], _, all) => EXPLODE[slot as SlotId] && (!slot.startsWith('dimm') || slot === all.findLast(([q]) => q.startsWith('dimm'))![0])).map(([slot, it]) => { const p = slotPose(b, slot as SlotId); const at = posOf(p.matrix).addScaledVector(new THREE.Vector3(0, 0, 1).transformDirection(p.matrix), EXPLODE[slot as SlotId]!); return <Tag key={slot} at={[at.x, at.y + (slot.startsWith('dimm') ? 0.8 : 0.2), at.z + 0.3]}>{getPart(it!.id).name}</Tag>; })}
      {selected?.cable && !exploded && <CableMarker build={b} sel={selected} color={COLOR.selected} />}
      {!held && hint?.cable && hint.cable !== selected?.cable && <CableMarker build={b} sel={hint} color={COLOR.partial} />}
      {!held && hint?.slot && hint.slot !== selected?.slot && hint.slot !== 'case' && <Ghost pose={slotPose(b, hint.slot)} slot={hint.slot} tone="partial" fill={false} />}
      {tray && !s.exploded && <Tray ids={tray} />}
      {s.airflow && <Airflow b={b} />}
      {heat && <Heat b={b} cpu={heat.cpu} gpu={heat.gpu} />}
    </>
  );
}

/** Where each kind of part rests on the desk before it is picked up. */
const REST: Partial<Record<Category, { p: V3; r: V3 }[]>> = {
  motherboard: [{ p: [-4.55, 0.1, 0.9], r: [-Math.PI / 2, 0, 0] }], cpu: [{ p: [-2.7, 0.03, 3.1], r: [-Math.PI / 2, 0, 0] }], cooler: [{ p: [-1.5, 0.03, 3], r: [-Math.PI / 2, 0, 0] }],
  ram: [{ p: [0.1, 0.05, 2.9], r: [0, -Math.PI / 2, Math.PI / 2] }, { p: [0.1, 0.05, 3.4], r: [0, -Math.PI / 2, Math.PI / 2] }], storage: [{ p: [-2.7, 0.03, 3.7], r: [-Math.PI / 2, 0, 0] }, { p: [2.9, 0.05, 2.7], r: [-Math.PI / 2, 0, 0] }],
  gpu: [{ p: [1, 0.44, 3.4], r: [0, 0, 0] }], psu: [{ p: [-4.6, 0.46, 3.9], r: [0, 0.3, 0] }], case: [{ p: [0, 0, 0], r: [0, 0, 0] }],
};
function Tray({ ids }: { ids: string[] }) {
  const s = useWorkshop(); const gl = useThree((t) => t.gl); const seen: Partial<Record<string, number>> = {};
  const inBuild = Object.values(s.build.slots).map((i) => i.id); if (s.held) inBuild.push(s.held.id);
  return (
    <>{ids.map((id, i) => {
      const p = getPart(id); const n = seen[id] ?? 0; seen[id] = n + 1; const k = seen[p.category] ?? 0; seen[p.category] = k + 1; const at = REST[p.category]?.[k];
      if (!at || inBuild.filter((x) => x === id).length > n) return null;
      return <group key={i} position={at.p} rotation={at.r} onClick={(e) => { if (e.delta > 5 || s.held || s.running) return; e.stopPropagation(); s.pickUp(id); }} onPointerOver={(e) => { e.stopPropagation(); gl.domElement.title = p.name; }} onPointerOut={() => { gl.domElement.title = ''; }}><PartModel id={id} film={p.category === 'cooler'} /></group>;
    })}</>
  );
}

const physicalFitBlocked = (b: BuildConfiguration, slot: SlotId) => getAttachment(slot).requires.some((r) => !b.slots[r]);

/** Turns of each cooler screw as a share of tight. */
function coolerTight(b: BuildConfiguration) { const p = screwPlan(b, 'cooler'); const t = b.turns.cooler ?? []; return p?.at.map((_, i) => t.filter((n) => n === i).length / p.passes); }

function Paste({ b, at }: { b: BuildConfiguration; at: [number, number] }) {
  const d = b.pasteDab ?? DAB[b.paste as 'good'] ?? DAB.good; const r = 0.012 + Math.sqrt(d.amount) * 0.075;
  return <mesh geometry={geo('paste', () => new THREE.SphereGeometry(1, 24, 12))} material={M.paste} position={[at[0] + d.x * 0.14, at[1] - d.y * 0.14, 0.112]} scale={[r, r, r * 0.32]} />;
}

function FanHub({ b }: { b: BuildConfiguration }) {
  const p = hubPose(b); if (!p) return null;
  return <group position={p}><mesh geometry={boxGeo(0.76, 0.24, 0.08, 0.015)} material={M.gunmetal} castShadow />{[0.24, 0.12, 0, -0.12].map((x) => <mesh key={x} geometry={boxGeo(0.08, 0.05, 0.03, 0.004)} material={M.plastic} position={[x, -0.1, -0.05]} />)}<mesh geometry={boxGeo(0.16, 0.04, 0.04, 0.004)} material={M.plastic} position={[-0.28, -0.1, -0.05]} /></group>;
}

function Aio({ b, spin, lift }: { b: BuildConfiguration; spin: number; lift: number }) {
  const cooler = part(b, 'cooler', 'cooler')!; const c = caseLayout(part(b, 'case', 'case')!);
  const y = c.h - 0.17 + lift; const L = mm(cooler.radiatorMm!);
  const cx = Math.min(-c.l / 2 + 0.24 + L / 2 + 0.2, c.l / 2 - 0.3 - L / 2);
  const tubes = useMemo(() => {
    const p = posOf(slotPose(b, 'cooler').matrix);
    return [0.09, -0.09].map((o) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(p.x + 0.3, p.y + o, p.z + 0.26), new THREE.Vector3(p.x + 0.75, p.y + o + 0.1, p.z + 0.6), new THREE.Vector3(cx + L / 2 + 0.02, y - 0.9, 0.5 + o), new THREE.Vector3(cx + L / 2 + 0.16, y - 0.35, 0.3 + o * 2), new THREE.Vector3(cx + L / 2 + 0.11, y - 0.1, 0.22 + o * 2),
    ]), 40, 0.06, 10));
  }, [b, cx, L, y]);
  useEffect(() => () => tubes.forEach((t) => t.dispose()), [tubes]);
  return <group>{tubes.map((t, i) => <mesh key={i} geometry={t} material={M.rubber} castShadow />)}<group position={[cx, y, 0.14]}><Radiator part={cooler} spin={spin} /></group></group>;
}
