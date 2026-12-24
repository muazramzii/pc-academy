'use client';
import type { Storage } from '@/sim/types';
import { M, box, geo, labelMat, labelTexture, mat, outline, plane, plate, rect } from '../gfx';
import * as THREE from 'three';
import type { V3 } from '../layout';
import { Bake, B, C, Many, Screw, X } from './primitives';

export function StorageModel({ part, explode = 0 }: { part: Storage; explode?: number }) {
  if (part.form === 'M.2') {
    const nv = part.protocol === 'nvme';
    const lab = labelMat(`m2${part.id}`, () => labelTexture(`m2${part.id}`, 768, 220, { bg: nv ? '#1b222d' : '#eceef1', fg: nv ? '#eef2f7' : '#1a1c20', accent: nv ? '#3b82f6' : '#8f99a6', lines: [{ t: part.name.replace('Flint ', 'Flint  '), s: 0.24, y: 0.34 }, { t: nv ? `M.2 2280  PCIe ${part.pcieGen}.0 x4  NVMe` : 'M.2 2280  SATA 6 Gb/s', s: 0.14, y: 0.66, w: 500 }] }));
    // Contact edge on the left. NVMe drives have one notch (key M), this SATA drive has two (keys B and M).
    const n = (y: number): [number, number][] => [[-0.4, y - 0.008], [-0.365, y - 0.008], [-0.365, y + 0.008], [-0.4, y + 0.008]];
    const edge = plate(`m2b${nv}`, [[-0.4, 0.1], ...[...n(0.063)].reverse(), ...(nv ? [] : [...n(-0.06)].reverse()), [-0.4, -0.1], [-0.372, -0.11], [0.4, -0.11], [0.4, -0.035], [0.375, -0.02], [0.375, 0.02], [0.4, 0.035], [0.4, 0.11], [-0.372, 0.11]] as [number, number][], [], 0.009);
    return (
      <Bake id={`m2${part.id}`} off={explode > 0}>
        <X g={edge} m={mat(nv ? 'm2pcb' : 'm2pcbG', { color: nv ? '#121923' : '#1a6a45', roughness: 0.5 })} />
        <Many g={box(0.032, 0.0056, 0.011)} m={M.gold} at={Array.from({ length: 22 }, (_, i): V3 => [-0.383, -0.095 + i * 0.009, 0]).filter((p) => Math.abs(p[1] - 0.063) > 0.012 && (nv || Math.abs(p[1] + 0.06) > 0.012))} shadow={false} />
        <B s={[0.12, 0.12, 0.013]} p={[-0.22, 0, 0.011]} m={M.nickel} /><B s={[0.07, 0.1, 0.011]} p={[-0.1, 0.02, 0.01]} m={M.chip} />
        <Many g={box(0.16, 0.165, 0.013, 0.002)} m={M.chip} at={[[0.06, 0, 0.011], [0.25, 0, 0.011]]} />
        <Many g={box(0.014, 0.008, 0.007)} m={M.ceramic} at={Array.from({ length: 14 }, (_, i): V3 => [-0.33 + (i % 7) * 0.02, i < 7 ? -0.085 : 0.085, 0.008])} shadow={false} />
        <X g={plane(0.62, 0.19)} m={lab} p={[0.045, 0, 0.0195 + explode * 0.12]} shadow={false} />
      </Bake>
    );
  }
  if (part.form === '2.5') {
    const lab = labelMat('ssd25', () => labelTexture('ssd25', 512, 720, { bg: '#1c2430', fg: '#eef2f7', accent: '#3b82f6', lines: [{ t: 'Flint', s: 0.12, y: 0.16 }, { t: 'SATA SSD', s: 0.055, y: 0.27, w: 500 }, { t: '500 GB', s: 0.075, y: 0.76 }, { t: '6 Gb/s', s: 0.04, y: 0.84, w: 500 }] }));
    return (
      <Bake id="ssd25" off={explode > 0}>
        <B s={[0.7, 1, 0.03]} p={[0, 0, -0.02]} r={0.008} m={M.aluDark} />
        <B s={[0.56, 0.5, 0.012]} p={[0, -0.2, 0.004 + explode * 0.12]} m={M.fibre} />
        <Many g={box(0.14, 0.2, 0.014)} m={M.chip} at={[-0.16, 0, 0.16].map((x): V3 => [x, -0.16, 0.014 + explode * 0.12])} />
        <group position={[0, 0, explode * 0.32]}><X g={plate('ssdtop', outline(0.7, 1, 0.03), [], 0.034, 0.006)} m={M.aluDark} p={[0, 0, 0.018]} /><X g={plane(0.6, 0.86)} m={lab} p={[0, 0.02, 0.0358]} shadow={false} /></group>
        <B s={[0.22, 0.03, 0.03]} p={[-0.1, -0.5, 0]} m={M.plastic} /><B s={[0.12, 0.03, 0.03]} p={[0.17, -0.5, 0]} m={M.plastic} />
        <Many g={box(0.008, 0.034, 0.012)} m={M.gold} at={Array.from({ length: 22 }, (_, i): V3 => [-0.2 + i * 0.0195, -0.503, 0.004])} shadow={false} />
      </Bake>
    );
  }
  const lab = labelMat('hdd', () => labelTexture('hdd', 760, 520, { bg: '#eef0f3', fg: '#17191d', accent: '#b45309', lines: [{ t: 'Basalt', s: 0.17, y: 0.18 }, { t: 'Hard disk drive', s: 0.075, y: 0.33, w: 500 }, { t: '4 TB', s: 0.2, y: 0.58 }, { t: '5400 rpm  SATA 6 Gb/s  12 V 5 V', s: 0.055, y: 0.78, w: 500 }] }));
  return (
    <Bake id="hdd" off={explode > 0}>
      <B s={[1.47, 0.2, 1.02]} p={[0, -0.03, 0]} r={0.02} m={M.gunmetal} />
      <C r={0.46} h={0.012} p={[-0.2, 0.078, 0]} m={M.nickel} seg={64} /><C r={0.13} h={0.02} p={[-0.2, 0.084, 0]} m={M.alu} seg={32} />
      <B s={[0.62, 0.012, 0.05]} p={[0.28, 0.092, 0.2]} rot={[0, 0.6, 0]} m={M.alu} />
      <group position={[0, explode * 0.5, 0]}>
        <X g={plate('hddlid', outline(1.44, 1, 0.09), [], 0.05, 0.012)} m={M.alu} p={[0, 0.105, 0]} rot={[-Math.PI / 2, 0, 0]} />
        <X g={geo('hddring', () => new THREE.TorusGeometry(0.47, 0.012, 8, 64))} m={M.alu} p={[-0.2, 0.13, 0]} rot={[Math.PI / 2, 0, 0]} />
        <X g={plane(1.1, 0.75)} m={lab} p={[0.02, 0.1325, 0]} rot={[-Math.PI / 2, 0, 0]} shadow={false} />
        {[[0.66, 0.44], [-0.66, 0.44], [0.66, -0.44], [-0.66, -0.44], [0, 0.46], [0, -0.46]].map(([x, z]) => <Screw key={`${x}${z}`} p={[x, 0.136, z]} rot={[0, 0, 0]} s={0.8} />)}
      </group>
      <X g={plate('hddpcb', rect(0, 0, 1.2, 0.8), [{ c: [-0.12, 0], r: 0.22 }], 0.02)} m={M.fibre} p={[0, -0.14 - explode * 0.25, 0]} rot={[-Math.PI / 2, 0, 0]} />
      <Many g={box(0.14, 0.02, 0.14)} m={M.chip} at={[[0.3, -0.158 - explode * 0.25, 0.1], [0.3, -0.158 - explode * 0.25, -0.18], [-0.45, -0.158 - explode * 0.25, 0.2]]} />
      <B s={[0.05, 0.06, 0.26]} p={[-0.73, -0.06, 0.12]} m={M.plastic} /><B s={[0.05, 0.06, 0.14]} p={[-0.73, -0.06, -0.3]} m={M.plastic} />
    </Bake>
  );
}
