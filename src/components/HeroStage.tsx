'use client';
import { useMemo, useRef } from 'react';
import { HERO_LABELS, HeroScene, type HeroProps } from '@/scene/HeroScene';
import { Stage } from '@/scene/Stage';
import type { View } from '@/scene/layout';
import { useLang } from '@/store/settings';

export type Phase = 'hero' | 'explore' | 'build' | 'mistake' | 'diagnose' | 'fit' | 'test' | 'ready';
/** On wide screens the computer sits right of the text. On narrow ones it fills the top half. */
const WIDE: Record<Phase, View> = {
  hero: { pos: [0.4, 3.9, 13.4], target: [-2.5, 2.25, 0] }, explore: { pos: [6.2, 5.2, 18.6], target: [-3.1, 2.2, 1.2] }, build: { pos: [2.4, 4.1, 12.4], target: [-2.3, 2.3, 0] },
  mistake: { pos: [0.1, 4.7, 7.4], target: [-2.35, 3.35, 0] }, diagnose: { pos: [-3.4, 3.6, 12.6], target: [-2.4, 2.25, 0] }, fit: { pos: [-0.8, 2.9, 12.2], target: [-2.35, 2.3, 0] },
  test: { pos: [3.6, 3.2, 12.6], target: [-2.1, 2.25, 0] }, ready: { pos: [1.4, 3.3, 12.2], target: [-2.4, 2.3, 0] },
};
const NARROW: Record<Phase, View> = {
  hero: { pos: [3, 4.4, 17.5], target: [0, 2.35, 0] }, explore: { pos: [10.5, 6.8, 21], target: [0.2, 2.3, 1.6] }, build: { pos: [4, 4.6, 17], target: [0, 2.35, 0] },
  mistake: { pos: [1.4, 4.4, 9.6], target: [-0.6, 3.3, 0] }, diagnose: { pos: [-1.4, 4, 17], target: [0, 2.35, 0] }, fit: { pos: [1.2, 3, 15], target: [0, 2.35, 0] },
  test: { pos: [5, 3.8, 17], target: [0, 2.35, 0] }, ready: { pos: [3.4, 3.8, 16.5], target: [0, 2.35, 0] },
};
const ORDER = Object.keys(WIDE) as Phase[];

export default function HeroStage({ phase, wide, onReady, ...p }: { phase: Phase; wide: boolean; onReady?: () => void } & Omit<HeroProps, 'tags'>) {
  const { x, l } = useLang(); const tags = useRef(new Map<string, HTMLElement>());
  const hook = (id: string) => (el: HTMLElement | null) => { if (el) tags.current.set(id, el); else tags.current.delete(id); };
  const view = useMemo(() => (wide ? WIDE : NARROW)[phase], [phase, wide]);
  return (
    <>
    <Stage className="absolute inset-0" view={view} viewKey={ORDER.indexOf(phase) + (wide ? 100 : 0)} controls={false} fov={30} onReady={onReady}
      fallback={<p className="absolute inset-0 grid place-items-center p-8 text-center text-muted">{x('This browser cannot show 3D. Every lesson and build still works in the 2D list view.', 'Pelayar ini tidak dapat memaparkan 3D. Setiap pelajaran dan binaan masih berfungsi dalam paparan senarai 2D.')}</p>}
      label={x('A desktop computer in 3D. It comes apart and goes back together as you scroll.', 'Komputer meja dalam 3D. Ia terlerai dan bercantum semula semasa anda menatal.')}>
      <HeroScene {...p} tags={tags} />
    </Stage>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden text-xs font-semibold max-lg:hidden">
      {HERO_LABELS.map((t) => <span key={t.id} ref={hook(t.id)} className="absolute left-0 top-0 whitespace-nowrap opacity-0 transition-opacity duration-300"><span className="flex -translate-y-1/2 items-center gap-2"><span className="h-px w-6 bg-muted" />{l(t.t)}</span></span>)}
      {p.clearance && [['gpu-mm', `${p.clearance.gpu} mm`], ['case-mm', `≤ ${p.clearance.limit} mm`]].map(([id, t]) => <span key={id} ref={hook(id)} className="absolute left-0 top-0"><span className="block -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-sm bg-panel px-2 py-1 tabular-nums">{t}</span></span>)}
    </div>
    </>
  );
}
