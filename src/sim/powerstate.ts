import type { BootReport, L } from './types';

const t = (en: string, ms: string): L => ({ en, ms });
export type PowerState = 'off' | 'standby' | 'starting' | 'post' | 'post-fail' | 'firmware' | 'boot-select' | 'os-loading' | 'setup' | 'desktop' | 'throttling' | 'shutdown';

export const POWER_STATE: Record<PowerState, L> = {
  off: t('Off', 'Mati'), standby: t('Standby', 'Siap sedia'), starting: t('Starting', 'Memulakan'), post: t('Self-test (POST)', 'Ujian kendiri (POST)'), 'post-fail': t('Self-test failed', 'Ujian kendiri gagal'),
  firmware: t('Firmware setup', 'Tetapan perisian tegar'), 'boot-select': t('Choosing a boot device', 'Memilih peranti but'), 'os-loading': t('Loading the system', 'Memuatkan sistem'), setup: t('Setup program', 'Program pemasangan'),
  desktop: t('Desktop', 'Desktop'), throttling: t('Slowed down by heat', 'Diperlahankan oleh haba'), shutdown: t('Protective shutdown', 'Penutupan perlindungan'),
};

/** One word for what the computer is doing now, from the same report that drives the lights and the monitor. */
export function powerStateOf(s: { report: BootReport | null; step: number; running: boolean; biosOpen: boolean }, standby: boolean, throttled = false): PowerState {
  const { report: r, step, running } = s;
  if (r?.outcome === 'thermal-shutdown' && !running && step >= r.events.length - 1) return 'shutdown';
  if (!running || !r || step < 0) return standby ? 'standby' : 'off';
  if (s.biosOpen) return 'firmware';
  if (throttled) return 'throttling';
  const settled = step >= r.events.length - 1;
  switch (r.events[step].state) {
    case 'STANDBY': case 'POWER_BUTTON': case 'POWER_VALIDATION': return 'starting';
    case 'DIAGNOSTIC_FAILURE': return 'post-fail';
    case 'CPU_INIT': case 'MEMORY_INIT': case 'GRAPHICS_INIT': case 'STORAGE_DETECT': case 'POST_COMPLETE': case 'BIOS_AVAILABLE': return r.events[step].ok || r.events[step].state === 'GRAPHICS_INIT' || r.events[step].state === 'STORAGE_DETECT' ? 'post' : 'post-fail';
    case 'BOOT_SEARCH': return 'boot-select';
    case 'OS_LOADING': return settled ? 'setup' : 'os-loading';
    case 'OPERATIONAL': return 'desktop';
    case 'THERMAL_PROTECTION': return 'shutdown';
    default: return 'off';
  }
}

/** The start-up events as plain lines, one per event, for reading or copying. */
export function logLines(r: BootReport, upto: number, lang: 'en' | 'ms'): string[] {
  return r.events.slice(0, upto + 1).map((e) => {
    const extra = [e.led && `LED ${e.led}`, e.code && `code ${e.code}`, e.beep && `beep ${e.beep}`, e.fans !== 'off' && `fans ${e.fans}`].filter(Boolean).join(', ');
    return `${(e.at / 1000).toFixed(2).padStart(6)} s  ${e.ok ? 'OK  ' : 'FAIL'}  ${e.state.padEnd(18)}  ${e.note[lang]}${extra ? `  [${extra}]` : ''}`;
  });
}
