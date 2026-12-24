'use client';
import { useMemo } from 'react';
import { EMPTY_BENCH, HOME, cameraView, focusView } from '@/scene/layout';
import { Stage } from '@/scene/Stage';
import { Walk } from '@/scene/Walk';
import { WorkshopScene } from '@/scene/WorkshopScene';
import { useLang } from '@/store/settings';
import { useWorkshop, type Selection } from '@/store/workshop';
import { FlatView } from './FlatView';

export default function SceneMount({ hint, heat, walk, tray }: { hint?: Selection | null; heat?: { cpu: number; gpu: number }; walk?: boolean; tray?: string[] }) {
  const focus = useWorkshop((s) => s.focus); const holding = useWorkshop((s) => !!s.held); const { x } = useLang();
  const view = useMemo(() => { const b = useWorkshop.getState().build; return focus.view ? cameraView(b, focus.view) : focus.sel ? focusView(b, focus.sel, focus.place) : Object.keys(b.slots).length ? HOME : EMPTY_BENCH; }, [focus]);
  return (
    <Stage className="absolute inset-0" view={view} viewKey={focus.n} fallback={<FlatView hint={hint} />} minDistance={0.8} maxDistance={20} adapt room holding={holding}
      label={x('3D workbench with the computer you are building. The 2D list view offers the same actions as buttons.', 'Meja kerja 3D dengan komputer yang anda bina. Paparan senarai 2D menawarkan tindakan yang sama sebagai butang.')}
      onMissed={() => { const s = useWorkshop.getState(); if (!s.held) s.select(null, false); }}>
      <WorkshopScene hint={hint} heat={heat} tray={tray} />
      {walk && <Walk />}
    </Stage>
  );
}
