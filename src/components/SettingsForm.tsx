'use client';
import { play } from '@/lib/sound';
import { useSettings, useLang, type Quality } from '@/store/settings';
import { Segmented, Toggle } from './ui';

const Row = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-3"><div className="max-w-sm"><p className="font-semibold">{label}</p>{hint && <p className="text-sm text-muted">{hint}</p>}</div>{children}</div>
);

export function SettingsForm({ page }: { page?: boolean }) {
  const H = page ? 'h2' : 'h3'; const s = useSettings(); const { x } = useLang();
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
        <Row label={x('Motion', 'Pergerakan')}><Segmented label={x('Motion', 'Pergerakan')} value={s.motion} onChange={(motion) => s.set({ motion })} options={[{ value: 'system', label: x('Match device', 'Ikut peranti') }, { value: 'reduced', label: x('Reduced', 'Kurang') }, { value: 'full', label: x('Full', 'Penuh') }]} /></Row>
        <Toggle checked={s.ghosts} onChange={(ghosts) => s.set({ ghosts })} label={x('Placement guides', 'Panduan penempatan')} hint={x('Outlines where a part fits, in green, or does not, in red.', 'Menandakan tempat bahagian muat dengan hijau, atau tidak muat dengan merah.')} />
        <Toggle checked={s.flat} onChange={(flat) => s.set({ flat })} label={x('Use the 2D list view', 'Guna paparan senarai 2D')} hint={x('Every assembly task works without 3D, with a keyboard or a screen reader.', 'Setiap tugasan pemasangan berfungsi tanpa 3D, dengan papan kekunci atau pembaca skrin.')} />
      </div></section>
      <section aria-labelledby="set-sound"><H id="set-sound" className="text-xl">{x('Sound', 'Bunyi')}</H><div className="mt-2 divide-y divide-line">
        <Toggle checked={!s.muted} onChange={(on) => s.set({ muted: !on })} label={x('Sound effects', 'Kesan bunyi')} />
        <Row label={x('Volume', 'Kelantangan')}><div className="flex items-center gap-3"><input type="range" min={0} max={1} step={0.05} value={s.volume} disabled={s.muted} onChange={(e) => s.set({ volume: Number(e.target.value) })} aria-label={x('Volume', 'Kelantangan')} className="w-44 accent-[var(--accent)]" /><button type="button" className="btn btn-sm" disabled={s.muted} onClick={() => play('snap')}>{x('Test', 'Uji')}</button></div></Row>
        <Toggle checked={s.captions} onChange={(captions) => s.set({ captions })} label={x('Captions', 'Sari kata')} hint={x('Describes beeps, fans and start-up events in text.', 'Menerangkan bunyi bip, kipas dan peristiwa permulaan dalam teks.')} />
      </div></section>
    </div>
  );
}
