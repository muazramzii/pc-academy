'use client';
import { useState } from 'react';
import { useLang } from '@/store/settings';
import type { Sample } from './sim/useThermal';

const W = 320; const H = 150; const L = 30; const R = 58; const T = 10; const B = 22;

const Key = ({ color, children }: { color: string; children: React.ReactNode }) => <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full" style={{ background: color }} aria-hidden="true" />{children}</span>;

/** CPU and graphics temperature against simulated time, with a crosshair. */
export function TempChart({ samples, limit }: { samples: Sample[]; limit: number }) {
  const { x } = useLang(); const [at, setAt] = useState<number | null>(null);
  const end = Math.max(120, samples.at(-1)?.t ?? 0); const from = Math.max(0, samples[0]?.t ?? 0); const span = Math.max(120, end - from);
  const px = (t: number) => L + ((t - from) / span) * (W - L - R); const py = (c: number) => T + (1 - (Math.min(110, Math.max(20, c)) - 20) / 90) * (H - T - B);
  const path = (k: 'cpu' | 'gpu') => samples.map((s, i) => `${i ? 'L' : 'M'}${px(s.t).toFixed(1)} ${py(s[k]).toFixed(1)}`).join('');
  const last = samples.at(-1); const hasGpu = !!last && last.gpu > 0; const cur = at === null ? null : samples[at];
  let yc = last ? py(last.cpu) : 0; let yg = last ? py(last.gpu) : 0; if (hasGpu && Math.abs(yc - yg) < 12) { const m = (yc + yg) / 2; const up = yc <= yg ? -1 : 1; yc = m + up * 6; yg = m - up * 6; }
  return (
    <figure>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-semibold">{x('How hot does it get?', 'Sepanas mana?')}</span><span className="flex gap-3 text-xs text-muted"><Key color="var(--series-1)">CPU</Key>{hasGpu && <Key color="var(--series-2)">{x('Graphics', 'Grafik')}</Key>}</span></figcaption>
      <div className="relative mt-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={last ? x(`Temperature over ${Math.round(span)} simulated seconds. CPU now ${Math.round(last.cpu)} °C${hasGpu ? `, graphics ${Math.round(last.gpu)} °C` : ''}.`, `Suhu sepanjang ${Math.round(span)} saat simulasi. CPU kini ${Math.round(last.cpu)} °C${hasGpu ? `, grafik ${Math.round(last.gpu)} °C` : ''}.`) : x('No measurements yet', 'Belum ada ukuran')}
          onPointerLeave={() => setAt(null)} onPointerMove={(e) => { if (!samples.length) return; const r = e.currentTarget.getBoundingClientRect(); const t = from + ((((e.clientX - r.left) / r.width) * W - L) / (W - L - R)) * span; let best = 0; samples.forEach((s, i) => { if (Math.abs(s.t - t) < Math.abs(samples[best].t - t)) best = i; }); setAt(best); }}>
          {[25, 50, 75, 100].map((c) => <g key={c}><line x1={L} x2={W - R} y1={py(c)} y2={py(c)} stroke="var(--line)" strokeWidth="1" /><text x={L - 6} y={py(c) + 3.5} textAnchor="end" fontSize="10" fill="var(--muted)">{c}</text></g>)}
          <line x1={L} x2={W - R} y1={py(limit)} y2={py(limit)} stroke="var(--err)" strokeWidth="1.2" strokeDasharray="4 3" /><text x={L + 3} y={py(limit) - 4} fontSize="10" fill="var(--muted)">{x(`CPU slows down at ${limit} °C`, `CPU perlahan pada ${limit} °C`)}</text>
          <text x={L} y={H - 6} fontSize="10" fill="var(--muted)">{Math.round(from)} s</text><text x={W - R} y={H - 6} textAnchor="end" fontSize="10" fill="var(--muted)">{Math.round(from + span)} s</text>
          {samples.length > 1 && <>{hasGpu && <path d={path('gpu')} fill="none" stroke="var(--series-2)" strokeWidth="2" strokeLinejoin="round" />}<path d={path('cpu')} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinejoin="round" /></>}
          {last && <><circle cx={px(last.t)} cy={py(last.cpu)} r="4" fill="var(--series-1)" stroke="var(--panel)" strokeWidth="2" /><text x={px(last.t) + 8} y={yc + 3.5} fontSize="11" fontWeight="600" fill="var(--text)">CPU {Math.round(last.cpu)}°</text>{hasGpu && <><circle cx={px(last.t)} cy={py(last.gpu)} r="4" fill="var(--series-2)" stroke="var(--panel)" strokeWidth="2" /><text x={px(last.t) + 8} y={yg + 3.5} fontSize="11" fontWeight="600" fill="var(--text)">GPU {Math.round(last.gpu)}°</text></>}</>}
          {cur && <line x1={px(cur.t)} x2={px(cur.t)} y1={T} y2={H - B} stroke="var(--muted)" strokeWidth="1" />}
        </svg>
        {cur && <div className="pointer-events-none absolute top-0 rounded-sm border border-line bg-panel px-2 py-1 text-xs tabular-nums" style={{ left: `${Math.min(62, (px(cur.t) / W) * 100 + 2)}%` }}>{Math.round(cur.t)} s<br />CPU {Math.round(cur.cpu)} °C{hasGpu && <><br />{x('Graphics', 'Grafik')} {Math.round(cur.gpu)} °C</>}</div>}
      </div>
    </figure>
  );
}

/** Two builds side by side, one group per workload. The numbers sit on the bars, so it reads without colour. */
export function CompareBars({ rows, names, title }: { rows: { label: string; a: number; b: number }[]; names: [string, string]; title: string }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.a, r.b]));
  const Bar = ({ v, color, name }: { v: number; color: string; name: string }) => <div className="flex items-center gap-2" title={`${name}: ${v}`}><div className="h-3 min-w-[2px] rounded-r-[4px]" style={{ width: `${(v / max) * 82}%`, background: color }} /><span className="text-xs font-semibold tabular-nums">{v}</span></div>;
  return (
    <figure>
      <figcaption className="text-sm font-semibold">{title}</figcaption>
      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">{names.map((n, i) => <span key={i} className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px]" style={{ background: `var(--series-${i + 1})` }} aria-hidden="true" />{n}</span>)}</div>
      <dl className="mt-3 space-y-3">{rows.map((r) => <div key={r.label}><dt className="mb-1 text-sm">{r.label}</dt><dd className="space-y-0.5"><span className="sr-only">{names[0]} {r.a}, {names[1]} {r.b}</span><div aria-hidden="true" className="space-y-0.5"><Bar v={r.a} color="var(--series-1)" name={names[0]} /><Bar v={r.b} color="var(--series-2)" name={names[1]} /></div></dd></div>)}</dl>
    </figure>
  );
}
