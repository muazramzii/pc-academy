import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* Shared geometry and materials. Everything is cached, so 40 identical screws cost one buffer. */

const geos = new Map<string, THREE.BufferGeometry>();
export function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geos.get(key);
  if (!g) { g = make(); geos.set(key, g); }
  return g as T;
}
export const box = (w: number, h: number, d: number, r = 0) =>
  geo(`b${w},${h},${d},${r}`, () => (r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d)));
export const cyl = (a: number, b: number, h: number, seg = 24, open = false) =>
  geo(`c${a},${b},${h},${seg},${open}`, () => new THREE.CylinderGeometry(a, b, h, seg, 1, open));
export const plane = (w: number, h: number) => geo(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h));

/** Flat plate with holes, extruded to a thickness and centred on z. */
export function plate(key: string, outline: [number, number][], holes: ([number, number][] | { c: [number, number]; r: number })[], depth: number) {
  return geo(`s${key}`, () => {
    const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    for (const h of holes) {
      const p = new THREE.Path();
      if (Array.isArray(h)) { p.moveTo(...h[0]); h.slice(1).forEach((q) => p.lineTo(...q)); p.closePath(); } else p.absarc(h.c[0], h.c[1], h.r, 0, Math.PI * 2, true);
      s.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 28 });
    g.translate(0, 0, -depth / 2);
    return g;
  });
}
export const rect = (x: number, y: number, w: number, h: number): [number, number][] =>
  [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];

/** Swept, pitched fan blades around a hub, merged into one mesh. */
export const blades = (radius: number, count: number, depth: number) => geo(`f${radius},${count},${depth}`, () => {
  const one = (offset: number) => {
    const R = 7; const A = 5; const hub = radius * 0.34; const pos: number[] = []; const idx: number[] = [];
    for (let i = 0; i <= R; i++) {
      const f = i / R; const r = hub + (radius - hub) * f;
      const span = 0.52 + 0.16 * f; const sweep = 0.42 * f * f;
      for (let j = 0; j <= A; j++) {
        const u = j / A; const a = offset + sweep + (u - 0.5) * span * (Math.PI * 2 / count) * 1.55;
        pos.push(Math.cos(a) * r, Math.sin(a) * r, (u - 0.5) * depth * (1 - 0.35 * f) + Math.sin(u * Math.PI) * depth * 0.12);
      }
    }
    for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) {
      const a = i * (A + 1) + j; const b = a + A + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  return mergeGeometries(Array.from({ length: count }, (_, i) => one((i / count) * Math.PI * 2)))!;
});

const mats = new Map<string, THREE.Material>();
type P = THREE.MeshPhysicalMaterialParameters;
export function mat(key: string, params: P | (() => P), physical = false): THREE.MeshStandardMaterial {
  let m = mats.get(key);
  if (!m) {
    const p = typeof params === 'function' ? params() : params;
    m = physical ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
    mats.set(key, m);
  }
  return m as THREE.MeshStandardMaterial;
}

export const M = {
  get steel() { return mat('steel', { color: '#2c2e33', metalness: 0.45, roughness: 0.55 }); },
  get steelLight() { return mat('steelL', { color: '#434750', metalness: 0.4, roughness: 0.55 }); },
  get plastic() { return mat('plastic', { color: '#1c1e22', roughness: 0.62, metalness: 0.05 }); },
  get plasticSoft() { return mat('plasticS', { color: '#2a2d33', roughness: 0.8 }); },
  get grey() { return mat('grey', { color: '#4a4e57', roughness: 0.55, metalness: 0.25 }); },
  get alu() { return mat('alu', { color: '#b9bdc4', metalness: 0.95, roughness: 0.34 }); },
  get aluDark() { return mat('aluD', { color: '#565c67', metalness: 0.8, roughness: 0.42 }); },
  get fin() { return mat('fin', { color: '#c9ccd2', metalness: 0.9, roughness: 0.4, side: THREE.DoubleSide }); },
  get nickel() { return mat('nickel', { color: '#d9dadd', metalness: 1, roughness: 0.24 }); },
  get copper() { return mat('copper', { color: '#c77b4d', metalness: 1, roughness: 0.3 }); },
  get gold() { return mat('gold', { color: '#d8ac52', metalness: 1, roughness: 0.32 }); },
  get brass() { return mat('brass', { color: '#b8903e', metalness: 1, roughness: 0.38 }); },
  get blade() { return mat('blade', { color: '#23262c', roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide }); },
  get bladeLight() { return mat('bladeL', { color: '#8d929c', roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide }); },
  get rubber() { return mat('rubber', { color: '#0c0d0f', roughness: 0.95 }); },
  get cable() { return mat('cable', { color: '#202228', roughness: 0.85 }); },
  get cableGrey() { return mat('cableG', { color: '#5a5f69', roughness: 0.85 }); },
  get cableLoose() { return mat('cableLo', { color: '#6a7180', roughness: 0.85 }); },
  get glass() { return mat('glass', { color: '#a9b4c4', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.09, envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false }, true); },
  get white() { return mat('white', { color: '#e8e9ec', roughness: 0.5 }); },
  get blue() { return mat('blue', { color: '#1b4f96', roughness: 0.6 }); },
  get fibre() { return mat('fibre', { color: '#15402c', roughness: 0.6, metalness: 0.1 }); },
  get paste() { return mat('paste', { color: '#a5a9ae', roughness: 0.65, metalness: 0.3 }); },
  get film() { return mat('film', { color: '#58b4ff', roughness: 0.15, transparent: true, opacity: 0.55 }, true); },
  get mesh() {
    return mat('mesh', () => {
      const t = canvasTexture('meshAlpha', 64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#000'; for (const [x, y] of [[16, 16], [48, 16], [0, 48], [32, 48], [64, 48]]) { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); } }, false);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10);
      return { color: '#1c1e23', metalness: 0.5, roughness: 0.6, alphaMap: t, alphaTest: 0.5, side: THREE.DoubleSide };
    });
  },
};

export const emissive = (color: string, intensity: number) => mat(`e${color}${intensity}`, { color: '#000', emissive: color, emissiveIntensity: intensity, roughness: 0.4 });

const textures = new Map<string, THREE.CanvasTexture>();
export function canvasTexture(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, colour = true): THREE.CanvasTexture {
  let t = textures.get(key);
  if (!t) {
    const el = document.createElement('canvas'); el.width = w; el.height = h;
    draw(el.getContext('2d')!, w, h);
    t = new THREE.CanvasTexture(el);
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    textures.set(key, t);
  }
  return t;
}

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const FONT = '"Manrope Variable", Manrope, system-ui, sans-serif';

/** Printed circuit board: traces, vias, small parts and silkscreen. */
export function pcbTexture(key: string, w: number, h: number, base: string, trace: string, silk: { x: number; y: number; t: string; s?: number; r?: number }[]) {
  const k = 420;
  return canvasTexture(`pcb${key}`, Math.round(w * k), Math.round(h * k), (c, W, H) => {
    const r = rng(Math.round(w * 1000 + h * 77 + key.length * 991));
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    c.strokeStyle = trace; c.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      let x = r() * W; let y = r() * H; const n = 2 + Math.floor(r() * 5); const dir = r() > 0.5; const len = 40 + r() * 190;
      c.lineWidth = r() > 0.85 ? 5 : 1.6; c.globalAlpha = 0.75;
      for (let j = 0; j < n; j++) {
        c.beginPath(); const ox = dir ? 0 : j * 6; const oy = dir ? j * 6 : 0;
        const d = (r() > 0.5 ? 1 : -1) * 26;
        c.moveTo(x + ox, y + oy);
        c.lineTo(x + ox + (dir ? len : 0), y + oy + (dir ? 0 : len));
        c.lineTo(x + ox + (dir ? len + 26 : d), y + oy + (dir ? d : len + 26));
        c.stroke();
      }
      x += len; y += len;
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 260; i++) { c.fillStyle = r() > 0.35 ? trace : '#8b7440'; c.beginPath(); c.arc(r() * W, r() * H, 1.8 + r() * 1.6, 0, 7); c.fill(); }
    for (let i = 0; i < 200; i++) {
      const x = r() * W; const y = r() * H; const v = r() > 0.5; const a = 9 + r() * 6;
      c.fillStyle = '#9a9da3'; c.fillRect(x, y, v ? 5 : a, v ? a : 5);
      c.fillStyle = r() > 0.5 ? '#141518' : '#5b4a34'; c.fillRect(x + (v ? 0 : 3), y + (v ? 3 : 0), v ? 5 : a - 6, v ? a - 6 : 5);
    }
    for (let i = 0; i < 12; i++) { const s = 26 + r() * 30; const x = r() * W; const y = r() * H; c.fillStyle = '#8f9298'; c.fillRect(x - 3, y + 4, s + 6, s - 8); c.fillStyle = '#0c0d0f'; c.fillRect(x, y, s, s); }
    c.fillStyle = '#d6d9de'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const s of silk) {
      c.save(); c.translate((s.x + w / 2) * k, (h / 2 - s.y) * k); if (s.r) c.rotate(s.r);
      c.font = `700 ${(s.s ?? 0.05) * k}px ${FONT}`; c.fillText(s.t, 0, 0); c.restore();
    }
  });
}

export function labelTexture(key: string, w: number, h: number, o: { bg: string; fg: string; lines: { t: string; s: number; y: number; x?: number; w?: number; a?: CanvasTextAlign }[]; accent?: string }) {
  return canvasTexture(`lab${key}`, w, h, (c, W, H) => {
    c.fillStyle = o.bg; c.fillRect(0, 0, W, H);
    if (o.accent) { c.fillStyle = o.accent; c.fillRect(0, H * 0.9, W, H * 0.1); }
    c.fillStyle = o.fg; c.textBaseline = 'middle';
    for (const l of o.lines) { c.font = `${l.w ?? 700} ${l.s * H}px ${FONT}`; c.textAlign = l.a ?? 'left'; c.fillText(l.t, (l.x ?? 0.07) * W, l.y * H, W * 0.9); }
  });
}

export const labelMat = (key: string, tex: () => THREE.Texture, metal = 0, rough = 0.6) =>
  mat(`lm${key}`, () => ({ map: tex(), metalness: metal, roughness: rough }));

/** Grid of small square holes for connector faces. */
export const pinTexture = (cols: number, rows: number) => canvasTexture(`pins${cols}x${rows}`, cols * 24, rows * 24, (c, W, H) => {
  c.fillStyle = '#16171b'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { c.fillStyle = '#050506'; c.fillRect(i * 24 + 4, j * 24 + 4, 16, 16); c.fillStyle = '#b8923f'; c.fillRect(i * 24 + 9, j * 24 + 9, 6, 6); }
});
export const pinMat = (c: number, r: number) => labelMat(`pin${c}x${r}`, () => pinTexture(c, r), 0.1, 0.6);

export const contactMat = (lga: boolean) => labelMat(`cont${lga}`, () => canvasTexture(`cont${lga}`, 512, 512, (c, W, H) => {
  c.fillStyle = '#123524'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) {
    if (i > 14 && i < 25 && j > 14 && j < 25) continue;
    c.fillStyle = lga ? '#d8b45c' : '#a88a45'; const x = 10 + i * 12.6; const y = 10 + j * 12.6;
    c.beginPath(); if (lga) c.roundRect(x, y, 8, 9, 2); else c.arc(x + 4, y + 4, 2.6, 0, 7); c.fill();
  }
  c.fillStyle = '#2a2c31'; for (let i = 0; i < 8; i++) c.fillRect(200 + (i % 4) * 30, 215 + Math.floor(i / 4) * 44, 20, 32);
}), 0.35, 0.45);
