'use client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import gsap from 'gsap';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion, useLang, useSettings, type Quality } from '@/store/settings';
import { canvasTexture } from './gfx';
import type { View } from './layout';

export const PRESETS: Record<Quality, { dpr: number; shadow: number; env: number; aa: boolean; contact: boolean }> = {
  low: { dpr: 1, shadow: 0, env: 64, aa: false, contact: false },
  medium: { dpr: 1.25, shadow: 1024, env: 128, aa: true, contact: false },
  high: { dpr: 1.75, shadow: 2048, env: 256, aa: true, contact: true },
  ultra: { dpr: 2, shadow: 4096, env: 512, aa: true, contact: true },
};

/** Fades the desk out toward its edge, so the scene has no horizon line. */
const poolAlpha = () => canvasTexture('pool', 256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 30, 128, 128, 127); g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#9a9a9a'); g.addColorStop(1, '#000');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
}, false);

let webgl: boolean | null = null;
export function hasWebGL(): boolean {
  if (webgl === null) {
    try { const c = document.createElement('canvas'); webgl = !!(c.getContext('webgl2') ?? c.getContext('webgl')); } catch { webgl = false; }
  }
  return webgl;
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Rig({ view, n, adapt }: { view: View; n: number; adapt?: boolean }) {
  const camera = useThree((s) => s.camera); const get = useThree((s) => s.get);
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const first = useRef(true);
  useEffect(() => {
    if (!controls) return;
    // A tall, narrow view shows less from side to side, so it steps back and centres on the case.
    const { width, height } = get().size; const aspect = width / Math.max(1, height); const v = aspect < 1.2 && view.narrow ? view.narrow : view;
    const k = adapt ? Math.min(1.8, Math.max(1, 1 / aspect)) : 1; const [tx, ty, tz] = v.target; const [x, y, z] = v.pos.map((q, i) => v.target[i] + (q - v.target[i]) * k);
    if (first.current || prefersReducedMotion()) {
      camera.position.set(x, y, z); controls.target.set(tx, ty, tz); controls.update(); first.current = false; return;
    }
    const a = gsap.to(camera.position, { x, y, z, duration: 1.1, ease: 'power3.inOut', onUpdate: () => controls.update() });
    const b = gsap.to(controls.target, { x: tx, y: ty, z: tz, duration: 1.1, ease: 'power3.inOut' });
    return () => { a.kill(); b.kill(); };
  }, [n, controls]); // eslint-disable-line react-hooks/exhaustive-deps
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
}

export function Stage({ children, view, viewKey = 0, controls = true, minDistance = 0.9, maxDistance = 18, fallback, label, className, floor = true, onMissed, onReady, fov = 32, transparent, adapt }: StageProps) {
  const quality = useSettings((s) => s.quality); const theme = useSettings((s) => s.theme);
  const { x } = useLang();
  const p = PRESETS[quality];
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [ok, setOk] = useState<boolean | null>(null);
  const [scale, setScale] = useState(1); const [top, setTop] = useState(1);
  const [ready, setReady] = useState(false);
  useEffect(() => { setOk(hasWebGL()); }, []);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let inView = true;
    const sync = () => setVisible(inView && !document.hidden);
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); });
    io.observe(el); document.addEventListener('visibilitychange', sync);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', sync); };
  }, [ok]);
  if (ok === false) return <>{fallback}</>;
  const bg = theme === 'dark' ? '#08090c' : '#e6e8ec';
  const deskColor = theme === 'dark' ? '#16181d' : '#d3d7dd';
  return (
    <div ref={host} className={className} role="img" aria-label={label}>
      {!ready && <p className="pointer-events-none absolute inset-0 z-10 grid place-items-center text-sm text-muted" role="status">{x('Loading 3D models', 'Memuatkan model 3D')}</p>}
      {ok && (
        <Boundary fallback={fallback}>
          <Canvas
            key={`${quality}`}
            shadows={p.shadow > 0 ? 'percentage' : false}
            dpr={Math.min(p.dpr * scale, typeof window === 'undefined' ? 1 : Math.max(1, window.devicePixelRatio) * scale)}
            frameloop={visible ? 'always' : 'never'}
            camera={{ position: view.pos, fov, near: 0.08, far: 80 }}
            gl={{ antialias: p.aa, powerPreference: 'high-performance', alpha: !!transparent }}
            onCreated={({ gl }) => { gl.setClearColor('#000000', 0); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = theme === 'dark' ? 1.15 : 1.05; }}
            onPointerMissed={onMissed}
          >
            <PerformanceMonitor onDecline={() => setScale((s) => Math.max(Math.min(0.6, top), s - 0.15))} onIncline={() => setScale((s) => Math.min(top, s + 0.1))} />
            {!transparent && <color attach="background" args={[bg]} />}
            <hemisphereLight args={['#f3f6ff', '#8d929c', theme === 'dark' ? 1.1 : 1.5]} />
            <directionalLight position={[-3.5, 8, 10]} intensity={theme === 'dark' ? 2.6 : 2.6} castShadow={p.shadow > 0} shadow-mapSize={[p.shadow || 256, p.shadow || 256]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
              <orthographicCamera attach="shadow-camera" args={[-8, 8, 8, -4, 0.5, 26]} />
            </directionalLight>
            <directionalLight position={[6, 3, 9]} intensity={theme === 'dark' ? 1.3 : 1.1} color="#dfe8ff" />
            <Environment resolution={p.env} frames={1} environmentIntensity={theme === 'dark' ? 1.5 : 1.25}>
              <color attach="background" args={[theme === 'dark' ? '#23262d' : '#c9cdd4']} />
              <Lightformer form="rect" intensity={3.2} position={[0, 6, 3]} rotation-x={Math.PI / 2} scale={[9, 4, 1]} />
              <Lightformer form="rect" intensity={1.6} position={[-6, 2, 3]} rotation-y={Math.PI / 2} scale={[5, 3, 1]} />
              <Lightformer form="rect" intensity={1.8} position={[6, 3, 2]} rotation-y={-Math.PI / 2} scale={[3, 5, 1]} />
              <Lightformer form="rect" intensity={1.1} position={[0, 1.5, 8]} rotation-y={Math.PI} scale={[8, 1.2, 1]} />
            </Environment>
            {floor && (
              <>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
                  <circleGeometry args={[15, 64]} />
                  <meshStandardMaterial color={deskColor} roughness={0.9} metalness={0} envMapIntensity={0.35} transparent alphaMap={poolAlpha()} />
                </mesh>
                {p.contact && <ContactShadows frames={60} position={[0, 0.002, 0]} scale={18} resolution={512} blur={2.2} opacity={0.5} far={3} />}
              </>
            )}
            <group dispose={null}>{children}</group>
            <OrbitControls makeDefault enabled={controls} enableDamping dampingFactor={0.09} minDistance={minDistance} maxDistance={maxDistance} maxPolarAngle={floor ? Math.PI * 0.53 : Math.PI} />
            <Rig view={view} n={viewKey} adapt={adapt} />
            <Ready onReady={() => { setReady(true); onReady?.(); }} onSlow={() => { setTop(0.5); setScale(0.5); }} />
          </Canvas>
        </Boundary>
      )}
    </div>
  );
}
