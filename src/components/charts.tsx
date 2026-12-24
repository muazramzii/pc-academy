'use client';
import { useState } from 'react';
import { useLang } from '@/store/settings';
import type { Sample } from './sim/useThermal';

const W = 320; const H = 150; const L = 30; const R = 58; const T = 10; const B = 22;

export interface Line { id: string; name: string; short: string; color: string; dash?: boolean; pts: { t: number; v: number }[] }

/** Readings over simulated time with a crosshair. Each line is named at its end, so colour is never the only cue. */
export function LineChart({ title, lines, limit, limitNote, unit = '°', min = 20, max = 110, ticks = [25, 50, 75, 100], span: least = 120 }: { title: string; lines: Line[]; limit?: number; limitNote?: string; unit?: string; min?: number; max?: number; ticks?: number[]; span?: number }) {
  const { x } = useLang(); const [at, setAt] = useState<number | null>(null); const live = lines.filter((q) => q.pts.length);
  const from = Math.min(...live.map((q) => q.pts[0].t), Infinity); const start = Number.isFinite(from) ? from : 0; const end = Math.max(start + least, ...live.map((q) => q.pts.at(-1)!.t)); const span = end - start;
  const px = (t: number) => L + ((t - start) / span) * (W - L - R); const py = (v: number) => T + (1 - (Math.min(max, Math.max(min, v)) - min) / (max - min)) * (H - T - B);
  // Labels at the right edge keep at least one text line between them.
  const ends = live.map((q) => ({ q, y: py(q.pts.at(-1)!.v), at: q.pts.at(-1)! })).sort((m, n) => m.y - n.y); for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 12);
  const near = (q: Line, t: number) => q.pts.reduce((m, p) => (Math.abs(p.t - t) < Math.abs(m.t - t) ? p : m), q.pts[0]);
  return (
    <figure>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-semibold">{title}</span>{lines.length > 1 && <span className="flex flex-wrap gap-x-3 text-xs text-muted">{lines.map((q) => <span key={q.id} className="flex items-center gap-1.5"><svg viewBox="0 0 16 4" className="h-1 w-4" aria-hidden="true"><path d="M0 2h16" stroke={q.color} strokeWidth="3" strokeDasharray={q.dash ? '4 3' : undefined} /></svg>{q.name}</span>)}</span>}</figcaption>
      <div className="relative mt-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={live.length ? `${title} ${live.map((q) => `${q.name}: ${Math.round(q.pts.at(-1)!.v)}${unit}`).join(', ')}` : x('No measurements yet', 'Belum ada ukuran')}
          onPointerLeave={() => setAt(null)} onPointerMove={(e) => { if (!live.length) return; const r = e.currentTarget.getBoundingClientRect(); setAt(Math.min(end, Math.max(start, start + ((((e.clientX - r.left) / r.width) * W - L) / (W - L - R)) * span))); }}>
          {ticks.map((c) => <g key={c}><line x1={L} x2={W - R} y1={py(c)} y2={py(c)} stroke="var(--line)" strokeWidth="1" /><text x={L - 6} y={py(c) + 3.5} textAnchor="end" fontSize="10" fill="var(--muted)">{c}</text></g>)}
          {limit !== undefined && <><line x1={L} x2={W - R} y1={py(limit)} y2={py(limit)} stroke="var(--err)" strokeWidth="1.2" strokeDasharray="4 3" /><text x={L + 3} y={py(limit) - 4} fontSize="10" fill="var(--muted)">{limitNote}</text></>}
          <text x={L} y={H - 6} fontSize="10" fill="var(--muted)">{Math.round(start)} s</text><text x={W - R} y={H - 6} textAnchor="end" fontSize="10" fill="var(--muted)">{Math.round(end)} s</text>
          {live.map((q) => q.pts.length > 1 && <path key={q.id} d={q.pts.map((p, i) => `${i ? 'L' : 'M'}${px(p.t).toFixed(1)} ${py(p.v).toFixed(1)}`).join('')} fill="none" stroke={q.color} strokeWidth="2" strokeLinejoin="round" strokeDasharray={q.dash ? '5 4' : undefined} />)}
          {ends.map(({ q, y, at: p }) => <g key={q.id}><circle cx={px(p.t)} cy={py(p.v)} r="4" fill={q.color} stroke="var(--panel)" strokeWidth="2" /><text x={Math.min(W - R, px(p.t)) + 8} y={y + 3.5} fontSize="11" fontWeight="600" fill="var(--text)">{q.short} {Math.round(p.v)}{unit}</text></g>)}
          {at !== null && <line x1={px(at)} x2={px(at)} y1={T} y2={H - B} stroke="var(--muted)" strokeWidth="1" />}
        </svg>
        {at !== null && <div className="pointer-events-none absolute top-0 rounded-sm border border-line bg-panel px-2 py-1 text-xs tabular-nums" style={{ left: `${Math.min(62, (px(at) / W) * 100 + 2)}%` }}>{Math.round(at)} s{live.map((q) => <span key={q.id} className="block">{q.name} {Math.round(near(q, at).v)}{unit}</span>)}</div>}
      </div>
    </figure>
  );
}

/** CPU and graphics temperature of the running computer. */
export function TempChart({ samples, limit }: { samples: Sample[]; limit: number }) {
  const { x } = useLang(); const gpu = (samples.at(-1)?.gpu ?? 0) > 0;
  const lines: Line[] = [{ id: 'cpu', name: 'CPU', short: 'CPU', color: 'var(--series-1)', pts: samples.map((s) => ({ t: s.t, v: s.cpu })) }];
  if (gpu) lines.push({ id: 'gpu', name: x('Graphics', 'Grafik'), short: 'GPU', color: 'var(--series-2)', pts: samples.map((s) => ({ t: s.t, v: s.gpu })) });
  return <LineChart title={x('How hot does it get?', 'Sepanas mana?')} lines={lines} limit={limit} limitNote={x(`CPU slows down at ${limit} °C`, `CPU perlahan pada ${limit} °C`)} />;
}

/** Two builds side by side, one group per workload. The numbers sit on the bars, so it reads without colour. */
export function CompareBars({ rows, names, title, unit = '' }: { rows: { label: string; a: number; b: number }[]; names: [string, string]; title: string; unit?: string }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.a, r.b]));
  const Bar = ({ v, color, name }: { v: number; color: string; name: string }) => <div className="flex items-center gap-2" title={`${name}: ${v}`}><div className="h-3 min-w-[2px] rounded-r-[4px]" style={{ width: `${(v / max) * 82}%`, background: color }} /><span className="text-xs font-semibold tabular-nums">{v}{unit}</span></div>;
  return (
    <figure>
      <figcaption className="text-sm font-semibold">{title}</figcaption>
      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">{names.map((n, i) => <span key={i} className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px]" style={{ background: `var(--series-${i + 1})` }} aria-hidden="true" />{n}</span>)}</div>
      <dl className="mt-3 space-y-3">{rows.map((r) => <div key={r.label}><dt className="mb-1 text-sm">{r.label}</dt><dd className="space-y-0.5"><span className="sr-only">{names[0]} {r.a}, {names[1]} {r.b}</span><div aria-hidden="true" className="space-y-0.5"><Bar v={r.a} color="var(--series-1)" name={names[0]} /><Bar v={r.b} color="var(--series-2)" name={names[1]} /></div></dd></div>)}</dl>
    </figure>
  );
}
