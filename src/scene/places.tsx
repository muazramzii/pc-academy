'use client';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { L } from '@/sim/types';
import { useSettings, type PlaceId } from '@/store/settings';
import { M, box, canvasTexture, cyl, emissive, geo, labelMat, labelTexture, mat, outline, plane, plate } from './gfx';
import type { V3 } from './layout';
import { Bake, B, C, Many, Screw, X } from './models/primitives';

export interface PlaceStyle {
  name: L; note: L;
  /** Colours for the dark and the light theme. */
  bg: [string, string]; wall: [string, string]; top: string; edge: string; mat: string; key: string; fill: string; env: [string, string];
}
export const PLACES: Record<PlaceId, PlaceStyle> = {
  lab: { name: { en: 'Hardware laboratory', ms: 'Makmal perkakasan' }, note: { en: 'Neutral daylight on an anti-static bench.', ms: 'Cahaya siang neutral pada meja antistatik.' }, bg: ['#1c2632', '#e3e9f0'], wall: ['#42505f', '#cfd8e2'], top: '#8e99a5', edge: '#66717e', mat: '#2f6fae', key: '#ffffff', fill: '#dbe8ff', env: ['#46525f', '#c9d2dc'] },
  home: { name: { en: 'Home desk', ms: 'Meja di rumah' }, note: { en: 'Warm light on a wooden desk.', ms: 'Cahaya hangat pada meja kayu.' }, bg: ['#26211e', '#efe9e1'], wall: ['#5a5048', '#ddd3c7'], top: '#b98a5c', edge: '#8a6240', mat: '#3d4550', key: '#ffeeda', fill: '#dce7f5', env: ['#5a4f45', '#d8cfc4'] },
  repair: { name: { en: 'Repair workshop', ms: 'Bengkel pembaikan' }, note: { en: 'Pegboard, drawers and a steel bench.', ms: 'Papan alat, laci dan meja keluli.' }, bg: ['#1e2423', '#e4e9e6'], wall: ['#44514e', '#c4cfcb'], top: '#7b868c', edge: '#4e575b', mat: '#2f7d63', key: '#fff8ec', fill: '#e2efff', env: ['#4a5553', '#c8d1ce'] },
};

const wood = () => { const t = canvasTexture('wood', 1024, 512, (c, W, H) => {
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let p = 0; p < 4; p++) {
    const y0 = (p * H) / 4; c.fillStyle = ['#8f6f52', '#987757', '#87684c', '#937254'][p]; c.fillRect(0, y0, W, H / 4);
    for (let i = 0; i < 90; i++) { const y = y0 + (r() * H) / 4; c.strokeStyle = `rgba(${r() > 0.5 ? '70,48,32' : '176,142,106'},${0.08 + r() * 0.2})`; c.lineWidth = 0.6 + r() * 2; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 64) c.lineTo(x, y + Math.sin(x * 0.006 + i) * 3); c.stroke(); }
    c.fillStyle = 'rgba(60,36,20,0.55)'; c.fillRect(0, y0, W, 2);
  }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.16, 0.3); return t; };
const peg = () => { const t = canvasTexture('peg', 64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#2b2b2b'; c.beginPath(); c.arc(32, 32, 5, 0, 7); c.fill(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 13); return t; };
const matGrid = (color: string) => canvasTexture(`esd${color}`, 900, 1000, (c, W, H) => {
  c.fillStyle = color; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 2;
  for (let i = 0; i <= 9; i++) { c.beginPath(); c.moveTo((i * W) / 9, 0); c.lineTo((i * W) / 9, H); c.stroke(); } for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(0, (i * H) / 10); c.lineTo(W, (i * H) / 10); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 6; c.strokeRect(18, 18, W - 36, H - 36);
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = '700 34px "Manrope Variable", Manrope, system-ui, sans-serif'; c.fillText('ESD SAFE', 44, H - 50); c.font = '500 24px "Manrope Variable", Manrope, system-ui, sans-serif'; c.fillText('100 mm', W - 140, H - 50);
});

/** Screwdriver lying along z, tip toward -z. */
const Driver = ({ p, r = 0, color }: { p: V3; r?: number; color: THREE.Material }) => (
  <group position={p} rotation-y={r}>
    <X g={cyl(0.12, 0.15, 0.95, 8)} m={color} p={[0, 0.15, 0.1]} rot={[Math.PI / 2, 0, 0]} /><X g={cyl(0.13, 0.1, 0.2, 20)} m={M.rubber} p={[0, 0.15, 0.62]} rot={[Math.PI / 2, 0, 0]} />
    <X g={cyl(0.035, 0.035, 1.3, 12)} m={M.nickel} p={[0, 0.15, -1.0]} rot={[Math.PI / 2, 0, 0]} /><X g={cyl(0.012, 0.035, 0.09, 4)} m={M.gunmetal} p={[0, 0.15, -1.69]} rot={[-Math.PI / 2, 0, 0]} />
  </group>
);

/** Anti-static mat, parts trays and hand tools. Nothing here is part of the computer. */
function Bench({ style }: { style: PlaceStyle }) {
  const esd = useMemo(() => mat(`esd${style.mat}`, () => ({ map: matGrid(style.mat), roughness: 0.9 })), [style.mat]);
  const bin = mat('bin', { color: '#d9822b', roughness: 0.55 }); const tray = mat('tray', { color: '#55606d', roughness: 0.6 });
  return (
    <Bake id={`bench${style.mat}`}>
      <X g={plate('matb', outline(3.5, 3.9, 0.12), [], 0.03)} m={M.rubber} p={[-4.55, 0.008, 0.9]} rot={[-Math.PI / 2, 0, 0]} shadow={false} />
      <X g={plane(3.36, 3.76)} m={esd} p={[-4.55, 0.0245, 0.9]} rot={[-Math.PI / 2, 0, 0]} shadow={false} />
      {/* Magnetic tray with the screws sorted by type. */}
      <group position={[-6.95, 0, 0.4]} rotation-y={0.12}>
        <B s={[0.95, 0.03, 1.5]} p={[0, 0.02, 0]} r={0.01} m={tray} />
        <Many g={box(0.95, 0.16, 0.03, 0.01)} m={tray} at={[-0.75, -0.25, 0.25, 0.75].map((z): V3 => [0, 0.09, z])} /><Many g={box(0.03, 0.16, 1.53, 0.01)} m={tray} at={[-0.47, 0.47].map((x): V3 => [x, 0.09, 0])} />
        {Array.from({ length: 9 }, (_, i) => <Screw key={i} p={[-0.3 + (i % 3) * 0.24 + (i % 2) * 0.05, 0.06, -0.64 + Math.floor(i / 3) * 0.13]} rot={[0.2 * (i % 3), i, 1.35]} s={1.5} />)}
        <Many g={cyl(0.04, 0.04, 0.11, 6)} m={M.brass} at={Array.from({ length: 8 }, (_, i): [V3, V3] => [[-0.32 + (i % 4) * 0.2, 0.075, -0.1 + Math.floor(i / 4) * 0.17], [Math.PI / 2, 0, i]])} />
        <Many g={cyl(0.05, 0.05, 0.05, 16)} m={M.gunmetal} at={Array.from({ length: 5 }, (_, i): V3 => [-0.3 + (i % 3) * 0.26, 0.06, 0.38 + Math.floor(i / 3) * 0.2])} />
      </group>
      <Driver p={[-6.75, 0, 3.3]} r={0.35} color={M.blue} /><Driver p={[-7.3, 0, 3.0]} r={0.28} color={bin} />
      {/* Thermal paste syringe. */}
      <group position={[-5.75, 0, 3.45]} rotation-y={0.5}><X g={cyl(0.09, 0.09, 0.8, 20)} m={M.white} p={[0, 0.1, 0]} rot={[Math.PI / 2, 0, 0]} /><X g={cyl(0.02, 0.06, 0.16, 16)} m={M.blue} p={[0, 0.1, -0.48]} rot={[-Math.PI / 2, 0, 0]} /><X g={cyl(0.035, 0.035, 0.5, 10)} m={M.plasticSoft} p={[0, 0.1, 0.6]} rot={[Math.PI / 2, 0, 0]} /><X g={cyl(0.13, 0.13, 0.03, 20)} m={M.plasticSoft} p={[0, 0.1, 0.84]} rot={[Math.PI / 2, 0, 0]} /><X g={geo('tpl', () => new THREE.CylinderGeometry(0.0915, 0.0915, 0.45, 20, 1, true))} m={mat('tplm', { color: '#4b8df8', roughness: 0.5 })} p={[0, 0.1, 0]} rot={[Math.PI / 2, 0, 0]} /></group>
      <Many g={box(0.03, 0.014, 1.3)} m={M.plastic} at={[0, 1, 2, 3, 4].map((i): [V3, V3] => [[-5.05 + i * 0.075, 0.012, 3.65], [0, 0.03 * i - 0.05, 0]])} />
      {/* Wrist strap, clipped to the mat. */}
      <X g={geo('strap', () => new THREE.TorusGeometry(0.33, 0.045, 10, 48))} m={M.blue} p={[-3.25, 0.075, 2.35]} rot={[Math.PI / 2, 0, 0]} />
      <X g={geo('lead', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-3.3, 0.06, 2.02], [-3.45, 0.05, 1.5], [-3.2, 0.05, 1.0], [-3.35, 0.05, 0.4], [-3.0, 0.06, -0.1]].map((p) => new THREE.Vector3(...p))), 40, 0.018, 8))} m={M.cableThin} />
      <B s={[0.12, 0.09, 0.2]} p={[-2.98, 0.06, -0.18]} r={0.02} m={M.zinc} />
      {[0, 1, 2].map((i) => <group key={i} position={[-7.6 + i * 1.02, 0, -2.6]}><B s={[0.94, 0.05, 1.2]} p={[0, 0.03, 0]} m={i === 1 ? M.blue : bin} /><B s={[0.94, 0.62, 0.05]} p={[0, 0.33, -0.58]} m={i === 1 ? M.blue : bin} /><B s={[0.05, 0.5, 1.2]} p={[-0.45, 0.27, 0]} m={i === 1 ? M.blue : bin} /><B s={[0.05, 0.5, 1.2]} p={[0.45, 0.27, 0]} m={i === 1 ? M.blue : bin} /><B s={[0.94, 0.3, 0.05]} p={[0, 0.17, 0.58]} rot={[0.35, 0, 0]} m={i === 1 ? M.blue : bin} /><X g={plane(0.5, 0.14)} m={labelMat(`bin${i}`, () => labelTexture(`bin${i}`, 256, 72, { bg: '#f8fafc', fg: '#1f2937', lines: [{ t: ['M3 × 5', 'M3 × 6', '6-32'][i], s: 0.6, y: 0.55, x: 0.5, a: 'center' }] }))} p={[0, 0.19, 0.61]} rot={[-0.35 + 0.7, 0, 0]} shadow={false} /></group>)}
    </Bake>
  );
}

/** Task lamp on an arm. Its brightness is a setting. */
function Lamp({ on, shadow }: { on: number; shadow: boolean }) {
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(-1.6, 0.6, 0.6); return o; }, []);
  return (
    <group>
      <Bake id="lamp"><C r={0.42} h={0.08} p={[-3.4, 0.04, -2.7]} m={M.plasticSoft} seg={36} /><X g={cyl(0.05, 0.05, 4.4, 12)} m={M.alu} p={[-3.62, 2.2, -2.45]} rot={[0.12, 0, 0.1]} /><X g={cyl(0.05, 0.05, 3.1, 12)} m={M.alu} p={[-3.1, 5.0, -1.25]} rot={[1.05, 0, -0.42]} /><C r={0.09} h={0.16} p={[-3.83, 4.36, -2.2]} rot={[0, 0, Math.PI / 2]} m={M.plasticSoft} seg={18} /><X g={geo('shade', () => new THREE.CylinderGeometry(0.22, 0.5, 0.55, 36, 1, true))} m={mat('shadem', { color: '#e8ecf1', roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide })} p={[-2.4, 5.62, 0.05]} rot={[-0.2, 0, 0.24]} /></Bake>
      <mesh geometry={geo('bulb', () => new THREE.CircleGeometry(0.42, 32))} material={emissive('#fff4e0', on > 0 ? 0.6 + on * 2.4 : 0)} position={[-2.33, 5.4, 0.1]} rotation={[Math.PI / 2 - 0.2, 0.24, 0]} />
      {on > 0 && <><primitive object={target} /><spotLight position={[-2.3, 5.4, 0.1]} target={target} angle={0.95} penumbra={0.85} intensity={on * 42} distance={14} decay={1.9} color="#fff1dc" castShadow={false && shadow} /></>}
    </group>
  );
}

/** Walls and furniture of the chosen room. They are only scenery: the simulation is the same in each. */
function Backdrop({ id, theme }: { id: PlaceId; theme: 0 | 1 }) {
  const s = PLACES[id]; const wall = mat(`wall${id}${theme}`, () => ({ color: s.wall[theme], roughness: 0.95, ...(id === 'repair' ? { map: peg() } : {}) }));
  const shelf = mat(`shelf${id}`, () => (id === 'home' ? { map: wood(), roughness: 0.6 } : { color: id === 'lab' ? '#e6ebf0' : '#5a656a', roughness: 0.5, metalness: id === 'lab' ? 0 : 0.4 }));
  const desk = mat(`desk${id}`, () => (id === 'home' ? { map: wood(), roughness: 0.55 } : { color: s.top, roughness: id === 'repair' ? 0.42 : 0.6, metalness: id === 'repair' ? 0.35 : 0 }));
  // From behind, the wall and everything against it would stand in the way.
  const back = useRef<THREE.Group>(null); useFrame(({ camera }) => { if (back.current) back.current.visible = camera.position.z > -3.6; });
  return (
    <>
    <Bake id={`desk${id}`}>
      <B s={[24, 0.35, 9.4]} p={[0.4, -0.19, 0.7]} r={0.04} m={desk} castShadow={false} />
      <B s={[24, 0.1, 0.05]} p={[0.4, -0.12, 5.42]} m={mat(`edge${id}d`, { color: s.edge, roughness: 0.5, metalness: 0.2 })} castShadow={false} />
    </Bake>
    <group ref={back}><Bake id={`room${id}${theme}`}>
      <X g={plane(60, 26)} m={wall} p={[0, 9, -4.1]} shadow={false} />
      {id !== 'repair' && <B s={[7.6, 0.16, 1.5]} p={[-5.4, 6.7, -3.3]} r={0.02} m={shelf} />}
      {id === 'lab' && <>
        {/* Storage boxes and a bench meter. */}
        {[['#4b8df8', 1.1], ['#dfe5ec', 0.9], ['#4b8df8', 1.1], ['#dfe5ec', 1.1]].map(([c, h], i) => <B key={i} s={[1.3, h as number, 1.1]} p={[-8.2 + i * 1.45, 6.78 + (h as number) / 2, -3.35]} r={0.05} m={mat(`stor${c}`, { color: c as string, roughness: 0.6 })} />)}
        <group position={[1.4, 0, -3.1]}><B s={[2.1, 0.9, 1.3]} p={[0, 0.5, 0]} r={0.06} m={M.white} /><B s={[1.1, 0.5, 0.03]} p={[-0.35, 0.6, 0.65]} m={mat('meter', { color: '#0f2b33', emissive: '#22d3ee', emissiveIntensity: 0.14, roughness: 0.3 })} /><C r={0.17} h={0.1} p={[0.62, 0.66, 0.68]} rot={[Math.PI / 2, 0, 0]} m={M.plasticSoft} seg={24} /><Many g={cyl(0.05, 0.05, 0.06, 14)} m={M.gold} at={[0.42, 0.62, 0.82].map((x): [V3, V3] => [[x, 0.27, 0.67], [Math.PI / 2, 0, 0]])} /></group>
      </>}
      {id === 'home' && <>
        {Array.from({ length: 11 }, (_, i) => <B key={i} s={[0.24 + (i % 3) * 0.08, 1.2 + ((i * 7) % 5) * 0.11, 0.95]} p={[-8.6 + i * 0.37, 6.78 + (1.2 + ((i * 7) % 5) * 0.11) / 2, -3.35]} r={0.02} m={mat(`book${i % 5}`, { color: ['#a24b3a', '#2f5d7c', '#d9b25f', '#3f6b52', '#e6ddcf'][i % 5], roughness: 0.8 })} />)}
        <group position={[-3.0, 6.78, -3.3]}><C r={0.34} r2={0.26} h={0.6} p={[0, 0.3, 0]} m={mat('pot', { color: '#e9e3da', roughness: 0.7 })} seg={28} />{Array.from({ length: 9 }, (_, i) => <X key={i} g={geo('leaf', () => { const g = new THREE.SphereGeometry(0.36, 12, 8); g.scale(0.34, 1, 0.1); g.translate(0, 0.36, 0); return g; })} m={mat('leafm', { color: '#4c8a55', roughness: 0.7 })} p={[0, 0.55, 0]} rot={[Math.sin(i * 2.4) * 0.8, i * 2.4, Math.cos(i * 2.4) * 0.8]} />)}</group>
        <group position={[1.5, 0, -2.7]}><C r={0.27} r2={0.24} h={0.55} p={[0, 0.28, 0]} m={mat('mug', { color: '#eef0f2', roughness: 0.35 })} seg={32} /><X g={geo('mugh', () => new THREE.TorusGeometry(0.17, 0.04, 10, 24))} m={mat('mug', { color: '#eef0f2', roughness: 0.35 })} p={[0.3, 0.3, 0]} /></group>
        <X g={plate('frame', outline(3.4, 2.4, 0.02), [outline(3.1, 2.1, 0.01)], 0.1)} m={M.white} p={[3.2, 7.2, -4.02]} /><X g={plane(3.1, 2.1)} m={mat('print', () => ({ map: canvasTexture('print', 512, 348, (c, W, H) => { c.fillStyle = '#e8dcc8'; c.fillRect(0, 0, W, H); c.fillStyle = '#d98f4e'; c.beginPath(); c.arc(350, 120, 54, 0, 7); c.fill(); c.fillStyle = '#5f8f86'; c.beginPath(); c.moveTo(0, 250); c.quadraticCurveTo(140, 130, 290, 235); c.quadraticCurveTo(400, 170, W, 240); c.lineTo(W, H); c.lineTo(0, H); c.fill(); c.fillStyle = '#2f5d62'; c.beginPath(); c.moveTo(0, 300); c.quadraticCurveTo(200, 230, W, 310); c.lineTo(W, H); c.lineTo(0, H); c.fill(); }), roughness: 0.8 }))} p={[3.2, 7.2, -4.05]} shadow={false} />
      </>}
      {id === 'repair' && <>
        {/* Tools on hooks and a cabinet of small drawers. */}
        <group position={[-7.6, 5.2, -4]}>{[0, 1, 2, 3, 4].map((i) => <group key={i} position={[i * 0.62, 0, 0.12]}><X g={cyl(0.13, 0.16, 0.9, 10)} m={mat(`grip${i % 3}`, { color: ['#c8412f', '#d9a02b', '#2563c4'][i % 3], roughness: 0.5 })} p={[0, 0.5, 0]} /><X g={cyl(0.04, 0.04, 1.1 + (i % 3) * 0.25, 10)} m={M.nickel} p={[0, -0.45 - (i % 3) * 0.12, 0]} /></group>)}</group>
        <group position={[-3.4, 5.0, -3.95]} rotation-z={0.05}>{[-1, 1].map((k) => <X key={k} g={cyl(0.09, 0.12, 1.3, 12)} m={mat('grip0', { color: '#c8412f', roughness: 0.5 })} p={[k * 0.24, -0.4, 0]} rot={[0, 0, k * 0.22]} />)}<C r={0.16} h={0.14} p={[0, 0.4, 0]} rot={[Math.PI / 2, 0, 0]} m={M.gunmetal} seg={20} /><B s={[0.22, 0.6, 0.12]} p={[0, 0.72, 0]} r={0.04} m={M.gunmetal} /></group>
        <group position={[1.6, 0, -3.2]}><B s={[3, 2.3, 1.4]} p={[0, 1.16, 0]} r={0.04} m={mat('cab', { color: '#4a555a', roughness: 0.5, metalness: 0.3 })} />{Array.from({ length: 12 }, (_, i) => <group key={i} position={[-1 + (i % 3) * 1, 0.4 + Math.floor(i / 3) * 0.53, 0.72]}><B s={[0.9, 0.44, 0.06]} r={0.02} m={mat('drawer', { color: '#dfe7ea', roughness: 0.25, transparent: true, opacity: 0.85 })} /><B s={[0.3, 0.05, 0.08]} p={[0, -0.1, 0.04]} m={M.plasticSoft} /></group>)}</group>
        <X g={geo('coil', () => new THREE.TorusGeometry(0.62, 0.09, 12, 48))} m={mat('coilm', { color: '#d9a02b', roughness: 0.7 })} p={[-1.4, 5.4, -3.95]} />
      </>}
    </Bake></group>
    </>
  );
}

export function Room({ shadow }: { shadow: boolean }) {
  const place = useSettings((s) => s.place); const theme = useSettings((s) => s.theme); const lamp = useSettings((s) => s.lamp);
  return <><Backdrop id={place} theme={theme === 'dark' ? 0 : 1} /><Bench style={PLACES[place]} /><Lamp on={lamp} shadow={shadow} /></>;
}
