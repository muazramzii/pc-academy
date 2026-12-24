'use client';
import { getPart } from '@/data/hardware';
import { BoardModel } from './board';
import { CaseModel } from './case';
import { CoolerModel } from './cooler';
import { CpuModel } from './cpu';
import { Fan, type Spin } from './fan';
import { GpuModel } from './gpu';
import { RamModel } from './memory';
import { KeyboardModel, MonitorModel, MouseModel, type ScreenKind } from './peripherals';
import { PsuModel } from './psu';
import { StorageModel } from './storage';

export { BoardModel, type BoardState } from './board';
export { CaseModel, type CaseState } from './case';
export { CoolerModel, Radiator } from './cooler';
export { Fan } from './fan';
export type { ScreenKind } from './peripherals';

/** Any part by catalogue id, in its installed orientation. */
export function PartModel({ id, spin = 0, explode = 0, film, on, screen, lines, lang, block, tight }: { id: string; spin?: Spin; explode?: number; film?: boolean; on?: boolean; screen?: ScreenKind; lines?: string[]; lang?: 'en' | 'ms'; block?: boolean; tight?: number[] }) {
  const p = getPart(id);
  switch (p.category) {
    case 'cpu': return <CpuModel part={p} explode={explode} />;
    case 'motherboard': return <BoardModel part={p} explode={explode} state={{ m2Heatsink: block, standby: on }} />;
    case 'ram': return <RamModel part={p} explode={explode} lit={!!on} />;
    case 'gpu': return <GpuModel part={p} spin={spin} explode={explode} lit={!!on} />;
    case 'storage': return <StorageModel part={p} explode={explode} />;
    case 'psu': return <PsuModel part={p} spin={spin} explode={explode} on={on} />;
    case 'cooler': return <CoolerModel part={p} spin={spin} explode={explode} film={film} block={block} tight={tight} />;
    case 'case': return <CaseModel part={p} explode={explode} state={{ panel: true }} />;
    case 'fan': return <Fan spin={spin} lit={!!on} />;
    case 'peripheral': return p.kind === 'monitor' ? <MonitorModel screen={screen} lines={lines} lang={lang} /> : p.kind === 'keyboard' ? <KeyboardModel /> : <MouseModel />;
  }
}
