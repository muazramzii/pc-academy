'use client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { faults } from '@/data/faults';
import { cases, gpus } from '@/data/hardware';
import { LAST, TEARDOWN } from '@/data/teardown';
import { getMission } from '@/data/missions';
import { evaluateBoot } from '@/sim/boot';
import { applyAction } from '@/sim/assembly';
import { airBuild, airDefault, readAirflow, type AirConfig } from '@/sim/airlab';
import { readyBuild } from '@/sim/build';
import { checkCompatibility, emptyParts } from '@/sim/compat';
import { steadyState } from '@/sim/thermal';
import type { FanSlot, L } from '@/sim/types';
import { wake } from '@/scene/pulse';
import { prefersReducedMotion, useHydrated, useLang, useSettings } from '@/store/settings';
import { FanMap, useFanNames } from './FanMap';
import type { Phase } from './HeroStage';
import { Mark, Segmented } from './ui';

const HeroStage = dynamic(() => import('./HeroStage'), { ssr: false });
const HERO_RAM = 'ddr5-32-6000';
const LONE = ['monitor', 'keyboard', 'mouse'] as const; const LONE_CABLES = ['monitorPower', 'display', 'keyboard', 'mouse', 'ac'] as const;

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
  const story = useRef<HTMLDivElement>(null); const along = useRef(0); const [stop, setStop] = useState(0); const [closed, setClosed] = useState(true);
  const [module, setModule] = useState<{ turned: boolean; seated: boolean; note: L | null; ok: boolean }>({ turned: false, seated: false, note: null, ok: false });
  const [air, setAir] = useState<AirConfig>({ ...airDefault, gpu: 'vantage-g5' }); const [fan, setFan] = useState<FanSlot | null>(null); const fanNames = useFanNames();
  const [plugged, setPlugged] = useState(false); const [gpu, setGpu] = useState('vantage-g5'); const [box, setBox] = useState('frame-mid'); const [pick, setPick] = useState<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)'); const f = () => setWide(mq.matches); f(); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f);
  }, []);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger); const root = story.current!;
    const ctx = gsap.context(() => {
      root.querySelectorAll<HTMLElement>('[data-phase]').forEach((el) => ScrollTrigger.create({ trigger: el, start: 'top 58%', end: 'bottom 58%', onToggle: (s) => { if (s.isActive) setPhase(el.dataset.phase as Phase); } }));
      const explore = root.querySelector<HTMLElement>('[data-phase=explore]')!;
      ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: () => {
        const r = explore.getBoundingClientRect(); const room = r.height - window.innerHeight;
        along.current = room > 40 ? gsap.utils.clamp(0, LAST, (-r.top / room) * LAST) : 0;
        setStop(Math.round(along.current)); wake();
      } });
    }, root);
    return () => ctx.revert();
  }, []);
  useEffect(() => { ScrollTrigger.refresh(); }, [flat]);
  /** Scrolls the page to one stop of the teardown. */
  const jump = (n: number) => { const el = story.current!.querySelector<HTMLElement>('[data-phase=explore]')!; const top = el.getBoundingClientRect().top + window.scrollY; window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * n) / LAST, behavior: prefersReducedMotion() ? 'auto' : 'smooth' }); };
  const press = () => { const b = readyBuild(); delete b.slots.dimm4; b.psuSwitch = false; const r = applyAction(b, { type: 'install', slot: 'dimm4', id: HERO_RAM, turns: module.turned ? 0 : 2 }, { powered: false, strict: true }); setModule((m) => ({ ...m, seated: r.ok, ok: r.ok, note: r.ok ? { en: 'It goes in and both clips close. The notch only allows one direction, so it can never be fitted the wrong way.', ms: 'Ia masuk dan kedua-dua klip tertutup. Takuk hanya membenarkan satu arah, jadi ia tidak boleh dipasang secara terbalik.' } : r.message })); };

  const build = useMemo(() => {
    const b = phase === 'air' ? airBuild(air) : readyBuild({ gpu: phase === 'fit' ? gpu : 'vantage-g5', ram: HERO_RAM });
    if (phase === 'air') { b.slots.psu!.id = 'volt-650'; b.slots.dimm2!.id = b.slots.dimm4!.id = HERO_RAM; }
    for (const s of LONE) delete b.slots[s];
    for (const c of LONE_CABLES) b.cables[c] = 'off';
    if (phase === 'mistake' && !plugged) b.cables.eps1 = 'off';
    // Half built, so that nothing hides the memory slots.
    if (phase === 'build') { delete b.slots.cooler; delete b.slots.pcie1; b.cables.cpuFan = b.cables.gpuPower = 'off'; }
    return b;
  }, [phase, gpu, plugged, air]);
  const flow = useMemo(() => { const b = airBuild(air); return { ...readAirflow(b), ...steadyState(b, 'gaming') }; }, [air]);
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
        {ready && !flat && <HeroStage phase={phase} wide={wide} spread={stop === 6} onReady={() => setShown(true)} build={build} along={along} turning={phase === 'hero' || phase === 'ready' || phase === 'diagnose'} panel={phase === 'hero' ? closed : phase === 'explore' || phase === 'test' || phase === 'ready' || (phase === 'air' && air.panel)} onPanel={() => setClosed(!closed)}
          on={phase === 'hero' || phase === 'ready' || phase === 'test' || phase === 'mistake' || phase === 'air'} led={phase === 'mistake' && !plugged ? 'CPU' : null} clearance={phase === 'fit' ? { gpu: card.size.l, limit: limit.maxGpuMm, fits } : null}
          air={phase === 'air'} module={phase === 'build' ? { turned: module.turned, seated: module.seated } : null} onPart={(id) => router.push(`/explorer?part=${id}`)} />}
        {ready && !flat && !shown && <span className="sr-only">{x('The 3D view is loading.', 'Paparan 3D sedang dimuatkan.')}</span>}
      </div>
      <div className="pointer-events-none relative z-10 -mt-[calc(100svh-4rem)] max-lg:-mt-[46svh]">
        <div className="wrap">
          <Section id="hero" head="h1" title={x('Build. Learn. Diagnose.', 'Bina. Belajar. Diagnosis.')} wideText>
            <p className={text}>{x('Assemble a desktop computer in 3D, break it on purpose, and work out what went wrong. PC Academy is free and needs no account.', 'Pasang komputer meja dalam 3D, rosakkan dengan sengaja, dan cari puncanya. PC Academy percuma dan tidak memerlukan akaun.')}</p>
            {cta}
          </Section>

          <section data-phase="explore" aria-labelledby="s-explore" className={flat ? 'relative py-24' : 'relative h-[440svh] lg:h-[480svh]'}>
            <div className={flat ? '' : 'sticky top-[47svh] flex max-h-[53svh] flex-col justify-start lg:top-16 lg:h-[calc(100svh-4rem)] lg:max-h-none lg:justify-center'}>
              <div className="pointer-events-auto max-w-md rounded-lg max-lg:border max-lg:border-line max-lg:bg-panel max-lg:p-5">
                <h2 id="s-explore" className="text-3xl md:text-5xl">{x('See what is inside', 'Lihat apa di dalamnya')}</h2>
                {flat ? <ol className="mt-6 space-y-4">{TEARDOWN.slice(1, -1).map((q) => <li key={q.id}><Link className="link font-semibold" href={`/explorer?part=${q.part}`}>{l(q.name)}</Link><p className="text-muted">{l(q.about)}</p></li>)}</ol> : <>
                  <ol className="mt-6 max-lg:flex max-lg:gap-1.5" aria-label={x('Steps', 'Langkah')} data-testid="teardown" data-stop={stop}>{TEARDOWN.map((q, i) => (
                    <li key={q.id} className="max-lg:flex-1">
                      <button type="button" aria-current={stop === i ? 'step' : undefined} aria-label={l(q.name)} onClick={() => jump(i)} className="group flex w-full items-center gap-3 rounded-sm py-1 text-left max-lg:h-8">
                        <span aria-hidden="true" className={`h-1 rounded-full transition-all max-lg:w-full lg:h-[3px] ${stop === i ? 'bg-accent lg:w-8' : i < stop ? 'bg-muted lg:w-4' : 'bg-line lg:w-4'}`} />
                        <span className={`max-lg:hidden ${stop === i ? 'text-xl font-semibold' : 'text-muted group-hover:text-text'}`}>{l(q.name)}</span>
                      </button>
                    </li>))}</ol>
                  <div className="min-h-32 lg:mt-5" aria-live="polite"><p className="text-xl font-semibold lg:hidden">{l(TEARDOWN[stop].name)}</p><p className="text-lg text-muted max-lg:mt-1 max-lg:text-base">{l(TEARDOWN[stop].about)}</p>
                    {TEARDOWN[stop].part ? <Link href={`/explorer?part=${TEARDOWN[stop].part}`} className="btn btn-sm mt-4">{x('Look at it closely', 'Lihat dengan dekat')}</Link> : <Link href="/explorer" className="btn btn-sm mt-4">{x('Explore all components', 'Teroka semua komponen')}</Link>}</div></>}
              </div>
            </div>
          </section>

          <Section id="build" title={x('Build your first PC', 'Bina PC pertama anda')}>
            <p className={text}>{x('This one is half built. The first memory module is in. Which way round does the second go?', 'Komputer ini separuh siap. Modul memori pertama sudah dipasang. Arah mana yang betul untuk yang kedua?')}</p>
            <div className="mt-6 flex flex-wrap gap-2" data-testid="module" data-seated={module.seated}>
              {module.seated ? <button type="button" className="btn" onClick={() => setModule({ turned: false, seated: false, note: null, ok: false })}>{x('Take it out again', 'Keluarkan semula')}</button>
                : <><button type="button" className="btn" onClick={() => setModule((m) => ({ ...m, turned: !m.turned, note: null }))}>{x('Turn it around', 'Terbalikkan')}</button><button type="button" className="btn" onClick={press}>{x('Press it in', 'Tekan masuk')}</button></>}</div>
            <p className="mt-4 flex min-h-18 gap-2.5" aria-live="polite">{module.note ? <><Mark tone={module.ok ? 'ok' : 'err'} /><span>{l(module.note)}</span></> : <span className="text-muted">{module.turned ? x('The notch now faces the other way.', 'Takuk kini menghadap arah lain.') : x('Compare the notch in the gold contacts with the ridge in the slot.', 'Bandingkan takuk pada sesentuh emas dengan rabung dalam slot.')}</span>}</p>
            <p className="mt-3 text-muted">{x('The guided build has 17 stages like this one, from an empty desk to the first start.', 'Binaan berpandu mempunyai 17 peringkat seperti ini, dari meja kosong hingga permulaan pertama.')}</p>
            <Link href="/build" className="btn mt-5">{x('Open the guided build', 'Buka binaan berpandu')}</Link>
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

          <Section id="air" title={x('Steer the air', 'Kawal aliran udara')} wideText>
            <p className={text}>{x('Press a fan to turn it around, and see what it does to the temperature during a game.', 'Tekan kipas untuk menterbalikkannya, dan lihat kesannya pada suhu semasa bermain permainan.')}</p>
            <div className="mt-5 max-w-sm rounded-md max-lg:max-w-none lg:bg-panel/90 lg:p-3"><FanMap fans={air.fans} panel={air.panel} value={fan} heat={flow.caseC} onPick={(f) => { setFan(f); setAir((a) => ({ ...a, fans: { ...a.fans, [f]: { ...a.fans[f], on: true, dir: a.fans[f].dir === 'intake' ? 'exhaust' : 'intake' } } })); }} /></div>
            <div aria-live="polite" data-testid="home-air" data-path={flow.path}><p className="mt-4 font-semibold">{l(flow.title)}</p><p className="mt-1 text-muted">{x(`Air inside ${Math.round(flow.caseC)} °C, CPU ${Math.round(flow.cpuC)} °C, graphics card ${Math.round(flow.gpuC)} °C.`, `Udara di dalam ${Math.round(flow.caseC)} °C, CPU ${Math.round(flow.cpuC)} °C, kad grafik ${Math.round(flow.gpuC)} °C.`)} {fan && x(`${fanNames[fan]} fan: ${air.fans[fan].dir === 'intake' ? 'blows in' : 'blows out'}.`, `Kipas ${fanNames[fan].toLowerCase()}: ${air.fans[fan].dir === 'intake' ? 'meniup masuk' : 'meniup keluar'}.`)}</p></div>
            <div className="mt-5 flex flex-wrap gap-2"><Link href="/airflow" className="btn">{x('Open the airflow lab', 'Buka makmal aliran udara')}</Link><button type="button" className="btn btn-quiet" onClick={() => { setAir({ ...airDefault, gpu: 'vantage-g5' }); setFan(null); }}>{x('Reset the fans', 'Set semula kipas')}</button></div>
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
            <button type="button" className="link mt-3 min-h-10 text-sm" onClick={() => router.push('/about')}>{x('How the simulation works', 'Cara simulasi berfungsi')}</button>
          </Section>
        </div>
      </div>
    </div>
  );
}
