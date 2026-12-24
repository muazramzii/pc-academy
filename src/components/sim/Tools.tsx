'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { faults } from '@/data/faults';
import { ANCHORS, availableCables, cableScore, channelOf, naturalChannel } from '@/sim/assembly';
import { effectivePaste, fanRuns, part } from '@/sim/build';
import { getConnector } from '@/sim/connectors';
import { AREAS, areaOf, inspectBuild, type AreaId } from '@/sim/inspect';
import { DAB, discRadius, pasteFrom, spreadOf } from '@/sim/paste';
import { isTight, nextScrew, screwPlan, turnsOf } from '@/sim/screws';
import type { CableId, Channel, Dab, DiagnosticFault, FanSlot, SlotId } from '@/sim/types';
import { useLang } from '@/store/settings';
import { useWorkshop } from '@/store/workshop';
import { Mark, Segmented } from '../ui';

/** Press and hold to squeeze paste onto the CPU, then look at how the cooler would spread it. */
export function PasteTool() {
  const s = useWorkshop(); const { x } = useLang(); const b = s.build; const cooler = part(b, 'cooler', 'cooler');
  const [dab, setDab] = useState<Dab>({ x: 0, y: 0, amount: 0 }); const [peek, setPeek] = useState(false); const hold = useRef(0);
  useEffect(() => () => cancelAnimationFrame(hold.current), []);
  const applied = b.paste !== 'none'; const shown = applied ? b.pasteDab ?? DAB[b.paste as 'good'] : dab; const S = 84; const c = 120;
  const press = (e: React.PointerEvent<SVGSVGElement>) => {
    if (applied) return; const r = e.currentTarget.getBoundingClientRect(); const at = (v: number) => Math.max(-0.95, Math.min(0.95, v));
    const p = { x: at(((e.clientX - r.left) / r.width * 240 - c) / S), y: at(((e.clientY - r.top) / r.height * 240 - c) / S) };
    e.currentTarget.setPointerCapture(e.pointerId); let last = performance.now(); let amount = 0;
    setDab({ ...p, amount: 0.02 });
    const grow = (now: number) => { amount = Math.min(1, amount + (now - last) / 2600); last = now; setDab({ ...p, amount: Math.max(0.02, amount) }); hold.current = requestAnimationFrame(grow); };
    hold.current = requestAnimationFrame(grow);
  };
  const stop = () => cancelAnimationFrame(hold.current);
  const size = shown.amount <= 0.01 ? x('Nothing yet', 'Belum ada') : shown.amount < 0.15 ? x('A grain of rice', 'Sebutir beras') : shown.amount < 0.58 ? x('About a pea', 'Lebih kurang sebiji kacang pis') : x('Far more than a pea', 'Jauh melebihi sebiji kacang pis');
  const result = applied ? b.paste : pasteFrom(dab); const cover = Math.round(spreadOf(shown).coverage * 100);
  const word = { none: x('No paste', 'Tiada pes'), little: x('Too little: dry patches stay', 'Terlalu sedikit: tompok kering kekal'), good: x('Suitable: the lid is covered', 'Sesuai: penutup CPU dilitupi'), excess: x('Too much: it squeezes out', 'Terlalu banyak: ia terkeluar'), uneven: x('Uneven: one side stays dry', 'Tidak rata: satu sisi kekal kering') }[result];
  if (cooler) return <p className="text-sm text-muted">{x('The cooler is on. Take it off to reach the paste.', 'Penyejuk sudah dipasang. Tanggalkan untuk mencapai pes.')} {effectivePaste(b) === 'good' ? '' : word}</p>;
  if (!b.slots.cpu) return null;
  return (
    <div className="space-y-3" data-testid="paste-tool" data-result={applied ? b.paste : 'none'}>
      <svg viewBox="0 0 240 240" className={`mx-auto block w-full max-w-60 rounded-md bg-raised ${applied ? '' : 'cursor-crosshair touch-none'}`} role="img" aria-label={x(`CPU lid from above. ${size}. ${peek || applied ? `${cover}% covered.` : ''}`, `Penutup CPU dari atas. ${size}. ${peek || applied ? `${cover}% dilitupi.` : ''}`)} onPointerDown={press} onPointerUp={stop} onPointerCancel={stop}>
        <rect x="14" y="14" width="212" height="212" rx="6" fill="#1d6b46" /><path d="M20 220v-22l22 22Z" fill="#e2b04a" />
        <clipPath id="lid"><rect x={c - S} y={c - S} width={S * 2} height={S * 2} rx="8" /></clipPath>
        <rect x={c - S} y={c - S} width={S * 2} height={S * 2} rx="8" fill="#c3c9d1" stroke="#8d96a3" strokeWidth="2" />
        <path d={`M${c - 9} ${c}h18M${c} ${c - 9}v18`} stroke="#8d96a3" strokeWidth="1.5" />
        {(peek || applied) && shown.amount > 0.01 && <><circle cx={c + shown.x * S} cy={c + shown.y * S} r={discRadius(shown.amount) * S} fill="#5b626d" opacity="0.35" /><circle clipPath="url(#lid)" cx={c + shown.x * S} cy={c + shown.y * S} r={discRadius(shown.amount) * S} fill="#5b626d" opacity="0.75" /></>}
        {!applied && shown.amount > 0.01 && <circle cx={c + shown.x * S} cy={c + shown.y * S} r={5 + Math.sqrt(shown.amount) * 26} fill="#4a515c" stroke="#2c3138" />}
      </svg>
      {applied ? (
        <><p className="flex gap-2 text-sm" role="status"><Mark tone={b.paste === 'good' ? 'ok' : 'warn'} />{word}. {x(`${cover}% of the lid would be covered.`, `${cover}% penutup akan dilitupi.`)}</p>
          <button type="button" className="btn w-full" data-act="paste-none" onClick={() => { s.act({ type: 'paste', amount: 'none' }); setDab({ x: 0, y: 0, amount: 0 }); setPeek(false); }}>{x('Clean the paste off', 'Bersihkan pes')}</button></>
      ) : (
        <>
          <p className="text-sm text-muted">{x('Press and hold on the lid to squeeze. Let go to stop.', 'Tekan dan tahan pada penutup untuk memicit. Lepaskan untuk berhenti.')} <span className="font-semibold text-text">{size}</span></p>
          <div className="grid gap-2 text-sm">
            {([['amount', x('Amount', 'Jumlah'), 0, 1], ['x', x('Left to right', 'Kiri ke kanan'), -0.95, 0.95], ['y', x('Top to bottom', 'Atas ke bawah'), -0.95, 0.95]] as const).map(([k, name, min, max]) => <label key={k} className="flex items-center gap-3"><span className="w-28 shrink-0 text-muted">{name}</span><input type="range" min={min} max={max} step={0.01} value={dab[k]} onChange={(e) => setDab({ ...dab, [k]: Number(e.target.value) })} className="min-w-0 flex-1 accent-[var(--accent)]" /></label>)}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={peek} onChange={(e) => setPeek(e.target.checked)} className="size-4 accent-[var(--accent)]" />{x('Show how the cooler would spread it', 'Tunjuk cara penyejuk akan meratakannya')}</label>
          {peek && dab.amount > 0.01 && <p className="flex gap-2 text-sm" role="status"><Mark tone={result === 'good' ? 'ok' : 'warn'} />{word} ({cover}%)</p>}
          <button type="button" className="btn btn-primary w-full" data-act="dab" disabled={dab.amount <= 0.01} onClick={() => s.act({ type: 'dab', dab })}>{x('Leave this dab on the CPU', 'Biarkan titik ini pada CPU')}</button>
        </>
      )}
    </div>
  );
}

const PLACE_NAMES = (x: (en: string, ms: string) => string, [px, py]: [number, number]) => `${py < 0.34 ? x('top', 'atas') : py > 0.66 ? x('bottom', 'bawah') : x('middle', 'tengah')} ${px < 0.34 ? x('left', 'kiri') : px > 0.66 ? x('right', 'kanan') : x('centre', 'tengah')}`;

/** One button per screw, laid out like the real part. */
export function ScrewPad({ slot }: { slot: SlotId }) {
  const s = useWorkshop(); const { x } = useLang(); const b = s.build; const plan = screwPlan(b, slot); const it = b.slots[slot];
  if (!plan || !it || (slot === 'motherboard' && !b.boardInCase)) return null;
  const turns = turnsOf(b, slot); const next = nextScrew(plan, turns); const left = it.secured ? 0 : plan.at.length * plan.passes - turns.length;
  const ratio = { motherboard: '4 / 5', cooler: '1 / 1', psu: '5 / 3' }[slot as 'cooler'];
  return (
    <div className="space-y-2.5" data-testid="screws" data-left={left}>
      <div className="relative mx-auto w-full max-w-56 rounded-md bg-raised" style={{ aspectRatio: ratio }}>
        <div className="absolute inset-[16%] rounded-sm border border-dashed border-line" aria-hidden="true" />
        {plan.at.map((p, i) => {
          const n = turns.filter((v) => v === i).length; const tight = it.secured || isTight(plan, turns, i); const state = tight ? x('tight', 'ketat') : n ? x('half way', 'separuh jalan') : x('loose', 'longgar');
          return <button key={i} type="button" data-screw={i} data-tight={tight} aria-label={x(`Screw ${i + 1}, ${PLACE_NAMES(x, p)}, ${state}`, `Skru ${i + 1}, ${PLACE_NAMES(x, p)}, ${state}`)} onClick={() => s.act({ type: 'tighten', slot, n: i })}
            className={`absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 ${tight ? 'border-ok bg-panel' : n ? 'border-warn bg-panel' : 'border-muted border-dashed bg-surface hover:border-text'}`} style={{ left: `${8 + p[0] * 84}%`, top: `${8 + p[1] * 84}%` } as CSSProperties}>
            <svg viewBox="0 0 16 16" className="size-4 transition-transform duration-300" style={{ transform: `rotate(${n * 180 + (tight && !n ? 180 : 0)}deg)` }} aria-hidden="true"><path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>;
        })}
      </div>
      <p className="text-sm text-muted" aria-live="polite">{it.secured ? (b.unevenPressure && slot === 'cooler' ? x('Tight, but the pressure is uneven.', 'Ketat, tetapi tekanan tidak sekata.') : x('Every screw is snug.', 'Semua skru sudah kemas.')) : plan.even ? x(`${left} ${plan.passes > 1 ? 'half turns' : 'screws'} left. ${plan.at.length === 2 ? 'Swap sides after each half turn.' : 'Always cross to the opposite corner.'}`, `${left} ${plan.passes > 1 ? 'separuh pusingan' : 'skru'} lagi. ${plan.at.length === 2 ? 'Tukar sisi selepas setiap separuh pusingan.' : 'Sentiasa menyeberang ke sudut bertentangan.'}`) : x(`${left} screws left, in any order.`, `${left} skru lagi, ikut mana-mana susunan.`)}{!it.secured && turns.length > 0 && next >= 0 && plan.even && <span className="sr-only">{x(`Next, screw ${next + 1}.`, `Seterusnya, skru ${next + 1}.`)}</span>}</p>
    </div>
  );
}

const OPEN: { id: Channel; en: string; ms: string; x: number; y: number }[] = [{ id: 'top', en: 'Top opening', ms: 'Bukaan atas', x: 210, y: 34 }, { id: 'side', en: 'Side opening', ms: 'Bukaan sisi', x: 104, y: 130 }, { id: 'low', en: 'Lower opening', ms: 'Bukaan bawah', x: 170, y: 214 }];
const TIES: [number, number][] = [[62, 92], [62, 186], [140, 62], [212, 246]];
const FROM = (c: CableId): [number, number] => (['fpPower', 'fpReset', 'fpPowerLed', 'fpHddLed', 'usb3', 'usbC', 'hdAudio'].includes(c) ? [30, 22] : c === 'fanRear' ? [284, 88] : c === 'fanTop' ? [180, 14] : c === 'fanFront1' ? [22, 82] : c === 'fanFront2' ? [22, 160] : c === 'sataData1' ? [60, 170] : c === 'sataData2' ? [70, 262] : [236, 268]);
const HUE = (c: CableId) => { const k = getConnector(c).kind; return k === 'power' ? 'var(--warn)' : k === 'data' ? 'var(--accent)' : 'var(--accent-2)'; };

/** The tray seen from the cable side. Pick a cable, then an opening, or drag it there. */
export function CableBoard() {
  const s = useWorkshop(); const { x, l } = useLang(); const b = s.build; const [pick, setPick] = useState<CableId | null>(null); const [drag, setDrag] = useState<[number, number] | null>(null); const svg = useRef<SVGSVGElement>(null);
  const list = availableCables(b).filter((c) => getConnector(c).inCase && b.cables[c] === 'on'); const r = cableScore(b); const sel = pick && list.includes(pick) ? pick : null;
  if (!b.boardInCase) return <p className="text-sm text-muted">{x('Mount the motherboard and connect some cables first.', 'Pasang papan induk dan sambungkan beberapa kabel dahulu.')}</p>;
  const route = (c: CableId, via: Channel | null) => s.act({ type: 'route', cable: c, on: !!via, ...(via ? { via } : {}) });
  const point = (e: React.PointerEvent): [number, number] => { const q = svg.current!.getBoundingClientRect(); return [((e.clientX - q.left) / q.width) * 300, ((e.clientY - q.top) / q.height) * 290]; };
  const drop = (e: React.PointerEvent) => { if (!drag || !sel) return; const p = point(e); const best = OPEN.map((o) => ({ o, d: Math.hypot(o.x - p[0], o.y - p[1]) })).sort((q, z) => q.d - z.d)[0]; setDrag(null); if (best.d < 46) route(sel, best.o.id); };
  const spread = (c: CableId) => { const same = list.filter((q) => channelOf(b, q) === channelOf(b, c)); return (same.indexOf(c) - (same.length - 1) / 2) * 5; };
  return (
    <div className="space-y-3" data-testid="cable-board" data-score={r.score}>
      <svg ref={svg} viewBox="0 0 300 290" className="w-full touch-none rounded-md bg-raised" role="group" aria-label={x('Motherboard tray from the cable side', 'Dulang papan induk dari sisi kabel')} onPointerMove={(e) => { if (drag) setDrag(point(e)); }} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
        <rect x="8" y="8" width="284" height="274" rx="8" fill="var(--panel)" stroke="var(--line)" /><rect x="196" y="244" width="88" height="34" rx="4" fill="var(--surface)" stroke="var(--line)" /><text x="240" y="265" textAnchor="middle" fontSize="11" fill="var(--muted)">{x('Power supply', 'Bekalan kuasa')}</text>
        <text x="14" y="146" fontSize="10" fill="var(--muted)" transform="rotate(-90 20 146)" textAnchor="middle">{x('Front', 'Hadapan')}</text>
        {OPEN.map((o) => <g key={o.id}><rect x={o.x - (o.id === 'side' ? 9 : 28)} y={o.y - (o.id === 'side' ? 40 : 9)} width={o.id === 'side' ? 18 : 56} height={o.id === 'side' ? 80 : 18} rx="8" fill="var(--bg)" stroke={sel && naturalChannel(sel) === o.id ? 'var(--text)' : 'var(--muted)'} strokeWidth={sel && naturalChannel(sel) === o.id ? 2 : 1.2} /></g>)}
        {list.map((c) => {
          const f = FROM(c); const on = b.routed.includes(c); const o = OPEN.find((q) => q.id === channelOf(b, c))!; const k = spread(c); const end = drag && sel === c ? drag : on ? [o.x + (o.id === 'side' ? 0 : k), o.y + (o.id === 'side' ? k * 1.4 : 0)] : null;
          const d = end ? `M${f[0]} ${f[1]} C${f[0]} ${(f[1] + end[1]) / 2} ${end[0]} ${(f[1] + end[1]) / 2} ${end[0]} ${end[1]}` : `M${f[0]} ${f[1]} l${f[0] > 150 ? -16 : 16} ${f[1] > 150 ? -18 : 18}`;
          return <g key={c}><path d={d} fill="none" stroke={HUE(c)} strokeWidth={sel === c ? 5 : 2.6} strokeLinecap="round" strokeDasharray={on ? undefined : '2 5'} opacity={sel && sel !== c ? 0.35 : 0.95} /><path d={d} fill="none" stroke="transparent" strokeWidth="14" className="cursor-grab" onPointerDown={(e) => { setPick(c); setDrag(point(e)); svg.current!.setPointerCapture(e.pointerId); }}><title>{l(getConnector(c).name)}</title></path></g>;
        })}
        {TIES.map(([px, py], i) => { const on = b.anchors.includes(i); const act = () => s.act({ type: 'anchor', n: i, on: !on }); return <g key={i} role="button" tabIndex={0} data-anchor={i} aria-pressed={on} aria-label={x(`Tie point ${i + 1}`, `Titik ikatan ${i + 1}`)} onClick={act} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } }} className="cursor-pointer"><rect x={px - 12} y={py - 12} width="24" height="24" fill="transparent" /><rect x={px - 9} y={py - 5} width="18" height="10" rx="3" fill={on ? 'var(--text)' : 'var(--panel)'} stroke="var(--text)" strokeWidth="1.5" strokeDasharray={on ? undefined : '3 2'} /></g>; })}
      </svg>
      <label className="block text-sm"><span className="font-semibold">{x('Cable', 'Kabel')}</span><select className="field mt-1" value={sel ?? ''} onChange={(e) => setPick((e.target.value || null) as CableId | null)}><option value="">{x('Choose a cable', 'Pilih kabel')}</option>{list.map((c) => <option key={c} value={c}>{l(getConnector(c).name)}, {b.routed.includes(c) ? x('behind the tray', 'di belakang dulang') : x('in front', 'di hadapan')}</option>)}</select></label>
      {sel && <div className="grid grid-cols-2 gap-1.5">{OPEN.map((o) => <button key={o.id} type="button" data-via={o.id} aria-pressed={b.routed.includes(sel) && channelOf(b, sel) === o.id} className="btn btn-sm" onClick={() => route(sel, o.id)}>{x(o.en, o.ms)}</button>)}<button type="button" aria-pressed={!b.routed.includes(sel)} className="btn btn-sm" onClick={() => route(sel, null)}>{x('Leave in front', 'Biarkan di hadapan')}</button></div>}
      <div className="border-t border-line pt-3 text-sm"><p>{x('Routing score', 'Skor susunan')}: <b className="font-semibold tabular-nums">{r.score}/100</b></p>
        <ul className="mt-1.5 space-y-1 text-muted">
          {r.missing.length > 0 && <li className="flex gap-2"><Mark tone="err" />{x('Not connected yet', 'Belum disambung')}: {r.missing.map((c) => l(getConnector(c).name)).join(', ')}</li>}
          {r.fanHazard.length > 0 && <li className="flex gap-2"><Mark tone="warn" />{x('Can reach a fan', 'Boleh mencapai kipas')}: {r.fanHazard.map((c) => l(getConnector(c).name)).join(', ')}</li>}
          {r.loose.length > r.fanHazard.length && <li className="flex gap-2"><Mark tone="warn" />{x(`${r.loose.length} cables hang in the airflow.`, `${r.loose.length} kabel tergantung dalam aliran udara.`)}</li>}
          {r.detours.length > 0 && <li className="flex gap-2"><Mark tone="warn" />{x('Takes the long way', 'Mengambil laluan panjang')}: {r.detours.map((c) => l(getConnector(c).name)).join(', ')}</li>}
          <li className="flex gap-2"><Mark tone={r.ties === ANCHORS ? 'ok' : 'muted'} />{x(`${r.ties} of ${ANCHORS} tie points used`, `${r.ties} daripada ${ANCHORS} titik ikatan digunakan`)}</li>
        </ul>
      </div>
    </div>
  );
}

/** Direction, speed and power of one case fan, and the hub they can share. */
export function FanTool({ slot }: { slot: FanSlot }) {
  const s = useWorkshop(); const { x } = useLang(); const b = s.build; const v = b.fanSpeed[slot]; if (!b.slots[slot]) return null;
  return (
    <div className="space-y-3 rounded-md bg-surface p-3" data-testid="fan-tool">
      <label className="block text-sm"><span className="flex justify-between"><span className="font-semibold">{x('Speed', 'Kelajuan')}</span><span className="tabular-nums">{Math.round(v * 100)}%{fanRuns(b, slot) ? '' : x(', not turning', ', tidak berpusing')}</span></span><input type="range" min={0} max={1} step={0.1} value={v} onChange={(e) => s.act({ type: 'fanSpeed', slot, value: Number(e.target.value) })} className="mt-2 w-full accent-[var(--accent)]" /></label>
      <div className="flex items-center justify-between gap-3 text-sm"><span>{x('Connected through', 'Disambung melalui')}</span><Segmented small label={x('Fan connection', 'Sambungan kipas')} value={b.fanHub ? 'hub' : 'board'} onChange={(k) => s.act({ type: 'fanHub', on: k === 'hub' })} options={[{ value: 'board', label: x('Own header', 'Pengepala sendiri') }, { value: 'hub', label: x('Fan hub', 'Hab kipas') }]} /></div>
      {b.fanHub && b.cables.hubPower !== 'on' && <div className="space-y-2 text-sm"><p className="flex gap-2"><Mark tone="warn" />{x('The hub has no power, so no fan on it turns.', 'Hab tiada kuasa, jadi tiada kipas padanya berpusing.')}</p><button type="button" className="btn btn-sm w-full" onClick={() => s.act({ type: 'connect', cable: 'hubPower' })}>{x('Connect hub power', 'Sambung kuasa hab')}</button></div>}
    </div>
  );
}

function FaultGroup({ title, list, tone }: { title: string; list: DiagnosticFault[]; tone: 'err' | 'warn' | 'info' }) {
  const s = useWorkshop(); const { l } = useLang(); if (!list.length) return null;
  return <section><h4 className="text-sm font-semibold">{title}</h4><ul className="mt-1.5 space-y-1.5">{list.map((f) => <li key={f.id} className="flex gap-2 text-sm"><Mark tone={tone} /><button type="button" className="link text-left" onClick={() => s.select(f.cable ? { cable: f.cable } : f.slot ? { slot: f.slot } : null)}>{l(faults[f.id].title)}</button></li>)}</ul></section>;
}

/** Look at each area, say what you think, then compare with the full check. */
export function InspectTool({ onDone }: { onDone?: () => void }) {
  const s = useWorkshop(); const { x, l } = useLang(); const b = s.build; const [say, setSay] = useState<Partial<Record<AreaId, 'ok' | 'bad'>>>({}); const [open, setOpen] = useState(false);
  const r = inspectBuild(b); const found = [...r.critical, ...r.warnings, ...r.optional]; const bad = (id: AreaId) => found.some((f) => areaOf(f.id) === id); const all = AREAS.every((a) => say[a.id]);
  const right = AREAS.filter((a) => (say[a.id] === 'bad') === bad(a.id)).length;
  return (
    <div className="space-y-3" data-testid="inspect-tool">
      <ol className="divide-y divide-line">
        {AREAS.map((a) => <li key={a.id} data-area={a.id} className="space-y-2 py-2.5"><p className="flex items-start justify-between gap-3 text-sm font-semibold"><span>{l(a.name)}</span><button type="button" className="link shrink-0 font-medium" onClick={() => s.look(a.at)}>{x('Look', 'Lihat')}</button></p><p className="text-sm text-muted">{l(a.look)}</p>
          <div className="flex items-center gap-2"><Segmented small label={l(a.name)} value={(say[a.id] ?? '') as 'ok'} onChange={(v) => { setSay({ ...say, [a.id]: v }); setOpen(false); }} options={[{ value: 'ok', label: x('Looks right', 'Nampak betul') }, { value: 'bad' as 'ok', label: x('Something is wrong', 'Ada yang salah') }]} />{open && <Mark tone={(say[a.id] === 'bad') === bad(a.id) ? 'ok' : 'err'} className="mt-0" />}</div></li>)}
      </ol>
      <button type="button" className="btn btn-primary w-full" data-act="compare-check" aria-disabled={!all} onClick={() => { if (!all) { s.say({ en: 'Give your opinion on every area first.', ms: 'Berikan pendapat anda tentang setiap bahagian dahulu.' }); return; } setOpen(true); }}>{x('Compare with the full check', 'Banding dengan semakan penuh')}</button>
      {open && <div className="space-y-3 rounded-md bg-surface p-3" role="status">
        <p className="text-sm">{x(`You judged ${right} of ${AREAS.length} areas correctly.`, `Anda menilai ${right} daripada ${AREAS.length} bahagian dengan betul.`)}</p>
        <FaultGroup title={x('Fix before you start', 'Baiki sebelum dihidupkan')} list={r.critical} tone="err" /><FaultGroup title={x('Warnings', 'Amaran')} list={r.warnings} tone="warn" /><FaultGroup title={x('Can wait', 'Boleh ditangguhkan')} list={r.optional} tone="info" />
        {!found.length && <p className="flex gap-2 text-sm"><Mark tone="ok" />{x('No faults found. It is ready to start.', 'Tiada kerosakan ditemui. Ia sedia untuk dihidupkan.')}</p>}
        {onDone && !r.critical.length && <button type="button" className="btn btn-primary w-full" data-act="inspect-done" onClick={onDone}>{x('Finish the inspection', 'Tamatkan pemeriksaan')}</button>}
        {r.advice.length > 0 && <section><h4 className="text-sm font-semibold">{x('Recommendations', 'Cadangan')}</h4><ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">{r.advice.map((a) => <li key={a.id}>{l(a.text)}</li>)}</ul></section>}
      </div>}
    </div>
  );
}

