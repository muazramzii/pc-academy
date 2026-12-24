'use client';
import { play, startFan, stopFan } from '@/lib/sound';
import { useWorkshop } from '@/store/workshop';
import { useSettings, useLang, type PlaceId, type Quality } from '@/store/settings';
import { PLACES } from '@/scene/views';
import { Segmented, Toggle } from './ui';

const Row = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-3"><div className="max-w-sm"><p className="font-semibold">{label}</p>{hint && <p className="text-sm text-muted">{hint}</p>}</div>{children}</div>
);

function Range({ label, hint, value, off, onChange, test, min = 0, max = 1, text }: { label: string; hint?: string; value: number; off?: boolean; onChange: (v: number) => void; test?: () => void; min?: number; max?: number; text?: string }) {
  const { x } = useLang();
  return <Row label={label} hint={hint}><div className="flex items-center gap-3"><input type="range" min={min} max={max} step={0.05} value={value} disabled={off} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} className="w-44 accent-[var(--accent)]" /><span className="w-11 text-right text-sm tabular-nums text-muted">{text ?? `${Math.round(value * 100)}%`}</span>{test && <button type="button" className="btn btn-sm" disabled={off} onClick={test}>{x('Test', 'Uji')}<span className="sr-only">: {label}</span></button>}</div></Row>;
}

export function SettingsForm({ page }: { page?: boolean }) {
  const H = page ? 'h2' : 'h3'; const s = useSettings(); const { x, l } = useLang();
  return (
    <div className="space-y-8">
      <section aria-labelledby="set-look"><H id="set-look" className="text-xl">{x('Language and appearance', 'Bahasa dan paparan')}</H><div className="mt-2 divide-y divide-line">
        <Row label={x('Language', 'Bahasa')}><Segmented label={x('Language', 'Bahasa')} value={s.lang} onChange={(lang) => s.set({ lang })} options={[{ value: 'en', label: 'English' }, { value: 'ms', label: 'Bahasa Melayu' }]} /></Row>
        <Row label={x('Theme', 'Tema')}><Segmented label={x('Theme', 'Tema')} value={s.theme} onChange={(theme) => s.set({ theme })} options={[{ value: 'dark', label: x('Dark', 'Gelap') }, { value: 'light', label: x('Light', 'Cerah') }]} /></Row>
        <Row label={x('Text size', 'Saiz teks')}><Segmented label={x('Text size', 'Saiz teks')} value={String(s.textScale)} onChange={(v) => s.set({ textScale: Number(v) })} options={[{ value: '0.9', label: '90%' }, { value: '1', label: '100%' }, { value: '1.15', label: '115%' }, { value: '1.3', label: '130%' }]} /></Row>
        <Toggle checked={s.highContrast} onChange={(highContrast) => s.set({ highContrast })} label={x('High contrast', 'Kontras tinggi')} />
        <Toggle checked={s.advanced} onChange={(advanced) => s.set({ advanced })} label={x('Show technical details', 'Tunjuk butiran teknikal')} hint={x('Adds deeper notes to the explorer and to part information.', 'Menambah nota lebih mendalam pada peneroka dan maklumat bahagian.')} />
      </div></section>
      <section aria-labelledby="set-3d"><H id="set-3d" className="text-xl">{x('3D view', 'Paparan 3D')}</H><div className="mt-2 divide-y divide-line">
        <Row label={x('Graphics quality', 'Kualiti grafik')} hint={x('Choose Low on older laptops. Resolution also adapts on its own when the frame rate drops.', 'Pilih Rendah pada komputer riba lama. Resolusi juga menyesuaikan diri apabila kadar bingkai menurun.')}>
          <Segmented<Quality | 'auto'> label={x('Graphics quality', 'Kualiti grafik')} value={s.quality} onChange={(quality) => s.set({ quality })} options={[{ value: 'auto', label: x('Auto', 'Auto') }, { value: 'low', label: x('Low', 'Rendah') }, { value: 'medium', label: x('Medium', 'Sederhana') }, { value: 'high', label: x('High', 'Tinggi') }, { value: 'ultra', label: x('Ultra', 'Ultra') }]} /></Row>
        <Row label={x('Lighting inside the case', 'Lampu dalam casis')}><Segmented label={x('Lighting inside the case', 'Lampu dalam casis')} value={s.rgb} onChange={(rgb) => s.set({ rgb })} options={[{ value: 'off', label: x('Off', 'Mati') }, { value: 'white', label: x('White', 'Putih') }, { value: 'spectrum', label: x('Colours', 'Warna') }]} /></Row>
        <Row label={x('Room', 'Bilik')}><Segmented label={x('Room', 'Bilik')} value={s.place} onChange={(place) => s.set({ place })} options={(Object.keys(PLACES) as PlaceId[]).map((id) => ({ value: id, label: l(PLACES[id].name) }))} /></Row>
        <Range label={x('Desk lamp', 'Lampu meja')} value={s.lamp} onChange={(lamp) => s.set({ lamp })} />
        <Range label={x('Camera speed', 'Kelajuan kamera')} value={s.sensitivity} min={0.4} max={2} text={`${s.sensitivity.toFixed(1)}×`} onChange={(sensitivity) => s.set({ sensitivity })} />
        <Row label={x('Motion', 'Pergerakan')}><Segmented label={x('Motion', 'Pergerakan')} value={s.motion} onChange={(motion) => s.set({ motion })} options={[{ value: 'system', label: x('Match device', 'Ikut peranti') }, { value: 'reduced', label: x('Reduced', 'Kurang') }, { value: 'full', label: x('Full', 'Penuh') }]} /></Row>
        <Toggle checked={s.ghosts} onChange={(ghosts) => s.set({ ghosts })} label={x('Placement guides', 'Panduan penempatan')} hint={x('Outlines where a part fits, in green, or does not, in red.', 'Menandakan tempat bahagian muat dengan hijau, atau tidak muat dengan merah.')} />
        <Toggle checked={s.flat} onChange={(flat) => s.set({ flat })} label={x('Use the 2D list view', 'Guna paparan senarai 2D')} hint={x('Every assembly task works without 3D, with a keyboard or a screen reader.', 'Setiap tugasan pemasangan berfungsi tanpa 3D, dengan papan kekunci atau pembaca skrin.')} />
      </div></section>
      <section aria-labelledby="set-sound"><H id="set-sound" className="text-xl">{x('Sound', 'Bunyi')}</H><div className="mt-2 divide-y divide-line">
        <Toggle checked={!s.muted} onChange={(on) => s.set({ muted: !on })} label={x('Sound effects', 'Kesan bunyi')} />
        <Range label={x('Volume', 'Kelantangan')} hint={x('Sets everything at once.', 'Menetapkan semuanya sekali gus.')} value={s.volume} off={s.muted} onChange={(volume) => s.set({ volume })} />
        <Range label={x('Tools and parts', 'Alat dan bahagian')} hint={x('Clips, screws, plugs and notifications.', 'Klip, skru, palam dan pemberitahuan.')} value={s.effects} off={s.muted} onChange={(effects) => s.set({ effects })} test={() => play('ram')} />
        <Range label={x('Running computer', 'Komputer berjalan')} hint={x('Fans. They follow the simulated speed.', 'Kipas. Ia mengikut kelajuan simulasi.')} value={s.ambient} off={s.muted} onChange={(ambient) => s.set({ ambient })} test={() => { if (useWorkshop.getState().running) return; startFan(0.7); setTimeout(() => { if (!useWorkshop.getState().running) stopFan(); }, 1500); }} />
        <Toggle checked={s.captions} onChange={(captions) => s.set({ captions })} label={x('Captions', 'Sari kata')} hint={x('Describes beeps, fans and start-up events in text.', 'Menerangkan bunyi bip, kipas dan peristiwa permulaan dalam teks.')} />
      </div></section>
    </div>
  );
}
