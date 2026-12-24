'use client';
import type * as THREE from 'three';
import type { GPU } from '@/sim/types';
import { M, box, cyl, labelMat, labelTexture, mat, outline, pinMat, plane, plate } from '../gfx';
import type { V3 } from '../layout';
import { Fan, Glow, type Spin } from './fan';
import { Bake, B, C, Many, Screw, X, mm } from './primitives';

type Kind = 'DP' | 'HDMI' | 'USB' | 'USB2' | 'USBC' | 'LAN' | 'AUDIO';
const SIZE: Record<Kind, V3> = { DP: [0.03, 0.05, 0.16], HDMI: [0.03, 0.045, 0.14], USB: [0.03, 0.055, 0.13], USB2: [0.03, 0.055, 0.13], USBC: [0.03, 0.03, 0.09], LAN: [0.03, 0.12, 0.14], AUDIO: [0.03, 0.06, 0.06] };
/** Socket on the back of the computer, facing negative x. */
export function Port({ kind, p, ring }: { kind: Kind; p: V3; ring?: THREE.Material }) {
  const v = SIZE[kind];
  if (kind === 'AUDIO') return <group position={p}><C r={0.034} h={0.03} rot={[0, 0, Math.PI / 2]} m={ring ?? M.plasticSoft} seg={20} /><C r={0.018} h={0.034} rot={[0, 0, Math.PI / 2]} m={M.rubber} seg={16} /></group>;
  return (
    <group position={p}>
      <B s={[0.03, v[1] + 0.018, v[2] + 0.018]} m={M.nickel} r={0.004} /><B s={v} p={[-0.003, 0, 0]} m={M.rubber} />
      {/* The tongue inside the socket: blue marks USB 3, as on most boards. */}
      {kind !== 'LAN' && <B s={[0.032, v[1] * 0.3, v[2] * 0.72]} p={[-0.004, kind === 'USB' || kind === 'USB2' ? v[1] * 0.15 : 0, 0]} m={kind === 'USB' ? M.blue : kind === 'USB2' ? M.white : M.plasticSoft} />}
      {kind === 'LAN' && <Many g={box(0.032, 0.018, 0.02)} m={M.gold} at={[-1, 1].map((s): V3 => [-0.004, 0.045, s * 0.045])} shadow={false} />}
    </group>
  );
}

/** Colour of the shroud, backplate and trim of each card, so that they can be told apart at a glance. */
const LOOK: Record<string, { shroud: string; trim: string; back: string; ink: string; metal: number }> = {
  'vantage-g3': { shroud: '#2b3038', trim: '#5b6470', back: '#3a414b', ink: '#e6ebf2', metal: 0.05 }, 'vantage-g5': { shroud: '#dfe3e8', trim: '#2563c9', back: '#c4cad1', ink: '#1f2937', metal: 0.05 },
  'vantage-g7': { shroud: '#23282f', trim: '#c8894f', back: '#2f353e', ink: '#f0d9bd', metal: 0.3 }, 'vantage-g9': { shroud: '#3b424c', trim: '#aeb6c0', back: '#59616c', ink: '#f3f6fa', metal: 0.65 },
};

export function GpuModel({ part, spin = 0, explode: e = 0, lit = false }: { part: GPU; spin?: Spin; explode?: number; lit?: boolean }) {
  const L = mm(part.size.l); const W = mm(part.size.w); const T = mm(part.size.h);
  const fans = L < 2 ? 1 : L < 2.8 ? 2 : 3; const fd = Math.min(W * 0.84, (L - 0.2) / fans - 0.04); const fx = (i: number) => L / 2 + 0.02 + (i - (fans - 1) / 2) * (fd + 0.05);
  const look = LOOK[part.id] ?? LOOK['vantage-g5']; const shroud = mat(`gsh${part.id}`, { color: look.shroud, roughness: 0.42, metalness: look.metal }); const trim = mat(`gtr${part.id}`, { color: look.trim, roughness: 0.32, metalness: 0.55 }); const back = mat(`gbk${part.id}`, { color: look.back, roughness: 0.4, metalness: 0.7 });
  const pcb = mat('gpupcb', { color: '#11181f', roughness: 0.5 });
  const lab = (bg: string, k: string) => labelMat(`gpu${part.id}${k}`, () => labelTexture(`gpu${part.id}${k}`, 1024, 150, { bg, fg: look.ink, lines: [{ t: 'Vantage', s: 0.56, y: 0.52, x: 0.03 }, { t: part.name.split(' ')[1], s: 0.56, y: 0.52, x: 0.97, a: 'right', w: 500 }] }), 0.2, 0.42);
  const plug = L * 0.72; const strip = L > 2.2; const n8 = part.power.type === '8-pin' ? part.power.count : 0;
  return (
    <group>
      <group position={[0, e * 0.35, 0]}>
        <Bake id={`gback${part.id}`}>
          <X g={plate(`gbp${part.id}`, outline(L - 0.1, W - 0.12, 0.05, true), Array.from({ length: 6 }, (_, i) => ({ c: [L / 2 - 0.26, -0.3 + i * 0.12] as [number, number], r: 0.03 })), 0.022, 0.004)} m={back} p={[L / 2 + 0.03, 0.031, W / 2 + 0.05]} rot={[-Math.PI / 2, 0, 0]} />
          <X g={plane(Math.min(1.3, L * 0.5), 0.19)} m={lab(look.back, 'b')} p={[L * 0.46, 0.0428, W * 0.55]} rot={[-Math.PI / 2, 0, 0]} shadow={false} />
          {[[0.3, 0.2], [0.3, W - 0.12], [L - 0.5, 0.2], [L - 0.5, W - 0.12], [L * 0.42 - 0.22, W * 0.28], [L * 0.42 + 0.22, W * 0.28], [L * 0.42 - 0.22, W * 0.78], [L * 0.42 + 0.22, W * 0.78]].map(([x, z]) => <Screw key={`${x},${z}`} p={[x, 0.044, z]} rot={[0, 0, 0]} s={0.8} />)}
        </Bake>
      </group>
      <Bake id={`gcore${part.id}`}>
        <B s={[L - 0.16, 0.016, W - 0.1]} p={[L / 2, 0.008, W / 2 + 0.03]} m={pcb} />
        <B s={[0.17, 0.016, 0.1]} p={[0.595, 0.008, -0.015]} m={pcb} /><B s={[0.7, 0.016, 0.1]} p={[1.06, 0.008, -0.015]} m={pcb} />
        <B s={[0.05, 0.016, 0.06]} p={[1.44, 0.008, -0.01]} m={pcb} />
        <Many g={box(0.0062, 0.0185, 0.06)} m={M.gold} at={Array.from({ length: 78 }, (_, i): V3 => [0.52 + i * 0.0112, 0.008, -0.034]).filter((p) => p[0] < 0.675 || p[0] > 0.72)} shadow={false} />
        <B s={[0.44, 0.012, 0.44]} p={[L * 0.42, -0.006, W * 0.5]} m={M.fibre} /><B s={[0.28, 0.02, 0.28]} p={[L * 0.42, -0.018, W * 0.5]} m={mat('gpudie', { color: '#5876b4', metalness: 0.85, roughness: 0.14 })} />
        <Many g={box(0.13, 0.02, 0.11)} m={M.chip} at={[[-0.34, -0.24], [-0.34, 0.02], [-0.34, 0.28], [0.34, -0.24], [0.34, 0.02], [0.34, 0.28]].map(([x, z]): V3 => [L * 0.42 + x, -0.012, W * 0.48 + z])} />
        <Many g={box(0.075, 0.05, 0.075, 0.008)} m={M.grey} at={Array.from({ length: Math.min(8, 3 + fans * 2) }, (_, i): V3 => [L * 0.42 + 0.5, -0.025, 0.22 + i * 0.095]).filter((p) => p[2] < W - 0.05 && p[0] < L - 0.2)} />
        <X g={plate(`gbr${part.id}`, [[0, -T - 0.01], [W + 0.12, -T - 0.01], [W + 0.12, 0.05], [0, 0.05]], [], 0.016, 0.003)} m={M.zinc} p={[0, 0, -0.06]} rot={[0, -Math.PI / 2, 0]} />
        <B s={[0.13, 0.016, 0.2]} p={[0.05, 0.055, W + 0.03]} m={M.zinc} />
        <Port kind="HDMI" p={[-0.012, -0.08, 0.28]} />{[0.48, 0.68, 0.88].map((z) => <Port key={z} kind="DP" p={[-0.012, -0.08, z]} />)}
        <Many g={box(0.02, 0.022, 0.09)} m={M.rubber} at={T > 0.42 ? [0.28, 0.42, 0.56, 0.7, 0.84].flatMap((z) => [-T + 0.09, -T + 0.14].map((y): V3 => [-0.002, y, z])) : []} shadow={false} />
        {Array.from({ length: n8 }, (_, i) => <group key={i}><B s={[0.2, 0.1, 0.09]} p={[plug + i * 0.23 - (n8 - 1) * 0.115, -0.08, W - 0.02]} m={M.plastic} /><X g={plane(0.18, 0.084)} m={pinMat(4, 2)} p={[plug + i * 0.23 - (n8 - 1) * 0.115, -0.08, W + 0.0256]} shadow={false} /></group>)}
        {part.power.type === '12V-2x6' && <><B s={[0.24, 0.1, 0.09]} p={[plug, -0.08, W - 0.02]} m={M.plastic} /><X g={plane(0.2, 0.07)} m={pinMat(6, 2)} p={[plug, -0.08, W + 0.0256]} shadow={false} /><Many g={box(0.03, 0.02, 0.05)} m={M.gold} at={[-0.045, -0.015, 0.015, 0.045].map((x): V3 => [plug + x, -0.115, W + 0.004])} shadow={false} /></>}
      </Bake>
      <group position={[0, -e * 0.45, 0]}>
        <Bake id={`gsink${part.id}`}>
          <Many g={box(0.007, T - 0.2, W - 0.2)} m={M.alu} at={Array.from({ length: Math.round((L - 0.3) / 0.028) }, (_, i): V3 => [0.16 + i * 0.028, -T / 2 + 0.03, W / 2 + 0.03])} shadow={false} />
          {[0.26, 0.42, 0.58, 0.74].slice(0, fans + 1).map((z) => <C key={z} r={0.028} h={L - 0.36} p={[L / 2, -0.07, W * z]} rot={[0, 0, Math.PI / 2]} m={M.copper} seg={14} />)}
          <B s={[0.36, 0.03, 0.4]} p={[L * 0.42, -0.045, W * 0.5]} m={M.copper} />
        </Bake>
      </group>
      <group position={[0, -e * 0.95, 0]}>
        <Bake id={`gshroud${part.id}`}>
          <X g={plate(`gsh${part.id}`, outline(L - 0.06, W - 0.04, 0.09, true), Array.from({ length: fans }, (_, i) => ({ c: [(i - (fans - 1) / 2) * (fd + 0.05), 0] as [number, number], r: fd / 2 })), 0.1, 0.014)} m={shroud} p={[L / 2 + 0.02, -T + 0.09, W / 2 + 0.03]} rot={[Math.PI / 2, 0, 0]} />
          {Array.from({ length: fans }, (_, i) => <X key={i} g={plate(`gring${fd}`, Array.from({ length: 48 }, (_, k): [number, number] => [Math.cos(k / 24 * Math.PI) * (fd / 2 + 0.012), Math.sin(k / 24 * Math.PI) * (fd / 2 + 0.012)]), [{ c: [0, 0], r: fd / 2 - 0.008 }], 0.02, 0.004)} m={trim} p={[fx(i), -T + 0.036, W / 2 + 0.03]} rot={[Math.PI / 2, 0, 0]} />)}
          <X g={plate(`gside${part.id}`, [[0.06, -T / 2 + 0.1], [L - 0.16, -T / 2 + 0.1], [L - 0.04, -T / 2 + 0.18], [L - 0.04, T / 2 - 0.12], [L - 0.16, T / 2 - 0.06], [plug + 0.2, T / 2 - 0.06], [plug + 0.16, T / 2 - 0.16], [plug - 0.3, T / 2 - 0.16], [plug - 0.34, T / 2 - 0.06], [0.06, T / 2 - 0.06]], [], 0.026, 0.006)} m={shroud} p={[0.02, -T / 2, W + 0.004]} />
          <B s={[0.024, T - 0.14, W - 0.16]} p={[L - 0.02, -T / 2 + 0.01, W / 2 + 0.03]} r={0.01} m={shroud} />
          <B s={[L * 0.36, 0.022, 0.012]} p={[L * 0.25, -T + 0.15, W + 0.018]} r={0.004} m={trim} />
          <X g={plane(Math.min(1.25, L * 0.48), 0.15)} m={lab(look.shroud, 's')} p={[Math.min(1.25, L * 0.48) / 2 + 0.14, -T / 2 + 0.02, W + 0.0182]} shadow={false} />
        </Bake>
        {Array.from({ length: fans }, (_, i) => <group key={i} position={[fx(i), -T + 0.1, W / 2 + 0.03]} rotation={[Math.PI / 2, 0, 0]}><Fan size={fd} depth={0.13} brand="Vantage" note="12 V DC" spin={i % 2 ? -spin : spin} frame={false} count={11} /></group>)}
        {strip && <Glow g={box(L * 0.3, 0.026, 0.014, 0.005)} p={[L * 0.72, -T + 0.16, W + 0.018]} on={lit || spin > 0} />}
      </group>
      <Many g={cyl(0.02, 0.02, 0.012, 10)} m={M.nickel} at={[[0.05, 0.068, W + 0.05]]} shadow={false} />
    </group>
  );
}
