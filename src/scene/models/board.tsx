'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Motherboard } from '@/sim/types';
import { M, box, canvasTexture, cyl, emissive, finned, geo, labelMat, labelTexture, mat, outline, pcbTexture, pinMat, plane, plate, rect } from '../gfx';
import { boardLayout, type V3 } from '../layout';
import { Socket } from './cpu';
import { Port } from './gpu';
import { DimmSlot } from './memory';
import { Bake, B, C, Hinge, Many, Screw, Slide, X } from './primitives';

/** Solder mask, ground pour, trace and ink of each family. */
const MASK: Record<string, { base: string; pour: string; trace: string; ink: string }> = {
  aurora: { base: '#1c3142', pour: '#254056', trace: '#38607e', ink: '#e8eef5' }, summit: { base: '#145040', pour: '#1a6350', trace: '#2a8369', ink: '#eaf5ee' }, nova: { base: '#d5dae0', pour: '#c6ccd4', trace: '#aab3be', ink: '#2b323c' },
};
const DEBUG = ['CPU', 'DRAM', 'VGA', 'BOOT'] as const;
const LED = { CPU: '#ff453a', DRAM: '#ffb340', VGA: '#ffffff', BOOT: '#34c759' };

export interface BoardState {
  socketOpen?: boolean; hasCpu?: boolean; dimmLoose?: string[]; dimmFilled?: string[]; m2Heatsink?: boolean; battery?: boolean; standby?: boolean; led?: 'CPU' | 'DRAM' | 'VGA' | 'BOOT' | null; code?: string | null;
  /** Screws in the mounting holes: all, none, or the numbers of those that are tight. */
  screws?: boolean | number[];
  /** Latch at the end of the graphics slot. */
  latchOpen?: boolean;
}

/** Connector on the board: a shroud with pins at its base, so an empty socket reads as empty. */
function Header({ s, p, c, r, m = M.plastic, clip }: { s: V3; p: V3; c: number; r: number; m?: THREE.Material; clip?: 'x' | 'y' }) {
  const [w, h, d] = s; const t = 0.012;
  return (
    <group position={p}>
      <X g={plate(`hd${s.join()}`, rect(0, 0, w, h), [rect(0, 0, w - t * 2, h - t * 2)], d, 0.002)} m={m} p={[0, 0, d / 2]} />
      <X g={plane(w - t * 2, h - t * 2)} m={pinMat(c, r)} p={[0, 0, d * 0.62]} shadow={false} />
      {clip && <B s={clip === 'x' ? [0.012, 0.06, 0.03] : [0.06, 0.012, 0.03]} p={clip === 'x' ? [w / 2 + 0.006, 0, d * 0.7] : [0, h / 2 + 0.006, d * 0.7]} m={m} />}
    </group>
  );
}
/** Bare pins, two rows, with one missing pin as the key. */
const Pins = ({ p, c, r, skip }: { p: V3; c: number; r: number; skip: number }) => (
  <group position={p}>
    <B s={[c * 0.0254 + 0.006, r * 0.0254 + 0.006, 0.016]} p={[0, 0, 0.008]} m={M.plastic} />
    <Many g={box(0.0064, 0.0064, 0.06)} m={M.gold} at={Array.from({ length: c * r }, (_, i): V3 => [(i % c - (c - 1) / 2) * 0.0254, (Math.floor(i / c) - (r - 1) / 2) * 0.0254, 0.034]).filter((_, i) => i !== skip)} shadow={false} />
  </group>
);

export function BoardModel({ part, state = {}, explode: e = 0 }: { part: Motherboard; state?: BoardState; explode?: number }) {
  const l = boardLayout(part); const R = l.w / 2; const T = l.h / 2; const Lx = -R; const [sx, sy] = l.socket;
  const fam = part.id.split('-')[0]; const mask = MASK[fam] ?? MASK.aurora; const itx = part.form === 'ITX'; const atx = part.form === 'ATX';
  const sink = fam === 'nova' ? M.alu : fam === 'summit' ? mat('sinkS', { color: '#a7afb9', metalness: 0.85, roughness: 0.34 }) : mat('sinkA', { color: '#5a6675', metalness: 0.8, roughness: 0.36 });
  const h = l.headers; const names: Record<string, string> = { dimm1: 'A1', dimm2: 'A2', dimm3: 'B1', dimm4: 'B2' }; const debug = part.profile.debug !== 'none';
  const tex = useMemo(() => labelMat(`board${part.id}`, () => {
    const mem = Object.values(l.dimms) as [number, number][]; const mid = mem.reduce((a, d) => a + d[0], 0) / mem.length;
    return pcbTexture(part.id, l.w, l.h, {
      ...mask,
      buses: [{ from: [sx + 0.26, sy], to: [mid, sy], n: 34, gap: 0.021 }, { from: [sx, sy - 0.3], to: [l.pcie[0][0], l.pcie[0][1] + 0.05], n: 32, gap: 0.017 }, ...(itx ? [] : [{ from: [sx + 0.28, sy - 0.26] as [number, number], to: [l.chipset[0], l.chipset[1] + 0.26] as [number, number], n: 10 }, { from: [l.chipset[0] + 0.2, l.chipset[1]] as [number, number], to: [h.sataData1![0], h.sataData1![1]] as [number, number], n: 8 }])],
      frames: [[sx, sy, 0.6, 0.68], ...mem.map((d): [number, number, number, number] => [d[0], d[1], 0.08, 1.5]), ...l.pcie.map((q): [number, number, number, number] => [q[0], q[1], 0.98, 0.1]), ...l.m2.map((q): [number, number, number, number] => [q[0], q[1], 0.96, 0.25]), [l.battery[0], l.battery[1], 0.25, 0.25], ...(itx ? [] : [[l.chipset[0], l.chipset[1], 0.62, 0.56] as [number, number, number, number]]), [h.atx24![0], h.atx24![1], 0.11, 0.54], [h.eps1![0], h.eps1![1], 0.2, 0.11]],
      silk: [
        ...Object.entries(l.dimms).map(([k, d]) => ({ x: d![0], y: d![1] - 0.81, t: names[k], s: 0.05 })),
        { x: h.atx24![0] - 0.1, y: h.atx24![1], t: 'ATX_PWR', s: 0.036, r: -Math.PI / 2 }, { x: h.eps1![0], y: h.eps1![1] - 0.09, t: 'CPU_PWR1', s: 0.034 }, { x: h.cpuFan![0], y: h.cpuFan![1] - 0.055, t: 'CPU_FAN', s: 0.028 }, { x: h.pump![0], y: h.pump![1] - 0.055, t: 'AIO_PUMP', s: 0.026 },
        ...(itx ? [] : [{ x: h.fpPower![0] - 0.06, y: h.fpPower![1] + 0.075, t: 'F_PANEL', s: 0.034 }, { x: h.hdAudio![0], y: h.hdAudio![1] + 0.07, t: 'HD_AUDIO', s: 0.032 }, { x: Lx + 0.62, y: -T + 0.1, t: 'USB_1', s: 0.026 }, { x: Lx + 0.84, y: -T + 0.1, t: 'USB_2', s: 0.026 }, { x: h.fanFront1![0] - 0.1, y: h.fanFront1![1], t: 'SYS_FAN1', s: 0.026, r: -Math.PI / 2 }, { x: h.fanRear![0], y: h.fanRear![1] - 0.05, t: 'SYS_FAN3', s: 0.026 }]),
        { x: l.pcie[0][0] - 0.24, y: l.pcie[0][1] - 0.085, t: `PCIEX16_1   PCIe ${part.pcie[0].gen}.0`, s: 0.034 }, { x: h.sataData1![0] - 0.13, y: h.sataData1![1], t: 'SATA 1-2', s: 0.026, r: -Math.PI / 2 },
        ...(debug ? DEBUG.map((t, i) => ({ x: l.leds[0] - 0.075, y: l.leds[1] - i * 0.04, t, s: 0.028 })) : []), { x: l.battery[0], y: l.battery[1] - 0.15, t: 'CR2032', s: 0.026 }, ...(atx ? [{ x: Lx + 1.0, y: l.pcie[0][1] - 0.32, t: part.name, s: 0.075 }] : []),
      ],
    });
  }, 0.1, 0.42), [part.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const code = part.profile.debug === 'leds+code' && state.code;
  const caps = useMemo<[V3, V3][]>(() => [...Array.from({ length: 6 }, (_, i): V3 => [sx - 0.26 + i * 0.105, sy - 0.47, 0.045]), ...(itx ? [] : Array.from({ length: 5 }, (_, i): V3 => [Lx + 0.12 + i * 0.09, -T + 0.24, 0.045]))].map((p) => [p, [Math.PI / 2, 0, 0]]), [sx, sy, Lx, T, itx]);
  const screws = state.screws === true ? l.holes.map((_, i) => i) : state.screws || [];
  return (
    <group>
      <Bake id={`board${part.id}`}>
        <X g={plate(`pcb${part.id}`, outline(l.w, l.h, 0.03), l.holes.map((c) => ({ c, r: 0.021 })), 0.016)} m={mat(`edge${fam}`, { color: mask.base, roughness: 0.5 })} p={[0, 0, -0.009]} />
        <X g={plane(l.w - 0.004, l.h - 0.004)} m={tex} p={[0, 0, 0.0005]} shadow={false} />
        <Many g={geo('ring', () => new THREE.RingGeometry(0.022, 0.044, 20))} m={M.solder} at={l.holes.map((p): V3 => [p[0], p[1], 0.002])} shadow={false} />
        <Many g={geo('hole', () => new THREE.CircleGeometry(0.022, 18))} m={M.rubber} at={l.holes.map((p): V3 => [p[0], p[1], 0.0015])} shadow={false} />
        {/* Voltage regulator: chokes, power stages and capacitors around the socket. */}
        <Many g={box(0.075, 0.075, 0.055, 0.008)} m={M.gunmetal} at={[...Array.from({ length: 7 }, (_, i): V3 => [sx - 0.43, sy + 0.32 - i * 0.1, 0.028]), ...Array.from({ length: 4 }, (_, i): V3 => [sx - 0.22 + i * 0.105, sy + 0.45, 0.028])]} />
        <Many g={box(0.045, 0.05, 0.012)} m={M.chip} at={Array.from({ length: 7 }, (_, i): V3 => [sx - 0.52, sy + 0.32 - i * 0.1, 0.006])} shadow={false} />
        <Many g={cyl(0.03, 0.03, 0.09, 18)} m={M.plastic} at={caps} /><Many g={cyl(0.0285, 0.0285, 0.004, 18)} m={M.alu} at={caps.map(([p, r]) => [[p[0], p[1], 0.0915], r])} shadow={false} />
        <Many g={box(0.016, 0.009, 0.008)} m={M.ceramic} at={Array.from({ length: 64 }, (_, i): V3 => { const a = (i * 0.754877) % 1; const b = (i * 0.56984) % 1; return [Lx + 0.5 + a * (l.w - 0.75), -T + 0.18 + b * (l.h * 0.5), 0.004]; })} shadow={false} />
        {!itx && <><B s={[0.1, 0.1, 0.014]} p={[Lx + 0.36, -T + 0.36, 0.007]} m={M.chip} /><B s={[0.09, 0.09, 0.014]} p={[Lx + 0.34, l.pcie[0][1] + 0.3, 0.007]} m={M.chip} /><B s={[0.08, 0.055, 0.02]} p={[l.battery[0] + 0.2, l.battery[1] + 0.02, 0.01]} m={M.chip} /></>}
        {l.pcie.map((p, i) => (
          <group key={i} position={[p[0], p[1], 0]}>
            <X g={plate('pcieA', rect(-0.36, 0, 0.18, 0.076), [rect(-0.355, 0, 0.15, 0.02)], 0.11, 0.003)} m={M.plastic} p={[0, 0, 0.055]} /><X g={plate('pcieB', rect(0.1, 0, 0.72, 0.076), [rect(0.1, 0, 0.69, 0.02)], 0.11, 0.003)} m={M.plastic} p={[0, 0, 0.055]} />
            {i === 0 && <X g={plate('pcieS', rect(0, 0, 0.94, 0.09), [rect(0, 0, 0.918, 0.074)], 0.1, 0.002)} m={M.nickel} p={[0, 0, 0.05]} />}
            <Many g={box(0.005, 0.004, 0.06)} m={M.gold} at={Array.from({ length: 72 }, (_, k): V3 => [-0.42 + k * 0.0118, k % 2 ? 0.009 : -0.009, 0.075]).filter((q) => Math.abs(q[0] + 0.265) > 0.012)} shadow={false} />
          </group>
        ))}
        {l.m2.map((p, i) => <group key={i} position={[p[0], p[1], 0]}><B s={[0.07, 0.25, 0.045]} p={[-0.435, 0, 0.0225]} r={0.004} m={M.plastic} /><Many g={box(0.02, 0.005, 0.006)} m={M.gold} at={Array.from({ length: 20 }, (_, k): V3 => [-0.4, -0.095 + k * 0.01, 0.03])} shadow={false} /><C r={0.03} h={0.034} p={[0.41, 0, 0.017]} rot={[Math.PI / 2, 0, 0]} m={M.brass} seg={16} />{!itx && <C r={0.02} h={0.006} p={[0.2, 0, 0.003]} rot={[Math.PI / 2, 0, 0]} m={M.solder} seg={16} />}</group>)}
        {/* Rear connectors, and the painted cover above them. */}
        <group position={[Lx + 0.1, sy + (itx ? -0.02 : 0.02), 0]}>
          <X g={plate(`iocover${itx}`, outline(0.24, itx ? 1.1 : 1.36, 0.03), [], 0.4, 0.014)} m={fam === 'nova' ? M.white : M.plasticSoft} p={[0, 0, 0.2]} />
          <Port kind="HDMI" p={[-0.12, 0.05, 0.12]} /><Port kind="DP" p={[-0.12, -0.08, 0.12]} />
          {[0.44, 0.36, 0.28].map((y, k) => [0.12, 0.28].map((z) => <Port key={`${y}${z}`} kind={k === 0 ? 'USB2' : 'USB'} p={[-0.12, y, z]} />))}
          <Port kind="LAN" p={[-0.12, -0.25, 0.12]} /><Port kind="USBC" p={[-0.12, -0.25, 0.29]} />{[-0.4, -0.48].map((y, k) => [0.1, 0.2, 0.3].map((z, q) => <Port key={`${y}${z}`} kind="AUDIO" p={[-0.12, y, z]} ring={k ? [M.ceramic, M.plasticSoft, M.white][q] : [mat('jack0', { color: '#7dbb5a', roughness: 0.5 }), mat('jack1', { color: '#d9739d', roughness: 0.5 }), mat('jack2', { color: '#5aa2dd', roughness: 0.5 })][q]} />))}
        </group>
        <Header s={[0.1, 0.52, 0.12]} p={[h.atx24![0], h.atx24![1], 0]} c={2} r={12} clip="x" />
        <Header s={[0.19, 0.1, 0.12]} p={[h.eps1![0], h.eps1![1], 0]} c={4} r={2} clip="y" />{part.eps > 1 && h.eps2 && <Header s={[0.19, 0.1, 0.12]} p={[h.eps2[0], h.eps2[1], 0]} c={4} r={2} clip="y" />}
        {(['cpuFan', 'pump', 'fanTop', 'fanRear', 'fanFront1', 'fanFront2'] as const).map((k) => h[k] && <group key={k} position={[h[k]![0], h[k]![1], 0]}><B s={[0.106, 0.034, 0.03]} p={[0, 0, 0.015]} m={k === 'cpuFan' || k === 'pump' ? M.white : M.plasticSoft} /><B s={[0.066, 0.01, 0.075]} p={[-0.012, -0.018, 0.0375]} m={k === 'cpuFan' || k === 'pump' ? M.white : M.plasticSoft} /><Many g={box(0.0064, 0.0064, 0.06)} m={M.solder} at={[0, 1, 2, 3].map((i): V3 => [-0.038 + i * 0.0254, 0.002, 0.045])} shadow={false} /></group>)}
        {!itx && <><Pins p={[h.fpPower![0] - 0.06, h.fpPower![1], 0]} c={5} r={2} skip={4} /><Pins p={[h.hdAudio![0], h.hdAudio![1], 0]} c={5} r={2} skip={3} /><Pins p={[Lx + 0.62, -T + 0.06, 0]} c={5} r={2} skip={4} /><Pins p={[Lx + 0.84, -T + 0.06, 0]} c={5} r={2} skip={4} /></>}
        <Header s={[0.075, 0.24, 0.09]} p={[h.usb3![0], h.usb3![1], 0]} c={2} r={10} m={M.blue} />{part.usbC && <Header s={[0.06, 0.1, 0.08]} p={[h.usbC![0], h.usbC![1], 0]} c={2} r={6} m={M.gunmetal} />}
        {(['sataData1', 'sataData2'] as const).map((k) => <group key={k} position={[h[k]![0], h[k]![1], 0]}><B s={[0.09, 0.13, 0.06]} p={[0, 0, 0.03]} r={0.005} m={M.plastic} /><B s={[0.01, 0.09, 0.024]} p={[0.044, 0, 0.032]} m={M.rubber} /><B s={[0.012, 0.074, 0.007]} p={[0.043, 0, 0.032]} m={M.gold} /></group>)}
        <C r={0.115} h={0.03} p={[l.battery[0], l.battery[1], 0.015]} rot={[Math.PI / 2, 0, 0]} m={M.plastic} seg={36} />
        {debug && DEBUG.map((n, i) => <B key={n} s={[0.034, 0.02, 0.012]} p={[l.leds[0], l.leds[1] - i * 0.04, 0.006]} m={M.white} />)}
        {part.profile.debug === 'leds+code' && <B s={[0.17, 0.11, 0.05]} p={[l.leds[0] - 0.02, l.leds[1] + 0.13, 0.025]} r={0.006} m={M.plastic} />}
      </Bake>
      {screws.map((i) => l.holes[i] && <Screw key={i} p={[l.holes[i][0], l.holes[i][1], 0.012]} />)}
      <group position={[sx, sy, 0]}><Socket part={part} open={!!state.socketOpen} hasCpu={!!state.hasCpu} /></group>
      {Object.entries(l.dimms).map(([k, d]) => <group key={k} position={[d![0], d![1], 0]}><DimmSlot second={k === 'dimm2' || k === 'dimm4'} open={!!state.dimmLoose?.includes(k) || !!state.dimmFilled && !state.dimmFilled.includes(k)} /></group>)}
      {l.pcie.map((p, i) => <group key={i} position={[p[0], p[1], 0]}><Hinge at={[0.5, 0, 0.05]} axis="y" angle={i === 0 && state.latchOpen ? 0.5 : 0}><B s={[0.05, 0.1, 0.13]} p={[0.012, 0, 0.02]} r={0.01} m={M.white} /></Hinge></group>)}
      {state.m2Heatsink && <Slide to={[0, 0, e * 0.55]}><group position={[l.m2[0][0], l.m2[0][1], 0.1]}><Bake id={`m2hs${fam}`}><X g={finned(0.96, 0.26, 0.06, 7)} m={sink} /><Screw p={[0.43, 0, 0.032]} s={0.8} /><B s={[0.88, 0.22, 0.012]} p={[0, 0, -0.034]} m={mat('pad', { color: '#8fb0c9', roughness: 0.9 })} /></Bake></group></Slide>}
      <group position={[0, 0, e * 0.6]}>
        <Bake id={`sinks${part.id}`}>
          <X g={finned(0.24, itx ? 0.8 : 0.92, 0.3, itx ? 9 : 11)} m={sink} p={[Lx + 0.33, sy - 0.02, 0.22]} />
          {!itx && <><X g={finned(0.62, 0.15, 0.24, 10, 'y')} m={sink} p={[sx - 0.02, T - 0.22, 0.18]} /><C r={0.022} h={0.4} p={[Lx + 0.44, T - 0.3, 0.14]} rot={[0, 0, Math.PI / 4]} m={M.nickel} seg={12} /></>}
          {!itx && <group position={[l.chipset[0], l.chipset[1], 0.05]}><X g={plate(`csk${atx}`, outline(0.62, atx ? 0.56 : 0.44, 0.07, true), [], 0.08, 0.012)} m={sink} /><B s={[0.62, 0.012, 0.01]} p={[0, -0.13, 0.04]} m={M.plastic} /><X g={plane(0.44, 0.13)} m={labelMat(`cs${part.id}`, () => labelTexture(`cs${part.id}`, 512, 150, { bg: fam === 'nova' ? '#c9ced5' : fam === 'summit' ? '#a7afb9' : '#5a6675', fg: fam === 'aurora' ? '#f3f6fa' : '#1f2937', lines: [{ t: part.chipset, s: 0.7, y: 0.54, x: 0.5, a: 'center' }] }), 0.5, 0.42)} p={[0, 0.02, 0.0412]} shadow={false} /></group>}
        </Bake>
      </group>
      {state.battery !== false && <group position={[l.battery[0], l.battery[1], 0]}><C r={0.1} h={0.032} p={[0, 0, 0.034]} rot={[Math.PI / 2, 0, 0]} m={M.nickel} seg={36} /><X g={plane(0.12, 0.05)} m={labelMat('cmos', () => labelTexture('cmos', 256, 108, { bg: '#d9dce0', fg: '#5b6068', lines: [{ t: '+ 3 V', s: 0.7, y: 0.55, x: 0.5, a: 'center' }] }), 0.8, 0.3)} p={[0, 0, 0.0506]} shadow={false} /></group>}
      {debug && state.led && <B s={[0.036, 0.022, 0.018]} p={[l.leds[0], l.leds[1] - DEBUG.indexOf(state.led) * 0.04, 0.009]} m={emissive(LED[state.led], 5)} />}
      {debug && state.led && <pointLight position={[l.leds[0], l.leds[1] - 0.05, 0.14]} intensity={0.25} distance={0.9} color={LED[state.led]} />}
      {part.profile.standbyLed && <B s={[0.03, 0.03, 0.016]} p={[l.standby[0], l.standby[1], 0.008]} m={state.standby ? emissive('#34c759', 4) : M.white} />}
      {code && <mesh geometry={plane(0.14, 0.09)} material={mat(`seg${code}`, () => { const t = canvasTexture(`seg${code}`, 128, 80, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 80); c.fillStyle = '#ff5a4a'; c.font = '700 68px ui-monospace, monospace'; c.textAlign = 'center'; c.fillText(code, 64, 64); }); return { map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 1.5 }; })} position={[l.leds[0] - 0.02, l.leds[1] + 0.13, 0.0512]} />}
    </group>
  );
}
