'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import * as THREE from 'three';
import { getPart } from '@/data/hardware';
import { hotspots, type Hotspot } from '@/data/explorer';
import { labDefault, normalise, labBuild } from '@/sim/lab';
import type { BuildConfiguration, Category, SlotId } from '@/sim/types';
import { prefersReducedMotion, useLang, useSettings } from '@/store/settings';
import { boardLayout, boardMatrix, focusView, slotPose, type V3, type View } from './layout';
import { BoardModel, CaseModel, Fan, PartModel } from './models';
import { wake } from './pulse';
import { Stage } from './Stage';

/** Turns each model from its mounting pose to a pose that shows its best side. */
const POSE: Record<string, V3> = {
  cpu: [-0.35, 0.5, 0], motherboard: [-0.12, 0.35, 0], gpu: [-Math.PI / 2 + 0.05, 0.25, 0], m2: [-0.35, 0.35, 0], ssd: [-0.2, 0.45, 0], hdd: [0.65, -0.55, 0],
  psu: [0.12, 0.75, 0], cooler: [-Math.PI / 2 + 0.2, 0, 0.7], aio: [-0.1, 0.5, 0], case: [0.05, -0.5, 0], fan: [-0.1, 0.55, 0], peripheral: [0.1, -0.35, 0],
};
const poseOf = (id: string): THREE.Quaternion => {
  const p = getPart(id); const q = new THREE.Quaternion();
  if (p.category === 'ram') {
    // Length runs along the slot and the contact edge points down.
    q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
    return new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0.35, 0)).multiply(q);
  }
  const k = p.category === 'storage' ? (p.form === 'M.2' ? 'm2' : p.form === '2.5' ? 'ssd' : 'hdd') : p.category === 'cooler' && p.type === 'aio' ? 'aio' : p.id === 'keyboard-tkl' || p.id === 'mouse-wired' ? 'input' : p.category;
  if (k === 'input') return q.setFromEuler(new THREE.Euler(0.75, -0.3, 0));
  // The first rotation brings the model upright, the second turns it toward the viewer.
  const e = POSE[k] ?? [0, 0, 0];
  return k === 'gpu' || k === 'cooler' ? new THREE.Quaternion().setFromEuler(new THREE.Euler(k === 'gpu' ? 0.12 : 0.2, k === 'gpu' ? 0.3 : -0.75, 0)).multiply(q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))) : q.setFromEuler(new THREE.Euler(...e));
};

/** Names of the materials that form the outer layers of each kind of part. These turn transparent, so that the parts below them show. */
const SHELL: Partial<Record<Category, RegExp>> = {
  cpu: /^nickel$|^lm/, ram: /^(ramc|ramacc|lmram)/, gpu: /^(gsh|gtr|gbk|blade|plastic$|lm(?!pin|cont))/, storage: /^(aluD|alu$|lm(?!pin|cont))/, psu: /^(paintsteel|gun|honey|blade|lm(?!pin))/,
  cooler: /^(plastic|blade|fin$|lm)/, case: /^(?!rubber|brass|nickel|blue|glass)/, motherboard: /^$/,
};

/** Dark pieces inside a part. They get a lighter colour while the layer above them is clear, or they would sink into the background. */
const INNER: Partial<Record<Category, Record<string, string>>> = {
  ram: { rampcb: '#1f7355', chip: '#0d0f13' }, cooler: { finD: '#98a2af', gun: '#aab2bd', sleevehose: '#6b7684' },
};

function SeeThrough({ id, on, root }: { id: string; on: boolean; root: RefObject<THREE.Group | null> }) {
  const { invalidate } = useThree(); const dark = useSettings((s) => s.theme) === 'dark';
  useEffect(() => {
    const { category } = getPart(id); const outer = SHELL[category] ?? /^plastic/; if (!on || !root.current) return;
    const found = new Map<THREE.Material, [boolean, number, boolean, THREE.Color | undefined]>(); let raf = 0;
    // Models join their pieces after the first frame, so look again for a moment.
    let left = 20;
    const look = () => {
      root.current?.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!m || Array.isArray(m) || found.has(m)) return;
        const inner = INNER[category]?.[m.name]; if (!inner && !outer.test(m.name)) return;
        found.set(m, [m.transparent, m.opacity, m.depthWrite, m.color?.clone()]);
        if (inner) { m.color.set(inner); return; }
        // A clear layer keeps its shape only when it is lighter than a dark background, or darker than a light one.
        if (dark && m.color && !m.map) m.color.lerp(PALE, 0.7);
        m.transparent = true; m.opacity = 0.14; m.depthWrite = false; m.needsUpdate = true;
      });
      invalidate(); if (left-- > 0) raf = requestAnimationFrame(look);
    };
    look();
    return () => { cancelAnimationFrame(raf); found.forEach(([t, o, d, c], m) => { m.transparent = t; m.opacity = o; m.depthWrite = d; if (c) (m as THREE.MeshStandardMaterial).color.copy(c); m.needsUpdate = true; }); invalidate(); };
  }, [id, on, root, dark, invalidate]);
  return null;
}

const PALE = new THREE.Color('#dce5f0');

type Tags = RefObject<Map<string, HTMLElement>>;
function Pin({ spot, explode, tags }: { spot: Hotspot; explode: number; tags: Tags }) {
  const ref = useRef<THREE.Group>(null); const v = useMemo(() => new THREE.Vector3(), []); const { camera, size } = useThree();
  const a = spot.away ?? [0, 0, 0];
  useFrame(() => {
    const el = tags.current?.get(spot.id); if (!el || !ref.current) return;
    ref.current.getWorldPosition(v).project(camera);
    el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`;
    el.style.visibility = 'visible';
  });
  return <group ref={ref} name={`spot-${spot.id}`} position={[spot.at[0] + a[0] * explode, spot.at[1] + a[1] * explode, spot.at[2] + a[2] * explode]} />;
}

const SIDE = ['cpu', 'motherboard', 'ram', 'gpu'];
/** Brings any model to the same size on screen and centres it. */
function Fit({ id, explode, radius, x = 0, scale, onSize, children }: { id: string; explode: number; radius: number; x?: number; scale?: number; onSize?: (r: number) => void; children: ReactNode }) {
  const inner = useRef<THREE.Group>(null); const outer = useRef<THREE.Group>(null);
  const [fit, setFit] = useState<{ c: THREE.Vector3; r: number } | null>(null);
  const q = useMemo(() => poseOf(id), [id]);
  useLayoutEffect(() => {
    const box = new THREE.Box3().setFromObject(inner.current!, true); const s = box.getBoundingSphere(new THREE.Sphere());
    const local = inner.current!.worldToLocal(s.center.clone()); const world = inner.current!.getWorldScale(new THREE.Vector3()).x;
    setFit({ c: local, r: s.radius / world }); onSize?.(s.radius / world);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const goal = (scale ?? (fit ? radius / fit.r : 1)) / (1 + explode * 0.38);
  useFrame((_, dt) => { const g = outer.current!; const k = prefersReducedMotion() ? goal : THREE.MathUtils.damp(g.scale.x, goal, 8, Math.min(dt, 0.05)); g.scale.setScalar(k); });
  // Layers that separate toward the viewer are easier to read from the side.
  const turn = useRef<THREE.Group>(null); const yaw = SIDE.includes(getPart(id).category) || getPart(id).size.h < 12 ? explode * 0.75 : 0;
  useFrame((_, dt) => { const g = turn.current!; g.rotation.y = prefersReducedMotion() ? yaw : THREE.MathUtils.damp(g.rotation.y, yaw, 7, Math.min(dt, 0.05)); });
  return <group ref={turn} position={[x, 0, 0]}><group ref={outer} quaternion={q} scale={goal}><group position={fit ? [-fit.c.x, -fit.c.y, -fit.c.z] : [0, 0, 0]}><group ref={inner}>{children}</group></group></group></group>;
}

/** Moves the camera close to the chosen point. */
function Aim({ active, near, onView }: { active: string | null; /** Distance to the point. Large parts with many small details need a closer look. */ near: number; onView: (v: View) => void }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => {
      const o = scene.getObjectByName(`spot-${active}`); if (!o) return;
      const p = o.getWorldPosition(new THREE.Vector3()); const d = new THREE.Vector3(p.x * 0.6, p.y * 0.6 + 0.4, 0).add(new THREE.Vector3(0, 0, 1.4)).normalize().multiplyScalar(near);
      const to = p.clone().multiplyScalar(near < 4 ? 0.95 : 0.7); onView({ pos: to.clone().add(d).toArray() as V3, target: to.toArray() as V3 });
    }, 320);
    return () => clearTimeout(t);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

const FRONT: View = { pos: [0, 0.35, 6.4], target: [0, 0, 0] };
const model = (id: string, spin: number, explode: number) => <PartModel id={id} spin={spin} explode={explode} block={getPart(id).category === 'cooler' || getPart(id).category === 'motherboard'} screen="desktop" />;

export interface PartStageProps {
  id: string;
  other?: string | null;
  explode?: number;
  see?: boolean;
  spin?: boolean;
  spots?: boolean;
  active?: string | null;
  onPick?: (id: string | null) => void;
  /** Change this number to put the camera back. */
  reset?: number;
  label: string;
  fallback: ReactNode;
  className?: string;
}

/** One part, or two parts side by side at the same scale. */
export default function PartStage({ id, other, explode = 0, see = false, spin = false, spots = false, active = null, onPick, reset = 0, label, fallback, className }: PartStageProps) {
  const { l } = useLang(); const root = useRef<THREE.Group>(null); const tags = useRef(new Map<string, HTMLElement>());
  const [view, setView] = useState<View>(FRONT); const [n, setN] = useState(0); const [sizes, setSizes] = useState<Record<string, number>>({});
  const go = (v: View) => { setView(v); setN((k) => k + 1); };
  const list = useMemo(() => (spots && !other ? hotspots(getPart(id), (b) => { const m = getPart(b); return boardLayout(m as Parameters<typeof boardLayout>[0]) as never; }) : []), [id, other, spots]);
  useEffect(() => { go(FRONT); }, [id, other, reset]);
  useEffect(() => { wake(1200); });
  const speed = spin ? 9 * (prefersReducedMotion() ? 0.12 : 1) : 0;
  const shared = other && sizes[id] && sizes[other] ? 1.5 / Math.max(sizes[id], sizes[other]) : undefined;
  const size = (k: string) => (r: number) => setSizes((s) => (s[k] === r ? s : { ...s, [k]: r }));
  const shown = list.filter((h) => !h.inside || see || explode > 0.25 || h.id === active);
  return (
    <div className={className}>
      <Stage className="absolute inset-0" view={view} viewKey={n} minDistance={1.6} maxDistance={12} floor={false} label={label} fallback={fallback} fov={36} onMissed={() => onPick?.(null)}>
        <group ref={root}>
          <Fit key={id} id={id} explode={explode} radius={1.95} x={other ? -1.55 : 0} scale={shared} onSize={size(id)}>
            {model(id, speed, see && explode === 0 && getPart(id).category === 'psu' ? 0.001 : explode)}
            {shown.map((h) => <Pin key={h.id} spot={h} explode={explode} tags={tags} />)}
          </Fit>
          {other && <Fit key={`b${other}`} id={other} explode={explode} radius={1.5} x={1.55} scale={shared} onSize={size(other)}>{model(other, speed, explode)}</Fit>}
        </group>
        <SeeThrough id={id} on={see} root={root} />
        <Aim active={active} near={getPart(id).category === 'motherboard' ? 2.3 : 4.2} onView={go} />
      </Stage>
      {shown.length > 0 && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {shown.map((h) => (
            <button key={h.id} type="button" ref={(el) => { if (el) tags.current.set(h.id, el); else tags.current.delete(h.id); }} data-spot={h.id} aria-pressed={active === h.id} onClick={() => onPick?.(active === h.id ? null : h.id)}
              className={`group pointer-events-auto invisible absolute left-0 top-0 -ml-3.5 -mt-3.5 grid size-7 place-items-center ${active === h.id ? 'z-20' : 'z-10 hover:z-20'}`}>
              <span aria-hidden="true" className={`size-3 rounded-full border-2 transition-transform ${active === h.id ? 'scale-125 border-accent bg-text' : 'border-bg bg-text group-hover:scale-125'}`} />
              <span className={`absolute left-7 whitespace-nowrap rounded-sm bg-panel px-1.5 py-0.5 text-xs font-semibold text-text ${active === h.id ? '' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`}>{l(h.name)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Installation preview ----------

const SLOT: Record<string, SlotId> = { cpu: 'cpu', motherboard: 'motherboard', ram: 'dimm4', gpu: 'pcie1', psu: 'psu', cooler: 'cooler', fan: 'fanRear', case: 'motherboard' };
export function installSlot(id: string): SlotId {
  const p = getPart(id);
  if (p.category === 'storage') return p.form === 'M.2' ? 'm2_1' : p.form === '2.5' ? 'bay1' : 'bay2';
  if (p.category === 'peripheral') return p.kind;
  return SLOT[p.category];
}

/** A matching computer around the part, so that the preview never shows an impossible pairing. */
function previewBuild(id: string): BuildConfiguration {
  const p = getPart(id); const c = { ...labDefault };
  if (p.category === 'cpu') c.cpu = id;
  if (p.category === 'ram') { c.ram = id; if (p.gen === 'DDR4') c.cpu = 'kestrel-5-560g'; }
  if (p.category === 'gpu') { c.gpu = id; c.psu = 'volt-850'; }
  if (p.category === 'cooler') { c.cooler = id; c.cpu = p.sockets.includes('AM5') ? c.cpu : 'meridian-i5-136k'; if (id === 'breeze-stock-am') c.cpu = 'kestrel-5-560g'; }
  if (p.category === 'psu' && p.form === 'ATX') c.psu = id;
  const b = labBuild(id === 'ddr5-16-7600' || id === 'breeze-legacy' ? { ...c } : normalise(c));
  if (p.category === 'motherboard') { b.slots.motherboard = { id, seated: true, secured: true }; if (p.form === 'ITX') b.slots.case = { id: 'frame-mini', seated: true, secured: true }; }
  if (p.category === 'case') { b.slots.case = { id, seated: true, secured: true }; b.slots.motherboard = { id: id === 'frame-mini' ? 'aurora-b650i' : id === 'frame-micro' ? 'aurora-b450m' : 'aurora-b650', seated: true, secured: true }; }
  if (p.category === 'psu' && p.form === 'SFX') b.slots.case = { id: 'frame-mini', seated: true, secured: true };
  const slot = installSlot(id); if (p.category !== 'case') b.slots[slot] = { id, seated: true, secured: true };
  return b;
}

const TRAVEL: Partial<Record<SlotId, number>> = { cpu: 0.8, dimm4: 0.8, m2_1: 0.7, cooler: 1.5, pcie1: 1.6, motherboard: 2.2, psu: 1.9, fanRear: 1.5, bay1: 1.4, bay2: 1.6, monitor: 1.2, keyboard: 0.8, mouse: 0.8 };
const BOARD_PARTS: SlotId[] = ['cpu', 'dimm4', 'm2_1', 'cooler', 'pcie1'];

/** Shows how a part travels into its mounting point. `at` runs from 0, in hand, to 1, seated. */
export function InstallStage({ id, at, label, fallback, className }: { id: string; at: number; label: string; fallback: ReactNode; className?: string }) {
  const slot = installSlot(id); const b = useMemo(() => previewBuild(id), [id]);
  const pose = useMemo(() => slotPose(b, slot), [b, slot]); const view = useMemo(() => { const v = focusView(b, { slot }); const t = new THREE.Vector3(...v.target); const p = new THREE.Vector3(...v.pos).sub(t).multiplyScalar(slot === 'psu' || slot === 'bay2' ? 1.5 : 1.25).add(t); return { pos: p.toArray() as V3, target: v.target }; }, [b, slot]);
  const mover = useRef<THREE.Group>(null); const away = (TRAVEL[slot] ?? 1.2);
  const bm = useMemo(() => boardMatrix(b), [b]); const mb = getPart(b.slots.motherboard!.id); const box = getPart(b.slots.case!.id);
  useFrameless(mover, pose.normal, away * (1 - at));
  if (mb.category !== 'motherboard' || box.category !== 'case') return null;
  const partId = getPart(id).category === 'case' ? mb.id : id; const isPeripheral = getPart(id).category === 'peripheral';
  return (
    <Stage className={className} view={view} label={label} fallback={fallback} minDistance={1.2} maxDistance={16} floor={isPeripheral || slot === 'psu' || slot === 'bay2'}>
      <CaseModel part={box} state={{ panel: isPeripheral, standoffs: 'correct', ioShield: true, covers: true, board: mb }} />
      {slot !== 'motherboard' && <group matrixAutoUpdate={false} matrix={bm}><BoardModel part={mb} state={{ hasCpu: slot === 'cooler', socketOpen: slot === 'cpu' && at < 0.98, battery: true, screws: true }} /></group>}
      {slot === 'cooler' && <group matrixAutoUpdate={false} matrix={slotPose(b, 'cpu').matrix}><PartModel id={b.slots.cpu!.id} /></group>}
      {!BOARD_PARTS.includes(slot) && slot !== 'motherboard' && (['cpu', 'cooler'] as SlotId[]).map((s) => <group key={s} matrixAutoUpdate={false} matrix={slotPose(b, s).matrix}><PartModel id={b.slots[s]!.id} /></group>)}
      <group ref={mover}><group matrixAutoUpdate={false} matrix={pose.matrix}>{slot === 'motherboard' ? <BoardModel part={mb} state={{ battery: true }} /> : slot === 'fanRear' ? <Fan /> : <PartModel id={partId} screen="desktop" />}</group></group>
    </Stage>
  );
}

/** Applies an offset outside the render loop, because this component sits above the canvas. */
function useFrameless(ref: RefObject<THREE.Group | null>, normal: THREE.Vector3, distance: number) {
  useEffect(() => {
    let raf = 0; let tries = 0;
    const apply = () => { if (ref.current) { ref.current.position.copy(normal).multiplyScalar(distance); wake(300); } else if (tries++ < 240) raf = requestAnimationFrame(apply); };
    apply(); return () => cancelAnimationFrame(raf);
  }, [ref, normal, distance]);
}
