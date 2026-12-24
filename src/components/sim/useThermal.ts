'use client';
import { useEffect, useRef, useState } from 'react';
import { setFan } from '@/lib/sound';
import { coldState, stepThermal } from '@/sim/thermal';
import type { BuildConfiguration, ThermalState, WorkloadId } from '@/sim/types';

export interface Sample { t: number; cpu: number; gpu: number; air: number }
export const TICK_MS = 200;

/**
 * Runs the thermal model while `on` is true. `speed` is simulated seconds per real second.
 * The model itself is deterministic. Only the clock lives here.
 */
export function useThermal(build: BuildConfiguration, workload: WorkloadId, on: boolean, speed: number, onStop?: (why: 'thermal' | 'psu') => void) {
  const [state, setState] = useState<ThermalState>(() => coldState(build)); const [samples, setSamples] = useState<Sample[]>([]);
  const cur = useRef(state); const clock = useRef(0); const stop = useRef(onStop); const args = useRef({ build, workload });
  useEffect(() => { stop.current = onStop; args.current = { build, workload }; });
  const reset = () => { cur.current = coldState(args.current.build); clock.current = 0; setState(cur.current); setSamples([]); };
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => {
      const dt = (TICK_MS / 1000) * speed; const { build: b, workload: w } = args.current;
      const n = stepThermal(b, w, cur.current, dt); cur.current = n; clock.current += dt;
      setState(n); setSamples((s) => [...s.slice(-239), { t: clock.current, cpu: n.cpuC, gpu: n.gpuC, air: n.caseC }]);
      setFan((n.caseFanRpm / 1500 + n.cpuFanRpm / 1900) / 2);
      if (n.shutdown) stop.current?.(n.shutdown);
    }, TICK_MS);
    return () => clearInterval(id);
  }, [on, speed]);
  return { state, samples, reset };
}
