'use client';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { availableCables } from '@/sim/assembly';
import type { BuildConfiguration, CableId } from '@/sim/types';
import { prefersReducedMotion } from '@/store/settings';
import { M, box, geo } from './gfx';
import { cablePath, cableTarget, type V3 } from './layout';

const STYLE: Partial<Record<CableId, { n: number; r: number; gap: number; plug: V3; soft?: boolean }>> = {
  atx24: { n: 6, r: 0.026, gap: 0.052, plug: [0.1, 0.52, 0.16] },
  eps1: { n: 4, r: 0.022, gap: 0.044, plug: [0.19, 0.1, 0.16] }, eps2: { n: 4, r: 0.022, gap: 0.044, plug: [0.19, 0.1, 0.16] },
  gpuPower: { n: 4, r: 0.022, gap: 0.044, plug: [0.2, 0.1, 0.16] },
  sataPower1: { n: 3, r: 0.016, gap: 0.03, plug: [0.24, 0.05, 0.12] }, sataPower2: { n: 3, r: 0.016, gap: 0.03, plug: [0.24, 0.05, 0.12] },
  sataData1: { n: 2, r: 0.02, gap: 0.03, plug: [0.09, 0.13, 0.1] }, sataData2: { n: 2, r: 0.02, gap: 0.03, plug: [0.09, 0.13, 0.1] },
  usb3: { n: 1, r: 0.05, gap: 0, plug: [0.07, 0.24, 0.12] }, usbC: { n: 1, r: 0.03, gap: 0, plug: [0.06, 0.1, 0.1] },
  ac: { n: 1, r: 0.05, gap: 0, plug: [0.2, 0.28, 0.24] }, display: { n: 1, r: 0.036, gap: 0, plug: [0.08, 0.16, 0.24] }, monitorPower: { n: 1, r: 0.04, gap: 0, plug: [0.16, 0.2, 0.16] },
};
const THIN = { n: 1, r: 0.014, gap: 0, plug: [0.09, 0.05, 0.09] as V3 };

/** Cables whose loose ends are worth showing when they are unplugged. */
const LOOSE: CableId[] = ['atx24', 'eps1', 'gpuPower', 'sataPower1', 'sataPower2', 'sataData1', 'sataData2', 'cpuFan', 'pump', 'fpPower', 'display', 'ac'];

function Cable({ b, id, onPick }: { b: BuildConfiguration; id: CableId; onPick: (id: CableId) => void }) {
  const state = b.cables[id] ?? 'off'; const attached = state !== 'off';
  const st = STYLE[id] ?? THIN;
  const [lift, setLift] = useState(0);
  useEffect(() => {
    if (!attached || prefersReducedMotion()) { setLift(0); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / 420); setLift(0.4 * (1 - k) ** 3); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [attached]);
  const { tubes, plug } = useMemo(() => {
    const pts = cablePath(b, id, attached, lift); const end = cableTarget(b, id);
    if (!pts || !end) return { tubes: [] as THREE.BufferGeometry[], plug: null };
    const wide = id === 'atx24' ? new THREE.Vector3(0, 1, 0) : Math.abs(end.normal.x) > 0.5 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const list = Array.from({ length: st.n }, (_, i) => {
      const off = (i - (st.n - 1) / 2) * st.gap;
      const curve = new THREE.CatmullRomCurve3(pts.map((p, j) => p.clone().addScaledVector(wide, off * (j === pts.length - 1 ? 1.25 : 1)).add(new THREE.Vector3(0, 0, Math.sin(i * 2.4 + j) * 0.006))), false, 'centripetal');
      return new THREE.TubeGeometry(curve, 48, st.r, 7);
    });
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), end.normal);
    return { tubes: list, plug: { pos: pts.at(-1)!, q } };
  }, [b, id, attached, lift, st]);
  useEffect(() => () => tubes.forEach((t) => t.dispose()), [tubes]);
  if (!plug) return null;
  const material = attached ? (id.startsWith('sataData') ? M.cableGrey : M.cable) : M.cableLoose;
  return (
    <group onClick={(e) => { if (e.delta > 5) return; e.stopPropagation(); onPick(id); }}>
      {tubes.map((g, i) => <mesh key={i} geometry={g} material={material} castShadow receiveShadow />)}
      <group position={plug.pos} quaternion={plug.q}>
        <mesh geometry={box(st.plug[0], st.plug[1], st.plug[2], 0.012)} material={state === 'wrong' ? M.grey : M.plastic} position={[0, 0, st.plug[2] / 2 - 0.02]} castShadow />
        {(id === 'atx24' || id === 'eps1' || id === 'gpuPower') && <mesh geometry={box(0.05, 0.018, 0.1, 0.004)} material={M.grey} position={id === 'atx24' ? [0.058, 0, 0.04] : [0, 0.058, 0.04]} rotation={id === 'atx24' ? [0, 0, Math.PI / 2] : [0, 0, 0]} />}
      </group>
    </group>
  );
}

export function Cables({ build, onPick, skip }: { build: BuildConfiguration; onPick: (id: CableId) => void; skip?: CableId[] }) {
  const ids = availableCables(build).filter((id) => !skip?.includes(id) && ((build.cables[id] ?? 'off') !== 'off' || LOOSE.includes(id)));
  return <>{ids.map((id) => <Cable key={id} b={build} id={id} onPick={onPick} />)}</>;
}

/** Invisible click areas over every connector, so sockets can be picked even when empty. */
export function ConnectorTargets({ build, onPick, onHover }: { build: BuildConfiguration; onPick: (id: CableId) => void; onHover: (id: CableId | null) => void }) {
  const hit = geo('hit', () => new THREE.SphereGeometry(0.16, 8, 6));
  return (
    <>
      {availableCables(build).filter((id) => !['fpReset', 'fpPowerLed', 'fpHddLed'].includes(id)).map((id) => {
        const t = cableTarget(build, id);
        return t && (
          <mesh key={id} geometry={hit} position={t.pos} scale={['atx24', 'eps1', 'gpuPower'].includes(id) ? 1.15 : 0.6}
            onClick={(e) => { if (e.delta > 5) return; e.stopPropagation(); onPick(id); }}
            onPointerOver={(e) => { e.stopPropagation(); onHover(id); }} onPointerOut={() => onHover(null)}>
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
}
