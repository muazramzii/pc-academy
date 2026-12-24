'use client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import { Component, memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { create } from 'zustand';
import { prefersReducedMotion, useLang, useSettings, type Quality } from '@/store/settings';
import { canvasTexture } from './gfx';
import type { View } from './layout';
import { Room } from './places';
import { PLACES } from './views';
import { awake, onWake, wake } from './pulse';

interface Preset { dpr: number; shadow: number; env: number; aa: boolean; contact: boolean; bloom: boolean }
export const PRESETS: Record<Quality, Preset> = {
  low: { dpr: 1, shadow: 0, env: 64, aa: false, contact: false, bloom: false },
  medium: { dpr: 1.25, shadow: 1024, env: 128, aa: true, contact: false, bloom: false },
  high: { dpr: 1.75, shadow: 2048, env: 256, aa: true, contact: true, bloom: false },
  ultra: { dpr: 2, shadow: 4096, env: 512, aa: true, contact: true, bloom: true },
};
const LEVELS: Quality[] = ['low', 'medium', 'high', 'ultra'];

/**
 * Level used by the automatic setting. It starts at High, at Medium on a touch screen, or at Low when the browser says that
 * the processor has to draw instead of a graphics card. After that it only goes down, when frames are measured to be slow.
 * The device is never identified.
 */
export const useAutoQuality = create<{ level: Quality; lower: () => void }>()((set) => ({
  level: 'high', lower: () => set((s) => ({ level: LEVELS[Math.max(0, LEVELS.indexOf(s.level) - 1)] })),
}));
if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) useAutoQuality.setState({ level: 'medium' });

/** Fades the desk out toward its edge, so the scene has no horizon line. */
const poolAlpha = () => canvasTexture('pool', 256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 30, 128, 128, 127); g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#9a9a9a'); g.addColorStop(1, '#000');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
}, false);

let webgl: boolean | null = null;
export function hasWebGL(): boolean {
  if (webgl === null) {
    const open = (o?: WebGLContextAttributes) => { const c = document.createElement('canvas'); return !!(c.getContext('webgl2', o) ?? c.getContext('webgl', o)); };
    try {
      webgl = open({ failIfMajorPerformanceCaveat: true });
      if (!webgl && open()) { webgl = true; useAutoQuality.setState({ level: 'low' }); }
    } catch { webgl = false; }
  }
  return webgl;
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

type Controls = THREE.EventDispatcher<{ start: object; change: object }> & { target: THREE.Vector3; update: () => void; domElement: HTMLElement | null };

/** One finger turns the view, two fingers zoom and move it. While a part is in hand, one finger belongs to the part. */
const TOUCH = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }; const TOUCH_HELD = { ONE: undefined, TWO: THREE.TOUCH.DOLLY_PAN };

/** A view without controls must not stop a finger from scrolling the page. */
function FreeScroll() {
  const controls = useThree((s) => s.controls) as unknown as Controls | null;
  useEffect(() => { if (controls?.domElement) controls.domElement.style.touchAction = 'pan-y'; });
  return null;
}

function Rig({ view, n, adapt }: { view: View; n: number; adapt?: boolean }) {
  const camera = useThree((s) => s.camera); const get = useThree((s) => s.get);
  const controls = useThree((s) => s.controls) as unknown as Controls | null;
  const first = useRef(true); const last = useRef(n); const dragged = useRef(false);
  // The view is framed again when its shape changes, for example when a panel opens, unless the learner has moved it.
  const shape = useThree((s) => (adapt ? Math.round(Math.min(1.8, Math.max(0.8, s.size.height / Math.max(1, s.size.width))) * 5) : 0));
  useEffect(() => { if (!controls) return; const f = () => { dragged.current = true; }; controls.addEventListener('start', f); return () => controls.removeEventListener('start', f); }, [controls]);
  useEffect(() => {
    if (!controls) return;
    if (last.current === n && dragged.current) return;
    last.current = n; dragged.current = false;
    // A tall, narrow view shows less from side to side, so it steps back and centres on the case.
    const { width, height } = get().size; const aspect = width / Math.max(1, height); const v = aspect < 1.2 && view.narrow ? view.narrow : view;
    const k = adapt ? Math.min(1.8, Math.max(1, 1 / aspect)) : 1; const goal = new THREE.Vector3(...v.target); const end = new THREE.Vector3(...v.pos).sub(goal).multiplyScalar(k).add(goal);
    if (first.current || prefersReducedMotion()) {
      camera.position.copy(end); controls.target.copy(goal); controls.update(); first.current = false; wake(); return;
    }
    // The camera swings around the computer instead of cutting through it: distance and direction are blended apart.
    const from = controls.target.clone(); const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(from)); const b = new THREE.Spherical().setFromVector3(end.clone().sub(goal));
    let turn = b.theta - a.theta; if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2;
    const far = Math.abs(turn) > 1.2 ? Math.max(a.radius, b.radius, 9) : 0; const t = { k: 0 }; const offset = new THREE.Vector3();
    const move = gsap.to(t, { k: 1, duration: far ? 1.5 : 1.1, ease: 'power3.inOut', onUpdate: () => {
      const r = THREE.MathUtils.lerp(a.radius, b.radius, t.k); const lift = far ? Math.sin(t.k * Math.PI) * Math.max(0, far - r) : 0;
      controls.target.lerpVectors(from, goal, t.k); offset.setFromSphericalCoords(r + lift, THREE.MathUtils.lerp(a.phi, b.phi, t.k), a.theta + turn * t.k);
      camera.position.copy(controls.target).add(offset); controls.update(); wake(200);
    } });
    // Dragging takes over at once.
    const stop = () => move.kill(); controls.addEventListener('start', stop);
    return () => { move.kill(); controls.removeEventListener('start', stop); };
  }, [n, controls, shape]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Asks for frames while something is happening. See pulse.ts. */
function Pulse() {
  const invalidate = useThree((s) => s.invalidate); const shadows = useThree((s) => s.gl.shadowMap); const odd = useRef(false);
  useEffect(() => { invalidate(); return onWake(() => invalidate()); }, [invalidate]);
  useEffect(() => { const stop = [useSettings.subscribe(() => wake()), useAutoQuality.subscribe(() => wake())]; return () => stop.forEach((f) => f()); }, []);
  // Turning fans do not change a shadow anyone can see, so a running computer keeps the shadows it has. While parts move,
  // every second frame is enough. Drawing shadows costs as much as drawing the scene itself.
  useFrame(() => { const on = awake(); if (on) invalidate(); odd.current = !odd.current; shadows.autoUpdate = false; if (on && odd.current) shadows.needsUpdate = true; });
  return null;
}

/**
 * Lowers the resolution when frames take too long, then raises it again when there is room. Pauses are not counted: a gap
 * only measures the drawing time when the frame before it had already asked for the next one.
 */
function Adapt({ change, crawl }: { change: (dir: 1 | -1) => void; crawl: () => void }) {
  const internal = useThree((s) => s.internal); const last = useRef(0); const sum = useRef(0); const n = useRef(0); const slow = useRef(0); const lost = useRef(0); const asked = useRef(false);
  useFrame(() => {
    const now = performance.now(); const gap = now - last.current; last.current = now; const real = asked.current; asked.current = internal.frames > 1;
    // A few long frames are shaders being prepared. Four in a row, or two that took four seconds, are a computer that cannot keep up.
    if (gap > 250) {
      sum.current = n.current = 0; slow.current = real ? slow.current + 1 : 0; lost.current = real ? lost.current + gap : 0;
      if (slow.current >= 4 || (slow.current >= 2 && lost.current > 4000)) { slow.current = lost.current = 0; crawl(); }
      return;
    }
    slow.current = lost.current = 0; sum.current += gap; n.current += 1; if (n.current < 50) return;
    const mean = sum.current / n.current; sum.current = n.current = 0; if (mean > 24) change(-1); else if (mean < 17.5) change(1);
  });
  return null;
}

/**
 * The lights that parts reflect. The light map is painted again each time this component renders, which costs more than the
 * whole scene, so it only takes plain values and renders again when one of them changes.
 */
const Studio = memo(function Studio({ size, strength, wall, warm, cold }: { size: number; strength: number; wall: string; warm: string; cold: string }) {
  return (
    <Environment resolution={size} frames={1} environmentIntensity={strength}>
      <color attach="background" args={[wall]} />
      <Lightformer form="rect" intensity={4.2} color={warm} position={[0, 6, 3]} rotation-x={Math.PI / 2} scale={[9, 3.4, 1]} />
      <Lightformer form="rect" intensity={2.4} position={[-6, 2.4, 3]} rotation-y={Math.PI / 2} scale={[4.4, 3.2, 1]} />
      <Lightformer form="rect" intensity={2} color={cold} position={[6, 3, 2]} rotation-y={-Math.PI / 2} scale={[2.6, 5, 1]} />
      <Lightformer form="rect" intensity={1.5} position={[0, 1.8, 8]} rotation-y={Math.PI} scale={[8, 0.9, 1]} />
    </Environment>
  );
});

/** Soft shadow where things touch the desk. Each render draws it for 60 more frames, so it renders when something is about to move. */
const Contact = memo(function Contact({ y }: { y: number }) {
  const [, again] = useState(0);
  useEffect(() => onWake((ms) => { if (ms > 500) again((n) => n + 1); }), []);
  return <ContactShadows frames={60} position={[0, y, 0]} scale={18} resolution={512} blur={2.2} opacity={0.42} far={3} />;
});

/** Soft glow around lit parts only. Ordinary surfaces stay below the threshold. */
function Bloom() {
  const { gl, scene, camera, size, viewport } = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, new THREE.WebGLRenderTarget(size.width, size.height, { type: THREE.HalfFloatType, samples: 4 }));
    c.addPass(new RenderPass(scene, camera)); c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.32, 0.45, 1.7)); c.addPass(new OutputPass()); return c;
  }, [gl, scene, camera]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { composer.setPixelRatio(viewport.dpr); composer.setSize(size.width, size.height); }, [composer, size, viewport.dpr]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => composer.render(), 1);
  return null;
}

/** Reports the first frames that were really drawn. Browser tests wait for the same mark. */
function Ready({ onReady, onSlow }: { onReady: () => void; onSlow: () => void }) {
  const n = useRef(0); const times = useRef<number[]>([]);
  useFrame(({ gl }) => {
    n.current += 1;
    if (n.current === 2) { gl.domElement.setAttribute('data-ready', 'true'); onReady(); }
    // Without a graphics card the first frames already show it. PerformanceMonitor would need many seconds to react.
    if (n.current > 6) return;
    times.current.push(performance.now());
    if (n.current === 6) { const t = times.current; const gaps = t.slice(3).map((v, i) => v - t[i + 2]).sort((a, b) => a - b); if (gaps[1] > 100) onSlow(); }
  });
  return null;
}

export interface StageProps {
  children: ReactNode;
  view: View;
  /** Change this number to move the camera to `view`. */
  viewKey?: number;
  controls?: boolean;
  minDistance?: number;
  maxDistance?: number;
  fallback: ReactNode;
  label: string;
  className?: string;
  floor?: boolean;
  onMissed?: () => void;
  onReady?: () => void;
  /** Steps the camera back in narrow views. */
  adapt?: boolean;
  fov?: number;
  transparent?: boolean;
  /** Shows the workbench and its room instead of a plain studio floor. */
  room?: boolean;
  /** Keeps one-finger drags for the part in hand. */
  holding?: boolean;
}

export function Stage({ children, view, viewKey = 0, controls = true, minDistance = 0.9, maxDistance = 18, fallback, label, className, floor = true, onMissed, onReady, fov = 32, transparent, adapt, room, holding }: StageProps) {
  const chosen = useSettings((s) => s.quality); const auto = useAutoQuality((s) => s.level); const theme = useSettings((s) => s.theme); const place = useSettings((s) => s.place); const speed = useSettings((s) => s.sensitivity);
  const { x } = useLang();
  const quality = chosen === 'auto' ? auto : chosen; const p = PRESETS[quality];
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [ok, setOk] = useState<boolean | null>(null);
  const [scale, setScale] = useState(1); const [top, setTop] = useState(1);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false); const [life, setLife] = useState(0);
  const revive = useCallback(() => { setLost(false); setReady(false); setLife((n) => n + 1); }, []);
  const adjust = (dir: 1 | -1) => {
    const next = dir > 0 ? Math.min(top, scale + 0.1) : Math.max(Math.min(0.6, top), scale - 0.15);
    if (dir < 0 && chosen === 'auto' && next <= 0.7 && quality !== 'low') { useAutoQuality.getState().lower(); setScale(1); } else setScale(next);
  };
  const crawl = () => { if (chosen === 'auto') useAutoQuality.setState({ level: 'low' }); setTop(0.6); setScale(0.6); };
  useEffect(() => { wake(); }, [chosen, auto, theme, place, transparent, floor]);
  useEffect(() => { setOk(hasWebGL()); }, []);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let inView = true;
    const sync = () => setVisible(inView && !document.hidden);
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); });
    io.observe(el); document.addEventListener('visibilitychange', sync);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', sync); };
  }, [ok]);
  // Some browsers do not restore a lost context on their own, so a fresh canvas is tried after a moment.
  useEffect(() => { if (!lost) return; const t = setTimeout(revive, 2500); return () => clearTimeout(t); }, [lost, revive]);
  if (ok === false) return <>{fallback}</>;
  const day = theme === 'dark' ? 0 : 1; const look = PLACES[room ? place : 'lab']; const bg = room ? look.bg[day] : floor ? ['#0b0f14', '#f3f6fa'][day] : ['#1b2532', '#e4eaf1'][day];
  return (
    <div ref={host} className={className} role="img" aria-label={label} data-quality={quality}>
      {!ready && !lost && <p className="pointer-events-none absolute inset-0 z-10 grid place-items-center text-sm text-muted" role="status">{x('Loading 3D models', 'Memuatkan model 3D')}</p>}
      {lost && <div className="absolute inset-0 z-10 grid place-items-center bg-bg/80 text-center" role="alert"><div><p>{x('The graphics driver stopped the 3D view. Your build is safe.', 'Pemacu grafik menghentikan paparan 3D. Binaan anda selamat.')}</p><button type="button" className="btn btn-sm mt-3" onClick={revive}>{x('Reload the 3D view', 'Muat semula paparan 3D')}</button></div></div>}
      {ok && (
        <Boundary key={life} fallback={fallback}>
          <Canvas
            key={`${p.aa}`}
            shadows={p.shadow > 0 ? 'percentage' : false}
            dpr={Math.min(p.dpr * scale, typeof window === 'undefined' ? 1 : Math.max(1, window.devicePixelRatio) * scale)}
            frameloop={visible ? 'demand' : 'never'}
            camera={{ position: view.pos, fov, near: 0.08, far: 90 }}
            gl={{ antialias: p.aa, powerPreference: 'high-performance', alpha: !!transparent }}
            onCreated={({ gl }) => {
              gl.setClearColor('#000000', 0); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 0.92;
              const el = gl.domElement; el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (el.isConnected) setLost(true); });
            }}
            onPointerMove={() => wake(500)} onPointerDown={() => wake()} onPointerMissed={onMissed}
          >
            {!transparent && <color attach="background" args={[bg]} />}
            <hemisphereLight args={['#f6f9ff', room ? look.top : '#8f9bab', day ? 0.8 : 0.7]} />
            <directionalLight key={p.shadow} color={look.key} position={[-4.5, 9.5, 9]} intensity={day ? 1.75 : 1.6} castShadow={p.shadow > 0} shadow-mapSize={[p.shadow || 256, p.shadow || 256]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={2.4}>
              <orthographicCamera attach="shadow-camera" args={[-10, 10, 9, -5, 0.5, 30]} />
            </directionalLight>
            <directionalLight position={[7, 3.5, 8]} intensity={0.5} color={look.fill} />
            <directionalLight position={[-3, 5, -10]} intensity={0.9} color={look.fill} />
            <Studio key={`${p.env}${room ? place : ''}${day}`} size={p.env} strength={day ? 0.85 : 0.8} wall={look.env[day]} warm={look.key} cold={look.fill} />
            {floor && room && <Room shadow={p.shadow > 0} />}
            {floor && !room && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
                <circleGeometry args={[15, 64]} />
                <meshStandardMaterial color={['#46525f', '#dfe5ec'][day]} roughness={0.85} metalness={0} envMapIntensity={0.4} transparent alphaMap={poolAlpha()} />
              </mesh>
            )}
            {floor && p.contact && <Contact y={room ? 0.03 : 0.002} />}
            <group dispose={null}>{children}</group>
            <OrbitControls makeDefault enabled={controls} touches={holding ? TOUCH_HELD : TOUCH} enableDamping dampingFactor={0.09} rotateSpeed={0.9 * speed} zoomSpeed={speed} panSpeed={speed} minDistance={minDistance} maxDistance={maxDistance} maxPolarAngle={floor ? Math.PI * 0.53 : Math.PI} />
            <Rig view={view} n={viewKey} adapt={adapt} />{!controls && <FreeScroll />}
            <Pulse /><Adapt change={adjust} crawl={crawl} />{p.bloom && !transparent && <Bloom />}
            <Ready onReady={() => { setReady(true); onReady?.(); }} onSlow={crawl} />
          </Canvas>
        </Boundary>
      )}
    </div>
  );
}
