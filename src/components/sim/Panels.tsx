'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { faults, hintsFor } from '@/data/faults';
import { getPart } from '@/data/hardware';
import { cableScore, FRONT_PINS, type FrontPins } from '@/sim/assembly';
import { effectivePaste, installStateOf, isLive } from '@/sim/build';
import { checkCompatibility, estimatePeakWatts, partsFromBuild } from '@/sim/compat';
import { getAttachment, getConnector } from '@/sim/connectors';
import { benchTest, cableChoices, dependencies, observe, slotChoices, type Choice, type Edge, type Node } from '@/sim/observe';
import type { BuildConfiguration, CableId, CompatStatus, FanSlot, FaultId, L, Outcome, SlotId } from '@/sim/types';
import { useLang, useSettings } from '@/store/settings';
import { useWorkshop } from '@/store/workshop';
import { Mark, compatTone, useCompatLabel } from '../ui';
import { STATE_LABEL } from './FlatView';
import { specLine } from './Inventory';
import { FanTool, PasteTool, ScrewPad } from './Tools';
import { DiagnosticLog } from './PowerState';
import { useOs } from '@/store/osinstall';

export function Choices({ list }: { list: Choice[] }) {
  const { l } = useLang(); const act = useWorkshop((s) => s.act);
  if (!list.length) return null;
  return <div className="flex flex-col gap-1.5">{list.map((c) => <button key={c.key} type="button" data-act={c.key} className={`btn w-full justify-start text-left ${c.primary ? 'btn-primary' : c.danger ? 'btn-danger' : ''}`} onClick={() => act(c.action)}>{l(c.label)}</button>)}</div>;
}

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between gap-4 py-1.5 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>;

/** Context-sensitive details and actions for whatever is selected. */
export function SelectionPanel() {
  const s = useWorkshop(); const { x, l } = useLang(); const advanced = useSettings((v) => v.advanced); const [tested, setTested] = useState<{ slot: SlotId; text: L } | null>(null);
  const b = s.build; const sel = s.selected;
  if (s.held) { const p = getPart(s.held.id); return <div className="space-y-3 p-4"><h3 className="text-lg">{p.name}</h3><p className="text-sm text-muted">{specLine(p)}</p><p className="text-sm">{x('Drag it onto a highlighted position, or use the buttons under the view. Rotate it until it lines up.', 'Seret ke kedudukan yang diserlahkan, atau guna butang di bawah paparan. Putar sehingga sejajar.')}</p></div>; }
  if (!sel) return <div className="space-y-3 p-4 text-sm"><h3 className="text-lg">{x('Nothing selected', 'Tiada pilihan')}</h3><p className="text-muted">{x('Select a part, a connector or an empty position to see what it is and what you can do with it.', 'Pilih bahagian, penyambung atau kedudukan kosong untuk melihat apa ia dan apa yang boleh dibuat.')}</p>{isLive(b) && <p className="flex gap-2"><Mark tone="warn" />{x('The power supply is live. Switch it off before you work inside.', 'Bekalan kuasa masih hidup. Matikan sebelum bekerja di dalam.')}</p>}</div>;
  if (sel.cable) {
    const c = getConnector(sel.cable); const state = b.cables[sel.cable] ?? 'off';
    return (
      <div className="space-y-4 p-4" data-testid="selection">
        <div><h3 className="text-lg">{l(c.name)}</h3><p className="mt-1 text-sm text-muted">{l(c.purpose)}</p></div>
        <p className="text-sm" data-testid="observation">{l(observe(b, sel))}</p>
        {sel.cable in FRONT_PINS ? <><FrontPanelHeader key={sel.cable} /><Choices list={cableChoices(b, sel.cable).filter((c) => c.action.type === 'route')} /></> : <Choices list={cableChoices(b, sel.cable)} />}
        <dl className="divide-y divide-line border-t border-line"><Row k={x('From', 'Dari')} v={l(c.from)} /><Row k={x('To', 'Ke')} v={l(c.to)} />{s.mode !== 'mission' && <Row k={x('Status', 'Status')} v={state === 'on' ? l(STATE_LABEL.connected) : state === 'off' ? l(STATE_LABEL.disconnected) : l(STATE_LABEL.misaligned)} />}</dl>
      </div>
    );
  }
  const slot = sel.slot!; const it = b.slots[slot]; const p = it && getPart(it.id); const point = getAttachment(slot);
  const st = installStateOf(b, slot); const test = s.mode === 'mission' || s.mode === 'free' ? benchTest(b, slot) : null;
  const related = checkCompatibility(partsFromBuild(b)).filter((r) => p && r.parts.includes(p.category) && r.status !== 'ok');
  return (
    <div className="space-y-4 p-4" data-testid="selection">
      <div><h3 className="text-lg">{p ? p.name : l(point.label)}</h3><p className="mt-1 text-sm text-muted">{p ? l(point.label) : x('Pick a part from the list to install it here.', 'Pilih bahagian dari senarai untuk dipasang di sini.')}</p></div>
      <p className="text-sm" data-testid="observation">{l(observe(b, sel))}</p>
      {slot === 'cpu' && it?.secured && !b.slots.cooler && <PasteTool />}
      {(slot === 'motherboard' || slot === 'cooler' || slot === 'psu') && it && !it.secured && <ScrewPad slot={slot} />}
      {slot.startsWith('fan') && it && <FanTool slot={slot as FanSlot} />}
      <Choices list={slotChoices(b, slot)} />
      {test && <div><button type="button" className="btn w-full justify-start" onClick={() => setTested({ slot, text: test.result })}>{l(test.label)}</button>{tested?.slot === slot && <p className="mt-2 text-sm" role="status" data-testid="bench-test">{l(test.result)}</p>}</div>}
      {p && <dl className="divide-y divide-line border-t border-line">{s.mode !== 'mission' && <Row k={x('Status', 'Status')} v={l(STATE_LABEL[st])} />}<Specs id={p.id} advanced={advanced} />{slot === 'cooler' && s.mode !== 'mission' && <Row k={x('Thermal paste', 'Pes haba')} v={{ none: x('None', 'Tiada'), little: x('Too little', 'Terlalu sedikit'), good: x('Right amount', 'Jumlah betul'), excess: x('Too much', 'Terlalu banyak'), uneven: x('Off centre', 'Tidak di tengah') }[effectivePaste(b)]} />}</dl>}
      {related.length > 0 && s.mode !== 'mission' && <ul className="space-y-2">{related.map((r) => <li key={r.rule} className="flex gap-2 text-sm"><Mark tone={compatTone[r.status]} /><span><b className="font-semibold">{l(r.title)}.</b> {l(r.detail)}</span></li>)}</ul>}
      {p && <Link className="link text-sm" href={`/explorer?part=${p.id}`} target="_blank">{x('Open in the hardware explorer (new tab)', 'Buka dalam peneroka perkakasan (tab baharu)')}</Link>}
    </div>
  );
}

/** Rows of one part, shared by the side panel and the comparison table. */
export function useSpecRows(id: string, advanced?: boolean): [string, React.ReactNode][] {
  const { x } = useLang(); const p = getPart(id); const yes = (v: boolean) => (v ? x('Yes', 'Ya') : x('No', 'Tidak'));
  const rows: [string, React.ReactNode][] = [];
  switch (p.category) {
    case 'cpu': rows.push([x('Socket', 'Soket'), p.socket], [x('Cores and threads', 'Teras dan bebenang'), `${p.cores} / ${p.threads}`], [x('Integrated graphics', 'Grafik bersepadu'), yes(p.igpu)], [x('Memory', 'Memori'), p.memory.map((m) => `${m.gen}-${m.mts}`).join(', ')], [x('Power, base and peak', 'Kuasa, asas dan puncak'), `${p.baseW} / ${p.peakW} W`]); if (advanced) rows.push([x('Boost clock', 'Jam pecutan'), `${p.boostGHz} GHz`], [x('Architecture', 'Seni bina'), p.architecture], [x('Package', 'Pakej'), p.package]); break;
    case 'motherboard': rows.push([x('Socket', 'Soket'), p.socket], ['Chipset', p.chipset], [x('Size', 'Saiz'), p.form], [x('Memory', 'Memori'), `${p.dimms} × ${p.memory}`], ['M.2', p.m2.map((m) => m.protocols.map((q) => (q === 'nvme' ? `PCIe ${m.pcieGen}.0` : 'SATA')).join(' + ')).join(', ')], [x('SATA ports', 'Port SATA'), p.sataPorts], [x('CPU power', 'Kuasa CPU'), `${p.eps} × EPS`]); if (advanced) rows.push([x('Top memory speed', 'Kelajuan memori maksimum'), `${p.maxMts} MT/s`], ['PCIe', p.pcie.map((q) => `${q.gen}.0 x${q.lanes}`).join(', ')], [x('Debug indicators', 'Penunjuk nyahpepijat'), p.profile.debug === 'none' ? (p.profile.speaker ? x('Beeps only', 'Bip sahaja') : x('None', 'Tiada')) : p.profile.debug === 'leds' ? 'LED' : x('LEDs and code display', 'LED dan paparan kod')], [x('Firmware shipped, latest', 'Perisian tegar asal, terkini'), `${p.shipsWithFirmware}, ${p.latestFirmware}`]); break;
    case 'ram': rows.push([x('Generation', 'Generasi'), p.gen], [x('Capacity', 'Kapasiti'), `${p.gb} GB`], [x('Rated speed', 'Kelajuan kadaran'), `${p.mts} MT/s`], [x('Height', 'Tinggi'), `${p.size.h} mm`]); if (advanced) rows.push([x('CAS latency', 'Kependaman CAS'), `CL${p.cl}, ${((p.cl * 2000) / p.mts).toFixed(1)} ns`]); break;
    case 'gpu': rows.push([x('Video memory', 'Memori video'), `${p.vramGb} GB`], [x('Length', 'Panjang'), `${p.size.l} mm`], [x('Slots used', 'Slot digunakan'), p.slots], [x('Peak power', 'Kuasa puncak'), `${p.peakW} W`], [x('Power connector', 'Penyambung kuasa'), p.power.type === 'none' ? x('None needed', 'Tidak perlu') : `${p.power.count} × ${p.power.type}`], [x('Outputs', 'Output'), p.outputs.join(', ')]); if (advanced) rows.push([x('Suggested power supply', 'Bekalan kuasa dicadangkan'), `≈ ${p.recommendedPsuW} W`]); break;
    case 'storage': rows.push([x('Form factor', 'Faktor bentuk'), p.form === 'M.2' ? 'M.2 2280' : `${p.form}"`], [x('Protocol', 'Protokol'), p.protocol === 'nvme' ? `NVMe, PCIe ${p.pcieGen}.0 x4` : 'SATA 6 Gb/s'], [x('Capacity', 'Kapasiti'), `${p.gb} GB`], [x('Read speed, estimate', 'Kelajuan baca, anggaran'), `${p.readMBs} MB/s`]); break;
    case 'psu': rows.push([x('Rated output', 'Output kadaran'), `${p.watts} W`], [x('Size', 'Saiz'), p.form], [x('Efficiency', 'Kecekapan'), p.efficiency], [x('Modular', 'Modular'), p.modular === 'none' ? x('No', 'Tidak') : x('Yes', 'Ya')], ['EPS, PCIe 8-pin, 12V-2x6, SATA', `${p.eps}, ${p.pcie8}, ${p.pcie12v}, ${p.sata}`]); if (advanced && p.modular !== 'none') rows.push([x('Cable family', 'Keluarga kabel'), p.cableFamily]); break;
    case 'cooler': rows.push([x('Type', 'Jenis'), { stock: x('Stock air cooler', 'Penyejuk udara asal'), tower: x('Tower air cooler', 'Penyejuk udara menara'), aio: x('Liquid cooler', 'Penyejuk cecair') }[p.type]], [x('Fits', 'Muat pada'), p.sockets.join(', ')], [x('Cooling, estimate', 'Penyejukan, anggaran'), `${p.ratedW} W`], [x('Height', 'Tinggi'), `${p.heightMm} mm`], [x('Paste pre-applied', 'Pes siap sapu'), yes(p.preAppliedPaste)]); break;
    case 'case': rows.push([x('Boards', 'Papan'), p.boards.join(', ')], [x('Longest graphics card', 'Kad grafik terpanjang'), `${p.maxGpuMm} mm`], [x('Tallest cooler', 'Penyejuk tertinggi'), `${p.maxCoolerMm} mm`], [x('Power supply', 'Bekalan kuasa'), `${p.psu.join(', ')} ≤ ${p.maxPsuMm} mm`], [x('Radiators', 'Radiator'), p.radiators.length ? p.radiators.map((r) => `${r} mm`).join(', ') : x('None', 'Tiada')]); break;
    case 'fan': rows.push([x('Size', 'Saiz'), `${p.size.l} mm`], [x('Top speed', 'Kelajuan maksimum'), `${p.rpm} rpm`]); break;
    case 'peripheral': rows.push([x('Connection', 'Sambungan'), p.inputs?.join(', ') ?? 'USB']); break;
  }
  return rows;
}
export function Specs({ id, advanced }: { id: string; advanced?: boolean }) {
  return <>{useSpecRows(id, advanced).map(([k, v]) => <Row key={String(k)} k={String(k)} v={v} />)}</>;
}

const LEADS: { id: CableId; short: string }[] = [{ id: 'fpPower', short: 'POWER SW' }, { id: 'fpReset', short: 'RESET SW' }, { id: 'fpPowerLed', short: 'POWER LED' }, { id: 'fpHddLed', short: 'HDD LED' }];
const PIN_AT: Record<FrontPins, [number, number][]> = { '1-3': [[0, 1], [1, 1]], '2-4': [[0, 0], [1, 0]], '5-7': [[2, 1], [3, 1]], '6-8': [[2, 0], [3, 0]] };

/** Enlarged header diagram. Pick a lead, then the pin pair it belongs on. */
export function FrontPanelHeader() {
  const s = useWorkshop(); const { x, l } = useLang(); const b = s.build;
  const first = s.selected?.cable && s.selected.cable in FRONT_PINS ? s.selected.cable : 'fpPower';
  const [lead, setLead] = useState<CableId>(first); const [flip, setFlip] = useState(false);
  const isLed = lead === 'fpPowerLed' || lead === 'fpHddLed';
  const taken = Object.fromEntries(LEADS.filter((d) => b.cables[d.id] === 'on').map((d) => [FRONT_PINS[d.id]!, d])) as Partial<Record<FrontPins, (typeof LEADS)[number]>>;
  return (
    <div className="space-y-3" data-testid="front-header">
      <div role="group" aria-label={x('Choose a lead', 'Pilih wayar')} className="grid grid-cols-2 gap-1.5">{LEADS.map((d) => <button key={d.id} type="button" aria-pressed={lead === d.id} className="btn btn-sm justify-between" onClick={() => setLead(d.id)}><span>{d.short}</span><Mark tone={b.cables[d.id] === 'on' ? 'ok' : 'muted'} className="mt-0" /></button>)}</div>
      <svg viewBox="0 0 300 168" className="w-full rounded-sm bg-surface" role="group" aria-label={x('Front panel header pins', 'Pin pengepala panel hadapan')}>
        <rect x="26" y="42" width="248" height="84" rx="5" fill="var(--panel)" stroke="var(--line)" />
        {Object.entries(PIN_AT).map(([k, pts]) => {
          const key = k as FrontPins; const on = taken[key]; const x0 = 34 + pts[0][0] * 48; const y = 48 + pts[0][1] * 40;
          const act = () => s.act({ type: 'connect', cable: lead, pins: key, reversed: isLed && flip });
          return (
            <g key={k} role="button" tabIndex={0} aria-label={x(`Pins ${k.replace('-', ' and ')}${on ? `, ${on.short} connected` : ''}`, `Pin ${k.replace('-', ' dan ')}${on ? `, ${on.short} disambung` : ''}`)} data-pins={k} onClick={act} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } }} className="cursor-pointer [&:hover>rect:first-child]:fill-[var(--raised)]">
              <rect x={x0} y={y} width="88" height="33" rx="4" fill={on ? 'var(--raised)' : 'transparent'} stroke={on ? 'var(--ok)' : 'var(--line)'} />
              {pts.map((p, i) => <rect key={i} x={x0 + 16 + i * 48} y={y + 12} width="9" height="9" fill="#d8ac52" />)}
              {on && <text x={x0 + 44} y={y + 21} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--text)" style={{ paintOrder: 'stroke' }} stroke="var(--raised)" strokeWidth="5">{on.short}</text>}
            </g>
          );
        })}
        <rect x="242" y="100" width="9" height="9" fill="#d8ac52" /><rect x="238" y="54" width="17" height="17" rx="2" fill="none" stroke="var(--muted)" strokeDasharray="3 3" />
        {[2, 4, 6, 8].map((n, i) => <text key={n} x={54 + i * 48} y="35" textAnchor="middle" fontSize="11" fill="var(--muted)">{n}</text>)}{[1, 3, 5, 7, 9].map((n, i) => <text key={n} x={54 + i * 48} y="143" textAnchor="middle" fontSize="11" fill="var(--muted)">{n}</text>)}
        <text x="34" y="18" fontSize="11" fontWeight="600" fill="var(--text)">PWR LED + −</text><text x="146" y="18" fontSize="11" fontWeight="600" fill="var(--text)">PWR SW</text><text x="34" y="161" fontSize="11" fontWeight="600" fill="var(--text)">HDD LED + −</text><text x="146" y="161" fontSize="11" fontWeight="600" fill="var(--text)">RESET SW</text>
      </svg>
      <p className="text-sm text-muted">{x('Choose a lead, then the two pins it belongs on. Position 10 has no pin, which shows you which way round the header is.', 'Pilih wayar, kemudian dua pin yang sepadan. Kedudukan 10 tiada pin, jadi anda tahu arah pengepala.')}</p>
      {isLed && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={flip} onChange={(e) => setFlip(e.target.checked)} className="size-4 accent-[var(--accent)]" />{x('Put the coloured wire on the negative pin', 'Letak wayar berwarna pada pin negatif')}</label>}
      {(b.cables[lead] ?? 'off') !== 'off' && <button type="button" className="btn btn-sm btn-danger" onClick={() => s.act({ type: 'disconnect', cable: lead })}>{x('Unplug', 'Cabut')} {l(getConnector(lead).name)}</button>}
    </div>
  );
}

/** Live compatibility report for the parts in the build. */
export function ChecksPanel() {
  const b = useWorkshop((s) => s.build); const { x, l } = useLang(); const label = useCompatLabel();
  const list = useMemo(() => partsFromBuild(b), [b]); const res = checkCompatibility(list); const order: CompatStatus[] = ['incompatible', 'firmware', 'warning', 'unverified', 'info', 'ok'];
  const cs = cableScore(b);
  if (!Object.keys(b.slots).length) return <p className="p-4 text-sm text-muted">{x('Install at least two parts to see how they work together.', 'Pasang sekurang-kurangnya dua bahagian untuk melihat keserasian.')}</p>;
  return (
    <div className="space-y-4 p-4">
      <p className="text-sm">{x('Estimated peak draw', 'Anggaran kuasa puncak')}: <b className="font-semibold tabular-nums">≈ {Math.round(estimatePeakWatts(list) / 5) * 5} W</b>. <span className="text-muted">{x('An estimate for learning, not an engineering figure.', 'Anggaran untuk pembelajaran, bukan angka kejuruteraan.')}</span></p>
      {b.boardInCase && <p className="text-sm">{x('Cable management', 'Pengurusan kabel')}: <b className="font-semibold tabular-nums">{cs.score}/100</b>{cs.fanHazard.length > 0 && <span className="text-warn"> {x('A loose cable hangs near the fans.', 'Kabel longgar tergantung berhampiran kipas.')}</span>}</p>}
      <ul className="space-y-3">{[...res].sort((p, q) => order.indexOf(p.status) - order.indexOf(q.status)).map((r) => <li key={r.rule} className="flex gap-2.5 text-sm"><Mark tone={compatTone[r.status]} /><div><p className="font-semibold">{l(r.title)}</p><p className="text-muted">{l(r.detail)}</p><span className="sr-only">{label(r.status)}</span></div></li>)}</ul>
    </div>
  );
}

export function useOutcomeLabel() {
  const { x } = useLang();
  return (o: Outcome) => ({
    blocked: x('Power-on blocked for safety', 'Penghidupan disekat demi keselamatan'), 'no-power': x('No power', 'Tiada kuasa'), 'no-start': x('Power is available, but it does not start', 'Kuasa ada, tetapi tidak bermula'),
    'post-fail': x('It starts, but the self-test fails', 'Ia bermula, tetapi ujian kendiri gagal'), 'no-display': x('It runs, but there is no picture', 'Ia berjalan, tetapi tiada paparan'), 'no-boot-device': x('Self-test passes, no bootable device', 'Ujian kendiri lulus, tiada peranti boleh but'),
    installer: x('Setup program is running', 'Program pemasangan sedang berjalan'),
    os: x('Started successfully', 'Berjaya dimulakan'), 'thermal-shutdown': x('Started, then shut down from heat', 'Bermula, kemudian terpadam kerana haba'),
  }[o]);
}

/** Boot result with hints first and the full explanation on request. */
export function DiagnosisPanel({ reveal = 'hints' }: { reveal?: 'hints' | 'none' }) {
  const s = useWorkshop(); const { x, l } = useLang(); const label = useOutcomeLabel(); const [open, setOpen] = useState<Record<string, number>>({});
  const r = s.report;
  if (!r) return <p className="p-4 text-sm text-muted">{x('Press the power button to test the computer. The result appears here.', 'Tekan butang kuasa untuk menguji komputer. Keputusan dipaparkan di sini.')}</p>;
  if (s.step < r.events.length - 1) return <div className="space-y-3 p-4"><h3 className="text-lg">{x('Starting', 'Memulakan')}</h3><BootSteps /></div>;
  const list = [...(r.stoppedBy ? [r.stoppedBy] : []), ...r.faults.map((f) => f.id).filter((f) => f !== r.stoppedBy)];
  const main = r.stoppedBy; const level = main ? open[main] ?? 0 : 0;
  return (
    <div className="space-y-5 p-4" data-testid="diagnosis" data-outcome={r.outcome}>
      <div className="flex gap-2.5"><Mark tone={r.outcome === 'os' || r.outcome === 'installer' ? 'ok' : r.outcome === 'blocked' ? 'warn' : 'err'} className="mt-1.5" /><h3 className="text-lg">{label(r.outcome)}</h3></div>
      <BootSteps />
      <DiagnosticLog />
      {s.running && (r.outcome === 'installer' || s.build.usb === 'installer') && useOs.getState().state && !s.osOpen && <button type="button" className="btn btn-sm" onClick={() => s.set({ osOpen: true })}>{x('Show the monitor', 'Tunjuk monitor')}</button>}
      {r.outcome === 'blocked' && r.stoppedBy === 'no-cooler' && <div className="space-y-2 text-sm"><p>{x('A CPU without a cooler overheats in seconds. The simulator can show you what the protection does. Never try it on real hardware.', 'CPU tanpa penyejuk terlalu panas dalam beberapa saat. Simulator boleh menunjukkan cara perlindungan bertindak. Jangan cuba pada perkakasan sebenar.')}</p><button type="button" className="btn btn-sm" onClick={() => s.power({ allowNoCooler: true })}>{x('Show the thermal simulation', 'Tunjuk simulasi haba')}</button></div>}
      {main && reveal === 'hints' && (
        <div className="space-y-3">
          {hintsFor(main, r.outcome).slice(0, level).map((h, i) => <p key={i} className="text-sm"><b className="font-semibold">{x('Hint', 'Petunjuk')} {i + 1}.</b> {l(h)}</p>)}
          {level < 3 ? <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-sm" onClick={() => setOpen({ ...open, [main]: level + 1 })}>{x('Show hint', 'Tunjuk petunjuk')} {level + 1}</button><button type="button" className="btn btn-sm btn-quiet" onClick={() => setOpen({ ...open, [main]: 4 })}>{x('Explain the fault', 'Terangkan kerosakan')}</button></div>
            : level === 3 ? <button type="button" className="btn btn-sm" onClick={() => setOpen({ ...open, [main]: 4 })}>{x('Explain the fault', 'Terangkan kerosakan')}</button> : <FaultCard id={main} build={s.build} />}
        </div>
      )}
      {reveal === 'hints' && list.filter((f) => f !== main).length > 0 && (r.outcome === 'os' || level >= 4) && (
        <div className="space-y-2 border-t border-line pt-4"><h4 className="font-semibold">{x('Also worth fixing', 'Perlu dibaiki juga')}</h4>{list.filter((f) => f !== main).map((id) => <details key={id} className="text-sm"><summary className="py-1 font-medium">{l(faults[id].title)}</summary><FaultCard id={id} compact /></details>)}</div>
      )}
    </div>
  );
}

export function BootSteps() {
  const s = useWorkshop(); const { l, x } = useLang(); const r = s.report; if (!r) return null;
  return <ol className="space-y-1.5" aria-label={x('Start-up sequence', 'Urutan permulaan')}>{r.events.slice(0, s.step + 1).map((e, i) => <li key={i} className="flex gap-2 text-sm"><Mark tone={e.ok ? 'ok' : 'err'} /><span className={i === s.step ? '' : 'text-muted'}>{l(e.note)}</span></li>)}</ol>;
}

const Part = ({ h, children }: { h: string; children: React.ReactNode }) => <div><dt className="font-semibold">{h}</dt><dd className="text-muted">{children}</dd></div>;

/** The full educational explanation of one fault. */
export function FaultCard({ id, build, compact }: { id: FaultId; build?: BuildConfiguration; compact?: boolean }) {
  const { x, l } = useLang(); const f = faults[id];
  return (
    <article className="space-y-3 text-sm" data-fault={id}>
      {!compact && <h4 className="text-base font-semibold">{l(f.title)}</h4>}
      <dl className="space-y-2.5">
        <Part h={x('What you see', 'Apa yang dilihat')}>{l(f.symptom)}</Part><Part h={x('Root cause', 'Punca')}>{l(f.cause)}</Part><Part h={x('Why it happens', 'Mengapa ia berlaku')}>{l(f.why)}</Part>
        {f.safety && <Part h={x('Safety', 'Keselamatan')}>{l(f.safety)}</Part>}
        <Part h={x('How to repair it', 'Cara membaiki')}>{l(f.repair)}</Part><Part h={x('How to avoid it', 'Cara mengelak')}>{l(f.prevention)}</Part>
      </dl>
      <ul className="grid gap-1">
        {([[f.boots, x('Can still boot', 'Masih boleh but'), x('Cannot boot', 'Tidak boleh but')], [f.bios, x('BIOS can be reached', 'BIOS boleh dicapai'), x('BIOS cannot be reached', 'BIOS tidak boleh dicapai')], [!f.performance, x('No effect on performance', 'Tiada kesan pada prestasi'), x('Reduces performance', 'Mengurangkan prestasi')]] as [boolean, string, string][]).map(([ok, a, z]) => <li key={a} className="flex gap-2"><Mark tone={ok ? 'ok' : 'warn'} />{ok ? a : z}</li>)}
      </ul>
      {build && <DependencyMap build={build} />}
      <Link href={`/academy/${f.lesson}`} className="link">{x('Read the related lesson', 'Baca pelajaran berkaitan')}</Link>
    </article>
  );
}

const NODE: Record<Node, { at: [number, number]; name: L }> = {
  wall: { at: [44, 32], name: { en: 'Wall', ms: 'Dinding' } }, psu: { at: [44, 112], name: { en: 'PSU', ms: 'PSU' } }, button: { at: [44, 196], name: { en: 'Button', ms: 'Butang' } },
  board: { at: [156, 196], name: { en: 'Board', ms: 'Papan' } }, cpu: { at: [156, 112], name: { en: 'CPU', ms: 'CPU' } }, cooler: { at: [156, 32], name: { en: 'Cooler', ms: 'Penyejuk' } },
  ram: { at: [268, 60], name: { en: 'Memory', ms: 'Memori' } }, gpu: { at: [268, 128], name: { en: 'Graphics', ms: 'Grafik' } }, monitor: { at: [268, 196], name: { en: 'Monitor', ms: 'Monitor' } }, storage: { at: [156, 268], name: { en: 'Storage', ms: 'Storan' } },
};

/** Interactive map of what each part needs from the others. */
export function DependencyMap({ build }: { build: BuildConfiguration }) {
  const { x, l } = useLang(); const edges = useMemo(() => dependencies(build), [build]); const [node, setNode] = useState<Node | null>(null);
  const shown = [...new Set(edges.flatMap((e) => [e.from, e.to]))]; const dim = (e: Edge) => node && e.from !== node && e.to !== node;
  const kind = { power: x('power', 'kuasa'), data: x('data', 'data'), cooling: x('cooling', 'penyejukan') }; const list = edges.filter((e) => !node || e.from === node || e.to === node);
  return (
    <figure className="rounded-sm bg-surface p-3">
      <figcaption className="text-sm font-semibold">{x('What depends on what', 'Apa bergantung pada apa')}</figcaption>
      <svg viewBox="0 0 312 300" className="mt-1 w-full" role="group" aria-label={x('Dependency map. Select a part to see its links.', 'Peta kebergantungan. Pilih bahagian untuk melihat pautannya.')}>
        {edges.map((e, i) => { const [a, b] = [NODE[e.from].at, NODE[e.to].at]; return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={e.ok ? 'var(--muted)' : 'var(--err)'} strokeWidth={e.ok ? 1.6 : 2.6} strokeDasharray={e.kind === 'data' ? '6 4' : e.kind === 'cooling' ? '1.5 4' : undefined} strokeLinecap="round" opacity={dim(e) ? 0.15 : 1} />; })}
        {edges.filter((e) => !e.ok).map((e, i) => { const [a, b] = [NODE[e.from].at, NODE[e.to].at]; const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return <g key={i} opacity={dim(e) ? 0.15 : 1}><circle cx={mx} cy={my} r="8" fill="var(--surface)" stroke="var(--err)" strokeWidth="1.6" /><path d={`M${mx - 3} ${my - 3}l6 6m0-6-6 6`} stroke="var(--err)" strokeWidth="1.8" /></g>; })}
        {shown.map((n) => { const [cx, cy] = NODE[n].at; const on = node === n; return <g key={n} role="button" tabIndex={0} aria-pressed={on} aria-label={l(NODE[n].name)} onClick={() => setNode(on ? null : n)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setNode(on ? null : n); } }} className="cursor-pointer"><rect x={cx - 38} y={cy - 15} width="76" height="30" rx="5" fill={on ? 'var(--text)' : 'var(--panel)'} stroke="var(--line)" /><text x={cx} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill={on ? 'var(--bg)' : 'var(--text)'}>{l(NODE[n].name)}</text></g>; })}
      </svg>
      <p className="mb-2 text-xs text-muted">{x('Solid lines carry power, dashed lines carry data, dotted lines carry heat.', 'Garis penuh membawa kuasa, garis putus membawa data, garis titik membawa haba.')}</p>
      <ul className="space-y-1">{list.map((e, i) => <li key={i} className="flex gap-2 text-xs"><Mark tone={e.ok ? 'ok' : 'err'} className="mt-0" /><span>{l(NODE[e.from].name)} {x('to', 'ke')} {l(NODE[e.to].name)}, {kind[e.kind]}: {l(e.label)}</span></li>)}</ul>
    </figure>
  );
}
