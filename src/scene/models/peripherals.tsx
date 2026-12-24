'use client';
import { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { M, box, emissive, geo, mat, outline, plane, plate } from '../gfx';
import { Port } from './gpu';
import { Bake, B, C, Many, X } from './primitives';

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
      <Bake id="monitor">
        <X g={plate('mbase', outline(2.1, 1.5, 0.12), [], 0.06, 0.012)} m={M.gunmetal} p={[0, 0.03, 0]} rot={[-Math.PI / 2, 0, 0]} />
        <B s={[0.34, 2.5, 0.1]} p={[0, 1.25, -0.38]} r={0.03} m={M.gunmetal} /><C r={0.11} h={0.12} p={[0, 0.7, -0.38]} rot={[Math.PI / 2, 0, 0]} m={M.plasticSoft} seg={24} />
        <B s={[0.8, 0.8, 0.16]} p={[0, 2.6, -0.24]} r={0.05} m={M.plasticSoft} />
        <X g={plate('mback', outline(W - 0.5, H - 0.5, 0.2), [], 0.12, 0.03)} m={M.plasticSoft} p={[0, 2.75, -0.1]} />
        <X g={plate('mframe', outline(W, H, 0.05), [], 0.11, 0.012)} m={M.plastic} p={[0, 2.75, 0]} />
        <B s={[W - 0.04, 0.09, 0.02]} p={[0, 1.05, 0.055]} r={0.006} m={M.gunmetal} />
        <Port kind="DP" p={[-0.5, 1.6, -0.17]} /><Port kind="HDMI" p={[-0.25, 1.6, -0.17]} />
      </Bake>
      <mesh geometry={plane(W - 0.1, H - 0.18)} material={material} position={[0, 2.79, 0.0565]} />
      <B s={[0.08, 0.018, 0.02]} p={[W / 2 - 0.3, 1.05, 0.062]} m={screen === 'off' ? M.grey : emissive('#ffffff', 1.4)} />
    </group>
  );
}

const RED = () => mat('keyEsc', { color: '#4b8df8', roughness: 0.6 });
export function KeyboardModel() {
  const caps = useMemo(() => {
    // Rows of a tenkeyless board, as [width in units, legend row]. The bottom row carries the space bar.
    const rows = [[1, 0, 1, 1, 1, 1, 0.5, 1, 1, 1, 1, 0.5, 1, 1, 1, 1], Array(13).fill(1).concat(2), [1.5].concat(Array(12).fill(1), 1.5), [1.75].concat(Array(11).fill(1), 2.25), [2.25].concat(Array(10).fill(1), 2.75), [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25]];
    const u = 0.19; const out: { w: number; x: number; z: number; gap: boolean }[] = [];
    rows.forEach((row, r) => { let x = -1.68; const z = -0.46 + r * u + (r ? 0.05 : 0); row.forEach((k) => { if (k !== 0.5 && k !== 0) out.push({ w: k * u - 0.022, x: x + (k * u) / 2, z, gap: false }); x += (k === 0 ? 0.9 : k) * u; }); });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) out.push({ w: u - 0.022, x: 1.17 + i * u + u / 2, z: -0.46 + r * u + (r ? 0.05 : 0), gap: false });
    out.push(...[0, 1, 2].map((i) => ({ w: u - 0.022, x: 1.17 + i * u + u / 2, z: -0.46 + 5 * u + 0.05, gap: false })), { w: u - 0.022, x: 1.17 + u * 1.5, z: -0.46 + 4 * u + 0.05, gap: false });
    return out;
  }, []);
  return (
    <Bake id="keyboard">
      <X g={plate('kbase', outline(3.6, 1.36, 0.07), [], 0.16, 0.02)} m={M.plasticSoft} p={[0, 0.1, 0]} rot={[-Math.PI / 2, 0, 0]} />
      {caps.map((k, i) => <B key={i} s={[k.w, 0.1, 0.165]} p={[k.x, 0.225, k.z]} r={0.025} m={i === 0 ? RED() : k.w > 0.22 && k.w < 1 ? M.grey : M.white} />)}
      <Many g={box(0.05, 0.05, 0.02)} m={M.rubber} at={[[-1.2, 0.02, 0.5], [1.2, 0.02, 0.5]]} />
    </Bake>
  );
}
export function MouseModel() {
  const body = geo('mouse', () => { const g = new THREE.SphereGeometry(0.5, 48, 32); g.scale(0.62, 0.62, 1.2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.1); const z = p.getZ(i); p.setX(i, p.getX(i) * (1 - 0.14 * Math.exp(-(z * z) / 0.06))); } g.computeVertexNormals(); return g; });
  return (
    <Bake id="mouse">
      <X g={body} m={M.plasticSoft} p={[0, 0.06, 0]} />
      <X g={geo('mbtn', () => { const g = body.clone(); g.scale(1.012, 1.018, 1.012); const p = g.attributes.position; const idx = g.index!; const keep: number[] = []; for (let i = 0; i < idx.count; i += 3) { const v = [0, 1, 2].map((k) => idx.getX(i + k)); if (v.every((q) => p.getZ(q) < -0.1 && Math.abs(p.getX(q)) > 0.02 && p.getY(q) > 0.05)) keep.push(...v); } g.setIndex(keep); return g; })} m={M.plastic} p={[0, 0.06, 0]} />
      <C r={0.09} h={0.045} p={[0, 0.3, -0.34]} rot={[0, 0, Math.PI / 2]} m={mat('wheel', { color: '#4b8df8', roughness: 0.7 })} seg={24} />
    </Bake>
  );
}
