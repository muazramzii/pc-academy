'use client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { faults } from '@/data/faults';
import { cases, gpus } from '@/data/hardware';
import { getMission } from '@/data/missions';
import { evaluateBoot } from '@/sim/boot';
import { readyBuild } from '@/sim/build';
import { checkCompatibility, emptyParts } from '@/sim/compat';
import { useHydrated, useLang, useSettings } from '@/store/settings';
import type { Phase } from './HeroStage';
import { Mark, Segmented } from './ui';

const HeroStage = dynamic(() => import('./HeroStage'), { ssr: false });
const PARTS = ['kestrel-5-760', 'aurora-b650', 'ddr5-16-5600', 'breeze-tower-120', 'vantage-g5', 'nvme-1tb', 'volt-650', 'frame-mid'];

function Section({ id, title, children, wideText, head = 'h2' }: { id: Phase; title: string; children: ReactNode; wideText?: boolean; head?: 'h1' | 'h2' }) {
  const H = head;
  return (
    <section data-phase={id} aria-labelledby={`s-${id}`} className="relative flex min-h-[70svh] flex-col justify-end pb-10 pt-[44svh] lg:min-h-[118svh] lg:justify-center lg:py-0">
      <div className={`pointer-events-auto rounded-lg max-lg:border max-lg:border-line max-lg:bg-panel max-lg:p-5 ${wideText ? 'max-w-lg' : 'max-w-md'}`}>
        <H id={`s-${id}`} className={head === 'h1' ? 'text-[2.7rem] leading-[1.02] md:text-6xl' : 'text-4xl md:text-5xl'}>{title}</H>
        {children}
      </div>
    </section>
  );
}

export function Landing() {
  const { x, l } = useLang(); const router = useRouter(); const ready = useHydrated((h) => h.ready); const flat = useSettings((s) => s.flat);
  const [phase, setPhase] = useState<Phase>('hero'); const [wide, setWide] = useState(true); const [shown, setShown] = useState(false);
  const story = useRef<HTMLDivElement>(null); const explode = useRef(0);
  const [plugged, setPlugged] = useState(false); const [gpu, setGpu] = useState('vantage-g5'); const [box, setBox] = useState('frame-mid'); const [pick, setPick] = useState<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)'); const f = () => setWide(mq.matches); f(); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f);
  }, []);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger); const root = story.current!;
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>('[data-phase]').forEach((el) => ScrollTrigger.create({ trigger: el, start: 'top 58%', end: 'bottom 58%', onToggle: (s) => { if (s.isActive) setPhase(el.dataset.phase as Phase); } }));
      const explore = root.querySelector('[data-phase=explore]')!; const build = root.querySelector('[data-phase=build]')!;
      const clamp = gsap.utils.clamp(0, 1);
      ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: () => {
        const h = window.innerHeight;
        explode.current = clamp((h * 0.8 - explore.getBoundingClientRect().top) / (h * 0.7)) * (1 - clamp((h * 0.85 - build.getBoundingClientRect().top) / (h * 0.7)));
      } });
    }, root);
    return () => ctx.revert();
  }, []);

  const build = useMemo(() => {
    const b = readyBuild({ gpu: phase === 'fit' ? gpu : 'vantage-g5' });
    for (const s of ['monitor', 'keyboard', 'mouse'] as const) delete b.slots[s];
    for (const c of ['monitorPower', 'display', 'keyboard', 'mouse', 'ac'] as const) b.cables[c] = 'off';
    if (phase === 'mistake' && !plugged) b.cables.eps1 = 'off';
    return b;
  }, [phase, gpu, plugged]);
  const result = useMemo(() => { const b = readyBuild(); if (!plugged) b.cables.eps1 = 'off'; return evaluateBoot(b); }, [plugged]);
  const card = gpus.find((g) => g.id === gpu)!; const limit = cases.find((c) => c.id === box)!; const clear = checkCompatibility({ ...emptyParts(), gpu, case: box }).find((r) => r.rule === 'gpu-length' || r.parts.includes('gpu'));
  const fits = card.size.l <= limit.maxGpuMm;
  const quiz = [
    { t: x('It restarts the computer', 'Ia memulakan semula komputer'), why: x('A restart needs working memory too.', 'Permulaan semula juga memerlukan memori.') },
    { t: x('It stops during the self-test', 'Ia berhenti semasa ujian kendiri'), ok: true, why: x('Right. The CPU has nowhere to load the start-up program, so memory initialisation fails.', 'Betul. CPU tiada tempat untuk memuatkan program permulaan, jadi permulaan memori gagal.') },
    { t: x('It starts, but runs slowly', 'Ia bermula, tetapi perlahan'), why: x('Too little memory is slow. No memory at all stops the start.', 'Memori yang sedikit menyebabkan perlahan. Tiada memori langsung menghentikan permulaan.') },
  ];
  const cta = <div className="mt-8 flex flex-wrap gap-3"><Link href="/build" className="btn btn-primary btn-lg">{x('Start building', 'Mula membina')}</Link><Link href="/demo" className="btn btn-lg">{x('Try interactive demo', 'Cuba demo interaktif')}</Link></div>;
  const text = 'mt-5 text-lg text-muted';

  return (
    <div ref={story} className="relative" data-phase-now={phase}>
      <div className="sticky top-16 z-0 h-[calc(100svh-4rem)] max-lg:h-[46svh]" aria-hidden={flat || undefined}>
        {ready && !flat && <HeroStage phase={phase} wide={wide} onReady={() => setShown(true)} build={build} explode={explode} turning={phase === 'hero' || phase === 'ready' || phase === 'diagnose'} panel={phase === 'hero' || phase === 'test' || phase === 'ready'}
          on={phase === 'ready' || phase === 'test' || phase === 'mistake'} led={phase === 'mistake' && !plugged ? 'CPU' : null} clearance={phase === 'fit' ? { gpu: card.size.l, limit: limit.maxGpuMm, fits } : null} />}
        {ready && !flat && !shown && <span className="sr-only">{x('The 3D view is loading.', 'Paparan 3D sedang dimuatkan.')}</span>}
      </div>
      <div className="pointer-events-none relative z-10 -mt-[calc(100svh-4rem)] max-lg:-mt-[46svh]">
        <div className="wrap">
          <Section id="hero" head="h1" title={x('Build. Learn. Diagnose.', 'Bina. Belajar. Diagnosis.')} wideText>
            <p className={text}>{x('Assemble a desktop computer in 3D, break it on purpose, and work out what went wrong. PC Academy is free and needs no account.', 'Pasang komputer meja dalam 3D, rosakkan dengan sengaja, dan cari puncanya. PC Academy percuma dan tidak memerlukan akaun.')}</p>
            {cta}
          </Section>

          <Section id="explore" title={x('Explore every component', 'Teroka setiap komponen')}>
            <p className={text}>{x('Turn each part around, open it up, and read what it does, what it needs and what happens without it.', 'Putar setiap bahagian, leraikannya, dan baca fungsinya, keperluannya dan akibat tanpanya.')}</p>
            <ul className="mt-6 flex flex-wrap gap-2">{PARTS.map((id, i) => <li key={id}><Link className="btn btn-sm" href={`/explorer?part=${id}`}>{[x('CPU', 'CPU'), x('Motherboard', 'Papan induk'), x('Memory', 'Memori'), x('Cooler', 'Penyejuk'), x('Graphics card', 'Kad grafik'), x('Storage', 'Storan'), x('Power supply', 'Bekalan kuasa'), x('Case', 'Casis')][i]}</Link></li>)}</ul>
          </Section>

          <Section id="build" title={x('Build your first PC', 'Bina PC pertama anda')}>
            <p className={text}>{x('The guided build has 17 stages. You open the socket, line up the notch and press until the clips close. If a part is the wrong way round, it does not go in, and the guide tells you why.', 'Binaan berpandu mempunyai 17 peringkat. Anda membuka soket, menyejajarkan takuk dan menekan sehingga klip tertutup. Jika bahagian terbalik, ia tidak masuk, dan panduan memberitahu sebabnya.')}</p>
            <Link href="/build" className="btn mt-6">{x('Open the guided build', 'Buka binaan berpandu')}</Link>
          </Section>

          <Section id="mistake" title={x('Learn from your mistakes', 'Belajar daripada kesilapan')}>
            <p className={text}>{x('This computer has every part it needs. One cable was forgotten.', 'Komputer ini mempunyai setiap bahagian yang diperlukan. Satu kabel terlupa.')}</p>
            <div className="mt-6 rounded-md bg-surface p-4" aria-live="polite">
              <p className="flex gap-2.5 font-semibold"><Mark tone={plugged ? 'ok' : 'err'} />{plugged ? x('It starts to the desktop', 'Ia bermula sehingga ke desktop') : l(faults.eps.symptom)}</p>
              <p className="mt-1.5 text-sm text-muted">{plugged ? x('With 12 V at the socket, the CPU runs the self-test and hands over to the operating system.', 'Dengan 12 V pada soket, CPU menjalankan ujian kendiri dan menyerahkan kepada sistem pengendalian.') : l(result.events.find((e) => !e.ok)?.note ?? faults.eps.cause)}</p>
              <button type="button" className="btn mt-4" onClick={() => setPlugged(!plugged)}>{plugged ? x('Unplug the CPU power cable', 'Cabut kabel kuasa CPU') : x('Plug in the CPU power cable', 'Palam kabel kuasa CPU')}</button>
            </div>
          </Section>

          <Section id="diagnose" title={x('Diagnose real-world problems', 'Diagnosis masalah dunia sebenar')} wideText>
            <p className={text}>{x('Take a customer’s complaint, inspect the machine, repair it, and prove it by starting it up.', 'Terima aduan pelanggan, periksa mesin, baiki, dan buktikan dengan menghidupkannya.')}</p>
            <ul className="mt-6 divide-y divide-line border-y border-line">{['silent-computer', 'slow-memory', 'sometimes'].map((id) => { const m = getMission(id)!; return <li key={id}><Link href={`/troubleshoot/${id}`} className="block py-4 hover:bg-surface"><span className="block font-semibold">{l(m.title)}</span><span className="mt-0.5 block text-muted">“{l(m.complaint)}”</span></Link></li>; })}</ul>
            <Link href="/troubleshoot" className="btn mt-6">{x('See all 25 missions', 'Lihat semua 25 misi')}</Link>
          </Section>

          <Section id="fit" title={x('Master hardware compatibility', 'Kuasai keserasian perkakasan')}>
            <p className={text}>{x('A card can have the right connector and still be too long for the case.', 'Kad boleh mempunyai penyambung yang betul tetapi masih terlalu panjang untuk casis.')}</p>
            <div className="mt-6 space-y-3">
              <Segmented label={x('Graphics card', 'Kad grafik')} value={gpu} onChange={setGpu} options={['vantage-g5', 'vantage-g7', 'vantage-g9'].map((id) => ({ value: id, label: `${gpus.find((g) => g.id === id)!.size.l} mm` }))} />
              <br /><Segmented label={x('Case', 'Casis')} value={box} onChange={setBox} options={['frame-mid', 'frame-micro'].map((id) => ({ value: id, label: cases.find((c) => c.id === id)!.name }))} />
              <p className="flex gap-2.5" aria-live="polite"><Mark tone={fits ? 'ok' : 'err'} /><span><b className="font-semibold">{fits ? x('It fits.', 'Ia muat.') : x('It does not fit.', 'Ia tidak muat.')}</b> <span className="text-muted">{clear ? l(clear.detail) : ''}</span></span></p>
            </div>
            <Link href="/compatibility" className="btn mt-6">{x('Check a full parts list', 'Semak senarai bahagian penuh')}</Link>
          </Section>

          <Section id="test" title={x('Test your knowledge', 'Uji pengetahuan anda')}>
            <fieldset className="mt-5"><legend className="text-lg text-muted">{x('What does a computer do when it has no memory installed?', 'Apa yang berlaku pada komputer tanpa memori?')}</legend>
              <div className="mt-4 space-y-2">{quiz.map((q, i) => <button key={i} type="button" aria-pressed={pick === i} onClick={() => setPick(i)} className="btn w-full justify-start text-left">{q.t}</button>)}</div></fieldset>
            <p className="mt-4 flex min-h-12 gap-2.5" aria-live="polite">{pick !== null && <><Mark tone={quiz[pick].ok ? 'ok' : 'err'} /><span>{quiz[pick].why}</span></>}</p>
            <Link href="/challenges" className="btn mt-2">{x('Go to the challenge center', 'Ke pusat cabaran')}</Link>
          </Section>

          <Section id="ready" title={x('Ready when you are', 'Sedia apabila anda sedia')}>
            <p className={text}>{x('Your progress is saved in this browser as you go.', 'Kemajuan anda disimpan dalam pelayar ini.')}</p>
            {cta}
            <button type="button" className="link mt-5 text-sm" onClick={() => router.push('/about')}>{x('How the simulation works', 'Cara simulasi berfungsi')}</button>
          </Section>
        </div>
      </div>
    </div>
  );
}
