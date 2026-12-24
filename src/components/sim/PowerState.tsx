'use client';
import { useState } from 'react';
import { isLive, isOn } from '@/sim/build';
import { POWER_STATE, logLines, powerStateOf, type PowerState } from '@/sim/powerstate';
import { useLang } from '@/store/settings';
import { useWorkshop } from '@/store/workshop';
import { Mark } from '../ui';

const TONE: Record<PowerState, 'ok' | 'warn' | 'err' | 'info' | 'muted'> = { off: 'muted', standby: 'muted', starting: 'info', post: 'info', 'post-fail': 'err', firmware: 'info', 'boot-select': 'info', 'os-loading': 'info', setup: 'info', desktop: 'ok', throttling: 'warn', shutdown: 'err' };

/** What the computer is doing now, in words. */
export function PowerStateLabel({ hot }: { hot?: boolean }) {
  const s = useWorkshop(); const { x, l } = useLang(); const b = s.build;
  const st = powerStateOf(s, isLive(b) && isOn(b, 'atx24') && !b.hidden.includes('psu-dead'), hot);
  return <p className="flex shrink-0 gap-2 border-l border-line pl-3 font-semibold" data-testid="power-state" data-state={st}><Mark tone={st === 'boot-select' && s.report?.outcome === 'no-boot-device' ? 'err' : TONE[st]} /><span><span className="sr-only">{x('Power state: ', 'Keadaan kuasa: ')}</span>{l(POWER_STATE[st])}</span></p>;
}

/** The start-up events with their times, lights and beeps. */
export function DiagnosticLog() {
  const s = useWorkshop(); const { x, lang } = useLang(); const [copied, setCopied] = useState(false); if (!s.report) return null;
  const lines = logLines(s.report, s.step < 0 ? s.report.events.length - 1 : s.step, lang).join('\n');
  return (
    <details className="text-sm"><summary className="py-1 font-semibold">{x('Diagnostic log', 'Log diagnostik')}</summary>
      <pre className="scroll-thin mt-2 max-h-64 overflow-auto rounded-sm bg-surface p-3 text-xs leading-relaxed" tabIndex={0} data-testid="log">{lines}</pre>
      <button type="button" className="btn btn-sm mt-2" onClick={() => { void navigator.clipboard?.writeText(lines).then(() => setCopied(true), () => setCopied(false)); }}>{copied ? x('Copied', 'Disalin') : x('Copy the log', 'Salin log')}</button>
    </details>
  );
}
