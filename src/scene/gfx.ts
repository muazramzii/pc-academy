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
/** Rewrites texture coordinates in scene units, so surface grain has the same size on every part. */
function worldUV<T extends THREE.BufferGeometry>(g: T): T {
  const p = g.attributes.position; const n = g.attributes.normal; const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [nx, ny, nz] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const [u, v] = nz >= nx && nz >= ny ? [p.getX(i), p.getY(i)] : nx >= ny ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getZ(i)];
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export const box = (w: number, h: number, d: number, r = 0) =>
  geo(`b${w},${h},${d},${r}`, () => worldUV(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d)));
export const cyl = (a: number, b: number, h: number, seg = 24, open = false) =>
  geo(`c${a},${b},${h},${seg},${open}`, () => new THREE.CylinderGeometry(a, b, h, seg, 1, open));
export const plane = (w: number, h: number) => geo(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h));

type Hole = [number, number][] | { c: [number, number]; r: number };
/** Flat plate with holes, extruded to a thickness and centred on z. A bevel catches light along the edges. */
export function plate(key: string, outline: [number, number][], holes: Hole[], depth: number, bevel = 0) {
  return geo(`s${key}`, () => {
    const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    for (const h of holes) {
      const p = new THREE.Path();
      if (Array.isArray(h)) { p.moveTo(...h[0]); h.slice(1).forEach((q) => p.lineTo(...q)); p.closePath(); } else p.absarc(h.c[0], h.c[1], h.r, 0, Math.PI * 2, true);
      s.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 28 });
    g.translate(0, 0, -depth / 2 + bevel);
    return g;
  });
}
/** Rectangle with rounded or cut corners. */
export function outline(w: number, h: number, r: number, cut = false): [number, number][] {
  const out: [number, number][] = [];
  for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    const cx = sx * (w / 2 - r); const cy = sy * (h / 2 - r);
    for (const k of cut ? [0, 1] : [0, 0.25, 0.5, 0.75, 1]) { const a = (from + k) * Math.PI / 2; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  }
  return out;
}
/** Solid block with fins milled along its length, as on motherboard and drive heatsinks. */
export const finned = (w: number, h: number, d: number, n: number, along: 'x' | 'y' = 'x') => geo(`fb${w},${h},${d},${n},${along}`, () => {
  const parts: THREE.BufferGeometry[] = [new RoundedBoxGeometry(w, h, d * 0.55, 2, Math.min(0.012, d * 0.2)).translate(0, 0, -d * 0.225)];
  const span = along === 'x' ? h : w; const t = (span / n) * 0.56;
  for (let i = 0; i < n; i++) {
    const c = -span / 2 + (i + 0.5) * (span / n);
    parts.push(along === 'x' ? new RoundedBoxGeometry(w * 0.985, t, d * 0.5, 1, 0.006).translate(0, c, d * 0.25) : new RoundedBoxGeometry(t, h * 0.985, d * 0.5, 1, 0.006).translate(c, 0, d * 0.25));
  }
  return worldUV(mergeGeometries(parts)!);
});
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

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mats = new Map<string, THREE.Material>();
type P = THREE.MeshPhysicalMaterialParameters;
export function mat(key: string, params: P | (() => P), physical = false): THREE.MeshStandardMaterial {
  let m = mats.get(key);
  if (!m) {
    const p = typeof params === 'function' ? params() : params;
    m = physical ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
    m.name = key; mats.set(key, m);
  }
  return m as THREE.MeshStandardMaterial;
}

/* Surface grain. Small tiling height maps give paint, brushed metal and woven sleeves their texture. */
const grain = (key: string, repeat: [number, number], draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, size: [number, number] = [256, 256]) => {
  const t = canvasTexture(`g-${key}`, size[0], size[1], draw, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); return t;
};
const powder = () => grain('powder', [2.2, 2.2], (c, W, H) => {
  const r = rng(77); c.fillStyle = '#808080'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) { const v = 90 + r() * 90; c.fillStyle = `rgba(${v},${v},${v},0.55)`; c.beginPath(); c.arc(r() * W, r() * H, 0.7 + r() * 1.7, 0, 7); c.fill(); }
});
const brushed = () => grain('brushed', [1, 1], (c, W, H) => {
  const r = rng(31); c.fillStyle = '#8c8c8c'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 1500; i++) { const v = 70 + r() * 130; c.fillStyle = `rgba(${v},${v},${v},0.35)`; const x = r() * W; const w = 40 + r() * 220; const y = Math.floor(r() * H); c.fillRect(x, y, w, 1); c.fillRect(x - W, y, w, 1); }
});
const weave = (n: number) => grain(`weave${n}`, [n, 2], (c, W, H) => {
  c.fillStyle = '#5a5a5a'; c.fillRect(0, 0, W, H); c.lineWidth = 9; c.strokeStyle = '#d0d0d0';
  for (let i = -W; i < W * 2; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + W, H); c.stroke(); } c.strokeStyle = '#9a9a9a';
  for (let i = -W; i < W * 2; i += 32) { c.beginPath(); c.moveTo(i + W, 0); c.lineTo(i, H); c.stroke(); }
}, [128, 128]);
const holes = (key: string, repeat: number, r: number) => {
  const t = canvasTexture(`mesh-${key}`, 64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#000'; for (const [x, y] of [[16, 16], [48, 16], [0, 48], [32, 48], [64, 48]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); return t;
};
const sleeve = (key: string, color: string) => mat(`sleeve${key}`, () => ({ color, roughness: 0.82, bumpMap: weave(46), bumpScale: 0.9 }));
const paint = (key: string, color: string, rough = 0.6) => mat(`paint${key}`, () => ({ color, roughness: rough, metalness: 0.08, bumpMap: powder(), bumpScale: 0.55 }));

export const M = {
  /** Dark powder-coated sheet, for power supplies and brackets. */
  get steel() { return paint('steel', '#30353c'); },
  get steelLight() { return paint('steelL', '#5b626c', 0.55); },
  get zinc() { return mat('zinc', () => ({ color: '#b4bac1', metalness: 0.85, roughness: 0.46, bumpMap: brushed(), bumpScale: 0.25 })); },
  get plastic() { return mat('plastic', { color: '#2b2f36', roughness: 0.5, metalness: 0 }); },
  get plasticSoft() { return mat('plasticS', { color: '#3b4048', roughness: 0.78 }); },
  get grey() { return mat('grey', { color: '#7d848e', roughness: 0.5, metalness: 0.05 }); },
  get alu() { return mat('alu', () => ({ color: '#d2d6db', metalness: 0.95, roughness: 0.36, bumpMap: brushed(), bumpScale: 0.35 })); },
  get aluDark() { return mat('aluD', () => ({ color: '#3f454e', metalness: 0.75, roughness: 0.4, bumpMap: brushed(), bumpScale: 0.45 })); },
  get gunmetal() { return mat('gun', { color: '#6d747e', metalness: 0.85, roughness: 0.38 }); },
  get fin() { return mat('fin', { color: '#e3e6ea', metalness: 0.92, roughness: 0.3, side: THREE.DoubleSide }); },
  get finDark() { return mat('finD', { color: '#3a3e45', metalness: 0.7, roughness: 0.45 }); },
  get nickel() { return mat('nickel', { color: '#e2e4e7', metalness: 1, roughness: 0.2 }); },
  get copper() { return mat('copper', { color: '#d98350', metalness: 1, roughness: 0.24 }); },
  get gold() { return mat('gold', { color: '#e5b84f', metalness: 1, roughness: 0.28 }); },
  get brass() { return mat('brass', { color: '#cfa143', metalness: 1, roughness: 0.32 }); },
  get blade() { return mat('blade', { color: '#424954', roughness: 0.38, metalness: 0.05, side: THREE.DoubleSide }); },
  get bladeLight() { return mat('bladeL', { color: '#c3cad4', roughness: 0.35, metalness: 0, side: THREE.DoubleSide }); },
  get rubber() { return mat('rubber', { color: '#1a1c20', roughness: 0.95 }); },
  get rubberBlue() { return mat('rubberB', { color: '#2f6fd0', roughness: 0.85 }); },
  get hose() { return sleeve('hose', '#2a2d34'); },
  get cable() { return sleeve('main', '#31353d'); },
  get cableWhite() { return sleeve('white', '#cfd4da'); },
  get cableGrey() { return mat('cableG', { color: '#c0312d', roughness: 0.5 }); },
  get cableThin() { return mat('cableT', { color: '#2c2f36', roughness: 0.6 }); },
  get cableLoose() { return sleeve('loose', '#e08a1e'); },
  get glass() { return mat('glass', { color: '#b8c4d4', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.1, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }, true); },
  get white() { return mat('white', { color: '#eef0f3', roughness: 0.45 }); },
  get blue() { return mat('blue', { color: '#2560c4', roughness: 0.5 }); },
  get fibre() { return mat('fibre', { color: '#1d5a3c', roughness: 0.5, metalness: 0.05 }); },
  get chip() { return mat('chip', { color: '#22252b', roughness: 0.42, metalness: 0.1 }); },
  get solder() { return mat('solder', { color: '#c9cdd3', metalness: 0.9, roughness: 0.35 }); },
  get ceramic() { return mat('ceramic', { color: '#a98a62', roughness: 0.55 }); },
  get usb() { return mat('usb', { color: '#2f6fae', roughness: 0.55 }); },
  get paste() { return mat('paste', { color: '#868c95', roughness: 0.42, metalness: 0.15 }); },
  get film() { return mat('film', { color: '#58b4ff', roughness: 0.15, transparent: true, opacity: 0.55 }, true); },
  get diffuser() { return mat('diffuser', { color: '#dfe5ee', roughness: 0.35, transparent: true, opacity: 0.92 }); },
  get mesh() { return mat('mesh', () => ({ color: '#24272c', metalness: 0.4, roughness: 0.55, alphaMap: holes('fine', 10, 11), alphaTest: 0.5, side: THREE.DoubleSide })); },
  get honeycomb() { return mat('honey', () => ({ color: '#24272c', metalness: 0.4, roughness: 0.55, alphaMap: holes('honey', 7, 13), alphaTest: 0.5, side: THREE.DoubleSide })); },
};

/** Paint of each case. The mid tower is white inside and out, so that every dark part stands out against it. */
const FINISH: Record<string, { shell: string; tray: string; trim: string; mesh: string }> = {
  'frame-mid': { shell: '#c9ced4', tray: '#b7bec6', trim: '#d6dadf', mesh: '#ccd1d7' },
  'frame-micro': { shell: '#34393f', tray: '#8b939c', trim: '#25282d', mesh: '#2c3036' },
  'frame-mini': { shell: '#5a7d8c', tray: '#c3cbd1', trim: '#3f5d6a', mesh: '#4d6f7e' },
};
export function caseFinish(id: string) {
  const f = FINISH[id] ?? FINISH['frame-mid']; const k = FINISH[id] ? id : 'frame-mid';
  return {
    shell: paint(`shell-${k}`, f.shell, 0.55), tray: paint(`tray-${k}`, f.tray, 0.62), trim: paint(`trim-${k}`, f.trim, 0.45),
    mesh: mat(`cmesh-${k}`, () => ({ color: f.mesh, metalness: 0.15, roughness: 0.55, alphaMap: holes('case', 12, 11.5), alphaTest: 0.5, side: THREE.DoubleSide })),
    filter: mat('filter', () => ({ color: '#1a1c20', roughness: 0.9, alphaMap: holes('filter', 26, 10), alphaTest: 0.5, side: THREE.DoubleSide })),
  };
}
/** Sheet metal that X-ray view makes transparent. */
export const shellMaterials = (id?: string): THREE.Material[] => { const f = caseFinish(id ?? 'frame-mid'); return [M.steel, M.steelLight, M.zinc, f.shell, f.tray, f.trim, f.mesh, f.filter]; };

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

const FONT = '"Manrope Variable", Manrope, system-ui, sans-serif';

export interface PcbArt {
  base: string; pour: string; trace: string; ink: string;
  silk: { x: number; y: number; t: string; s?: number; r?: number }[];
  /** Outlines printed around parts. Each also gets a soft shadow, because the part sits on the board there. */
  frames?: [number, number, number, number][];
  /** Bundles of parallel traces between two points. */
  buses?: { from: [number, number]; to: [number, number]; n: number; gap?: number }[];
}
/** Printed circuit board: ground pour, signal bundles, vias, contact shadows and silkscreen. */
export function pcbTexture(key: string, w: number, h: number, art: PcbArt) {
  const k = 520;
  return canvasTexture(`pcb${key}`, Math.round(w * k), Math.round(h * k), (c, W, H) => {
    const r = rng(Math.round(w * 1000 + h * 77 + key.length * 991)); const X = (x: number) => (x + w / 2) * k; const Y = (y: number) => (h / 2 - y) * k;
    c.fillStyle = art.base; c.fillRect(0, 0, W, H);
    // Copper areas under the solder mask show as slightly lighter panels with 45 degree corners.
    c.fillStyle = art.pour;
    for (let i = 0; i < 26; i++) {
      const x = r() * W; const y = r() * H; const a = 60 + r() * 260; const b = 50 + r() * 200; const q = 18 + r() * 26; c.globalAlpha = 0.35 + r() * 0.4;
      c.beginPath(); c.moveTo(x + q, y); c.lineTo(x + a, y); c.lineTo(x + a, y + b - q); c.lineTo(x + a - q, y + b); c.lineTo(x, y + b); c.lineTo(x, y + q); c.closePath(); c.fill();
    }
    c.globalAlpha = 1; c.strokeStyle = art.trace; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 70; i++) {
      let x = r() * W; let y = r() * H; const n = 3 + Math.floor(r() * 6); const dir = r() > 0.5; const len = 50 + r() * 200; const d = (r() > 0.5 ? 1 : -1) * 34;
      c.lineWidth = 1.8; c.globalAlpha = 0.8;
      for (let j = 0; j < n; j++) { const ox = dir ? 0 : j * 6.5; const oy = dir ? j * 6.5 : 0; c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + (dir ? len : 0), y + oy + (dir ? 0 : len)); c.lineTo(x + ox + (dir ? len + 34 : d), y + oy + (dir ? d : len + 34)); c.stroke(); }
      x += len; y += len;
    }
    for (const b of art.buses ?? []) {
      const [x1, y1, x2, y2] = [X(b.from[0]), Y(b.from[1]), X(b.to[0]), Y(b.to[1])]; const gap = (b.gap ?? 0.014) * k; const flat = Math.abs(x2 - x1) > Math.abs(y2 - y1); c.lineWidth = 2.1; c.globalAlpha = 0.95;
      for (let j = 0; j < b.n; j++) {
        const o = (j - (b.n - 1) / 2) * gap; const bend = Math.min(Math.abs(x2 - x1), Math.abs(y2 - y1)); const sx = Math.sign(x2 - x1); const sy = Math.sign(y2 - y1); c.beginPath();
        // Matched lengths: short lines take a small detour.
        const wig = j % 4 === 1;
        if (flat) { c.moveTo(x1, y1 + o); const m = x1 + (x2 - x1 - sx * bend) * 0.5; if (wig) for (let q = 0; q < 4; q++) { c.lineTo(m + sx * (q * 9 - 26), y1 + o + (q % 2 ? gap * 0.45 : -gap * 0.45)); } c.lineTo(m, y1 + o); c.lineTo(m + sx * bend, y2 + o); c.lineTo(x2, y2 + o); }
        else { c.moveTo(x1 + o, y1); const m = y1 + (y2 - y1 - sy * bend) * 0.5; if (wig) for (let q = 0; q < 4; q++) { c.lineTo(x1 + o + (q % 2 ? gap * 0.45 : -gap * 0.45), m + sy * (q * 9 - 26)); } c.lineTo(x1 + o, m); c.lineTo(x2 + o, m + sy * bend); c.lineTo(x2 + o, y2); }
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 420; i++) { const x = r() * W; const y = r() * H; c.fillStyle = r() > 0.4 ? art.trace : '#a8893f'; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); c.fillStyle = art.base; c.beginPath(); c.arc(x, y, 1.1, 0, 7); c.fill(); }
    for (const [x, y, a, b] of art.frames ?? []) {
      c.save(); c.shadowColor = 'rgba(0,0,0,0.75)'; c.shadowBlur = 26; c.fillStyle = art.base; c.fillRect(X(x - a / 2) + 5, Y(y + b / 2) + 5, a * k - 10, b * k - 10); c.restore();
      c.strokeStyle = art.ink; c.globalAlpha = 0.75; c.lineWidth = 2.4; c.strokeRect(X(x - a / 2) - 5, Y(y + b / 2) - 5, a * k + 10, b * k + 10); c.globalAlpha = 1;
    }
    c.fillStyle = art.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const s of art.silk) { c.save(); c.translate(X(s.x), Y(s.y)); if (s.r) c.rotate(s.r); c.font = `700 ${(s.s ?? 0.05) * k}px ${FONT}`; c.fillText(s.t, 0, 0); c.restore(); }
    // Reference designators beside the small parts.
    c.globalAlpha = 0.6; c.font = `600 9px ${FONT}`; for (let i = 0; i < 90; i++) c.fillText(`${'RCLQU'[Math.floor(r() * 5)]}${100 + Math.floor(r() * 800)}`, r() * W, r() * H); c.globalAlpha = 1;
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
  c.fillStyle = '#24272d'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { c.fillStyle = '#050608'; c.beginPath(); c.roundRect(i * 24 + 3, j * 24 + 3, 18, 18, (i + j) % 2 ? 2 : 6); c.fill(); c.fillStyle = '#d9ad4e'; c.fillRect(i * 24 + 9, j * 24 + 9, 6, 6); }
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
