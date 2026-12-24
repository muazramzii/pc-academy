'use client';
import type { AirConfig } from '@/sim/airlab';
import type { FanSlot } from '@/sim/types';
import { useLang } from '@/store/settings';

const AT: Record<FanSlot, [number, number]> = { fanFront1: [262, 74], fanFront2: [262, 144], fanRear: [38, 74], fanTop: [138, 20] };

export const useFanNames = () => { const { x } = useLang(); return { fanFront1: x('Front, upper', 'Depan, atas'), fanFront2: x('Front, lower', 'Depan, bawah'), fanRear: x('Rear', 'Belakang'), fanTop: x('Top', 'Atas') } as Record<FanSlot, string>; };

/** The case from the side with its four fans. Pressing a fan selects it, so this works without the 3D view. */
export function FanMap({ fans, panel, value, onPick, heat = 0 }: { fans: AirConfig['fans']; panel: boolean; value: FanSlot | null; onPick: (f: FanSlot) => void; heat?: number }) {
  const { x } = useLang(); const names = useFanNames();
  const warm = Math.min(1, Math.max(0, (heat - 25) / 30));
  return (
    <svg viewBox="0 0 300 216" className="w-full" role="group" aria-label={x('Case from the side. The front is on the right.', 'Casis dari sisi. Bahagian depan di sebelah kanan.')}>
      <rect x="38" y="20" width="224" height="180" rx="8" fill={`color-mix(in oklab, var(--surface), #e06a3a ${Math.round(warm * 42)}%)`} stroke="var(--muted)" strokeWidth="1.6" strokeDasharray={panel ? undefined : '6 5'} />
      <g fill="var(--raised)" stroke="var(--line)"><rect x="74" y="40" width="112" height="112" rx="4" /><rect x="100" y="54" width="34" height="34" rx="3" /><rect x="74" y="104" width="130" height="20" rx="4" /><rect x="50" y="164" width="86" height="28" rx="4" /></g>
      <g fontSize="10" fill="var(--muted)" textAnchor="middle"><text x="117" y="75">CPU</text><text x="138" y="118">{x('Graphics', 'Grafik')}</text><text x="93" y="182">PSU</text>{heat > 0 && <text x="222" y="150" fontSize="11" fontWeight="600" fill="var(--text)">{Math.round(heat)} °C</text>}</g>
      {(Object.keys(AT) as FanSlot[]).map((f) => {
        const [cx, cy] = AT[f]; const c = fans[f]; const inn = c.dir === 'intake'; const on = c.on && c.speed > 0; const flat = f === 'fanTop';
        const angle = flat ? (inn ? 90 : -90) : (f === 'fanRear') === inn ? 0 : 180; const color = inn ? 'var(--series-1)' : 'var(--series-2)';
        return (
          <g key={f} role="button" tabIndex={0} aria-pressed={value === f} data-fan={f} data-dir={c.dir} data-on={on} className="cursor-pointer" aria-label={`${names[f]}: ${on ? `${inn ? x('intake', 'masuk') : x('exhaust', 'keluar')}, ${Math.round(c.speed * 100)}%` : x('off', 'mati')}`}
            onClick={() => onPick(f)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(f); } }}>
            <rect x={cx - (flat ? 32 : 16)} y={cy - (flat ? 16 : 32)} width={flat ? 64 : 32} height={flat ? 32 : 64} fill="transparent" />
            <rect x={cx - (flat ? 28 : 7)} y={cy - (flat ? 7 : 28)} width={flat ? 56 : 14} height={flat ? 14 : 56} rx="4" fill="var(--panel)" stroke={value === f ? 'var(--accent)' : 'var(--text)'} strokeWidth={value === f ? 3 : 1.4} />
            {on ? <g transform={`translate(${cx} ${cy}) rotate(${angle})`}><path d="M-17 0h26M2-8l9 8-9 8" fill="none" stroke={color} strokeWidth={1.8 + c.speed * 2.2} strokeLinecap="round" strokeLinejoin="round" /></g> : <path d={`M${cx - 5} ${cy - 5}l10 10m0-10l-10 10`} stroke="var(--muted)" strokeWidth="2" />}
          </g>
        );
      })}
      <g fontSize="10" fill="var(--muted)"><text x="10" y="212">{x('Back', 'Belakang')}</text><text x="290" y="212" textAnchor="end">{x('Front', 'Depan')}</text></g>
    </svg>
  );
}
