'use client';
import { useEffect, useState } from 'react';
import { getPart } from '@/data/hardware';
import { FRONT_PINS } from '@/sim/assembly';
import { taskDone, type RunState, type Task, isNeeded } from '@/sim/guide';
import { cableChoices, slotChoices } from '@/sim/observe';
import { useLang } from '@/store/settings';
import { isSettled, useWorkshop } from '@/store/workshop';
import { Mark } from '../ui';
import { specLine } from './Inventory';
import { Choices, FrontPanelHeader } from './Panels';
import { PowerButton } from './Simulator';
import { CableBoard, InspectTool, PasteTool, ScrewPad } from './Tools';

export function useRunState(): RunState {
  const s = useWorkshop();
  return { outcome: isSettled(s) ? s.report!.outcome : null, goodBoots: s.goodBoots, settled: isSettled(s), running: s.running, looking: s.selected };
}

/** Answer buttons. A wrong choice explains itself and can be tried again. */
export function Ask({ task, onRight, onWrong }: { task: Task; onRight: () => void; onWrong?: () => void }) {
  const { x, l } = useLang(); const options = task.ask!; const many = options.filter((o) => o.ok).length > 1;
  const [picked, setPicked] = useState<number[]>([]); const [last, setLast] = useState<number | null>(null);
  const choose = (i: number) => {
    setLast(i); if (picked.includes(i)) return;
    const next = [...picked, i]; setPicked(next);
    if (!options[i].ok) { onWrong?.(); return; }
    if (options.every((o, j) => !o.ok || next.includes(j))) onRight();
  };
  return (
    <div className="space-y-1.5">
      {many && <p className="text-sm text-muted">{x('Choose all that apply.', 'Pilih semua yang berkenaan.')}</p>}
      {options.map((o, i) => <button key={i} type="button" data-option={o.ok ? 'right' : 'wrong'} aria-pressed={picked.includes(i)} onClick={() => choose(i)} className="btn w-full justify-between text-left aria-pressed:bg-raised aria-pressed:text-text"><span>{l(o.t)}</span>{picked.includes(i) && <Mark tone={o.ok ? 'ok' : 'err'} className="mt-0" />}</button>)}
      <p className="min-h-5 text-sm" aria-live="polite">{last !== null && l(options[last].why)}</p>
    </div>
  );
}

/** Whether the motherboard part of a task happens on the bench or in the case. */
export const placeOf = (t: Task) => t.solve?.flatMap((a) => (a.type === 'install' && a.place ? [a.place] : a.type === 'mount' ? ['case' as const] : []))[0] ?? (useWorkshop.getState().build.boardInCase ? 'case' : 'bench');

/** Controls for the task the user is on. */
function Controls({ task, onAnswer }: { task: Task; onAnswer: (id: string) => void }) {
  const s = useWorkshop(); const { x, l } = useLang(); const b = s.build;
  if (task.ask) return <Ask key={task.id} task={task} onRight={() => onAnswer(task.id)} />;
  if (task.power) return s.running ? <PowerButton wide /> : <div className="space-y-2"><PowerButton wide />{b.slots.psu && !b.psuSwitch && <button type="button" className="btn w-full" onClick={() => s.act({ type: 'psuSwitch', on: true })}>{x('Switch the power supply on', 'Hidupkan suis bekalan kuasa')}</button>}</div>;
  if (task.tool === 'inspect') return <InspectTool onDone={() => onAnswer(task.id)} />;
  if (task.tool === 'cables') return <><CableBoard />{task.button && <button type="button" className="btn w-full" data-act="do" onClick={() => { for (const a of task.solve ?? []) if (isNeeded(useWorkshop.getState().build, a) && !s.act(a).ok) break; }}>{l(task.button)}</button>}</>;
  if (task.tool === 'paste') return <PasteTool />;
  if (task.tool === 'screws' && task.at?.slot) return <><ScrewPad slot={task.at.slot} /><Choices list={slotChoices(b, task.at.slot).filter((c) => c.action.type === 'secure' || (c.action.type === 'unsecure' && b.unevenPressure)).map((c) => ({ ...c, primary: false, label: c.action.type === 'secure' ? { en: 'Fasten them all for me', ms: 'Ketatkan semuanya untuk saya' } : c.label }))} /></>;
  if (task.button) return <button type="button" className="btn btn-primary w-full" data-act="do" onClick={() => { for (const a of task.solve ?? []) if (isNeeded(useWorkshop.getState().build, a) && !s.act(a).ok) break; }}>{l(task.button)}</button>;
  if (task.part && !(task.at?.slot && b.slots[task.at.slot])) {
    const held = s.held?.id === task.part; const p = getPart(task.part);
    return held
      ? <p className="text-sm">{x('In your hand. Rotate it until it lines up with the green outline, then drag it there or use the buttons under the 3D view.', 'Dalam tangan anda. Putar sehingga sejajar dengan garis hijau, kemudian seret atau guna butang di bawah paparan 3D.')}</p>
      : <button type="button" className="btn btn-primary w-full" data-take={task.part} onClick={() => s.pickUp(task.part!)}>{x('Pick up', 'Ambil')} {p.name}<span className="sr-only">, {specLine(p)}</span></button>;
  }
  if (task.at?.cable) return task.at.cable in FRONT_PINS ? <FrontPanelHeader key={task.at.cable} /> : <Choices list={cableChoices(b, task.at.cable).filter((c) => c.action.type === 'connect' || c.action.type === 'displayCable')} />;
  if (task.at?.slot) {
    const kinds = new Set((task.solve ?? []).map((a) => a.type)); if (kinds.has('install') && b.slots[task.at.slot]) kinds.add('mount');
    return <Choices list={slotChoices(b, task.at.slot).filter((c) => kinds.has(c.action.type) && !c.danger)} />;
  }
  return null;
}

/**
 * The checklist for a stage. The first unfinished task opens by itself; done tasks collapse to one line.
 * `answered` holds tasks that cannot be read from the build, such as questions.
 */
export function TaskList({ tasks, answered, onAnswer, assist = true }: { tasks: Task[]; answered: string[]; onAnswer: (id: string) => void; assist?: boolean }) {
  const s = useWorkshop(); const { x, l } = useLang(); const run = useRunState();
  const done = tasks.map((t) => taskDone(t, s.build, run, answered)); const now = done.indexOf(false); const task = tasks[now];
  const sticky = tasks.filter((t, i) => done[i] && (t.sticky || t.power) && !answered.includes(t.id)).map((t) => t.id).join();
  useEffect(() => { if (sticky) sticky.split(',').forEach(onAnswer); }, [sticky]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (task?.at) useWorkshop.getState().look(task.at, placeOf(task)); else if (task?.power) useWorkshop.getState().look(null); }, [task?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ol className="space-y-1" data-testid="tasks">
      {tasks.map((t, i) => (
        <li key={t.id} data-task={t.id} data-done={done[i]} aria-current={i === now ? 'step' : undefined} className={i === now ? 'rounded-md bg-surface p-3.5' : 'px-3.5 py-1.5'}>
          <p className={`flex gap-2.5 ${i === now ? 'font-semibold' : done[i] ? 'text-muted' : 'text-sm text-muted'}`}><Mark tone={done[i] ? 'ok' : 'muted'} /><span>{l(t.label)}<span className="sr-only">{done[i] ? x(', done', ', selesai') : ''}</span></span></p>
          {i === now && (
            <div className="mt-2.5 space-y-3">
              {t.help && <p className="text-sm text-muted">{l(t.help)}</p>}
              <Controls task={t} onAnswer={onAnswer} />
              {assist && !t.ask && !t.power && !!t.solve?.length && !t.button && t.tool !== 'screws' && <button type="button" className="link text-sm" data-act="assist" onClick={() => { s.drop(); for (const a of t.solve!) if (isNeeded(useWorkshop.getState().build, a)) s.act(a); }}>{x('Do this step for me', 'Buat langkah ini untuk saya')}</button>}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
