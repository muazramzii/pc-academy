'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { L } from '@/sim/types';
import { useLang, useSettings } from '@/store/settings';
import { Logo } from './sim/Simulator';

const t = (en: string, ms: string): L => ({ en, ms });
interface Item { href: string; name: L; about: L }
export const NAV: { id: string; name: L; items: Item[] }[] = [
  { id: 'build', name: t('Build', 'Bina'), items: [
    { href: '/demo', name: t('Interactive demo', 'Demo interaktif'), about: t('Assemble a computer in about four minutes', 'Pasang komputer dalam kira-kira empat minit') },
    { href: '/build', name: t('Guided build', 'Binaan berpandu'), about: t('17 stages, from safety to first boot', '17 peringkat, dari keselamatan ke but pertama') },
    { href: '/workshop', name: t('Free build workshop', 'Bengkel binaan bebas'), about: t('Any parts, any order, real consequences', 'Mana-mana bahagian, mana-mana urutan, akibat sebenar') },
    { href: '/os-install', name: t('System installation', 'Pemasangan sistem'), about: t('From an installer stick to a working desktop', 'Dari pemacu USB pemasang ke desktop yang berfungsi') },
    { href: '/compatibility', name: t('Compatibility lab', 'Makmal keserasian'), about: t('Check whether parts work together', 'Semak sama ada bahagian serasi') },
    { href: '/budget', name: t('PC budget builder', 'Perancang bajet PC'), about: t('Plan a computer in ringgit', 'Rancang komputer dalam ringgit') },
  ] },
  { id: 'diagnose', name: t('Diagnose', 'Diagnosis'), items: [
    { href: '/troubleshoot', name: t('Troubleshooting lab', 'Makmal penyelesaian masalah'), about: t('25 broken computers to repair', '25 komputer rosak untuk dibaiki') },
    { href: '/career', name: t('Repair shop', 'Kedai pembaikan'), about: t('Work through customer jobs, from trainee to master', 'Selesaikan tugas pelanggan, dari pelatih ke pakar') },
    { href: '/bios', name: t('BIOS and boot simulator', 'Simulator BIOS dan but'), about: t('Follow the start-up sequence step by step', 'Ikuti urutan permulaan langkah demi langkah') },
    { href: '/airflow', name: t('Airflow lab', 'Makmal aliran udara'), about: t('Turn fans and watch the temperatures react', 'Pusingkan kipas dan lihat suhu bertindak balas') },
    { href: '/performance', name: t('Performance lab', 'Makmal prestasi'), about: t('Heat, power and bottlenecks under load', 'Haba, kuasa dan kekangan semasa beban') },
  ] },
  { id: 'learn', name: t('Learn', 'Belajar'), items: [
    { href: '/academy', name: t('Learning academy', 'Akademi pembelajaran'), about: t('Three paths and ten courses with exercises', 'Tiga laluan dan sepuluh kursus dengan latihan') },
    { href: '/explorer', name: t('Hardware explorer', 'Peneroka perkakasan'), about: t('Turn every part around and take it apart', 'Putar setiap bahagian dan leraikan') },
    { href: '/glossary', name: t('Hardware glossary', 'Glosari perkakasan'), about: t('Short definitions of common terms', 'Takrifan ringkas istilah biasa') },
  ] },
  { id: 'progress', name: t('Progress', 'Kemajuan'), items: [
    { href: '/challenges', name: t('Challenge center', 'Pusat cabaran'), about: t('Tests of skill with a score', 'Ujian kemahiran dengan skor') },
    { href: '/achievements', name: t('Achievements', 'Pencapaian'), about: t('What you have earned and what is left', 'Apa yang diperoleh dan yang belum') },
    { href: '/progress', name: t('Learning progress', 'Kemajuan pembelajaran'), about: t('Lessons, stages, scores and records', 'Pelajaran, peringkat, skor dan rekod') },
  ] },
];

export function Shell({ children }: { children: ReactNode }) {
  const { x, l } = useLang();
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#content" className="btn btn-primary fixed left-3 top-3 z-[70] -translate-y-20 focus:translate-y-0">{x('Skip to content', 'Langkau ke kandungan')}</a>
      <Header />
      <main id="content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <footer className="relative z-10 border-t border-line bg-panel">
        <div className="wrap flex flex-wrap justify-between gap-x-16 gap-y-8 py-10">
          <div className="max-w-sm"><Logo /><p className="mt-3 text-sm text-muted">{x('An educational simulator. Part names are fictional, and temperatures, power and performance figures are estimates.', 'Simulator pendidikan. Nama bahagian adalah rekaan, dan angka suhu, kuasa serta prestasi adalah anggaran.')}</p></div>
          <nav aria-label={x('All pages', 'Semua halaman')} className="flex max-w-2xl flex-wrap gap-x-6 gap-y-2 text-sm">
            {[...NAV.flatMap((g) => g.items), { href: '/settings', name: t('Settings', 'Tetapan') }, { href: '/about', name: t('About and credits', 'Perihal dan kredit') }].map((i) => <Link key={i.href} href={i.href} className="hover:underline">{l(i.name)}</Link>)}
          </nav>
        </div>
      </footer>
    </div>
  );
}

function Header() {
  const { x, l, lang } = useLang(); const path = usePathname(); const theme = useSettings((s) => s.theme); const set = useSettings((s) => s.set);
  const [open, setOpen] = useState<string | null>(null); const [menu, setMenu] = useState(false); const ref = useRef<HTMLElement>(null);
  useEffect(() => { setOpen(null); setMenu(false); }, [path]);
  useEffect(() => {
    if (!open && !menu) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) { setOpen(null); setMenu(false); } };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (open) document.getElementById(`nav-${open}`)?.focus(); setOpen(null); setMenu(false); } };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open, menu]);
  const here = (href: string) => path === href || path.startsWith(`${href}/`);
  const entry = (i: Item) => (
    <Link key={i.href} href={i.href} aria-current={here(i.href) ? 'page' : undefined} className="block rounded-sm px-3 py-2 hover:bg-surface aria-[current=page]:bg-surface"><span className="block font-semibold">{l(i.name)}</span><span className="block text-sm text-muted">{l(i.about)}</span></Link>
  );
  return (
    <header ref={ref} className="sticky top-0 z-50 border-b border-line bg-[color-mix(in_oklab,var(--bg)_82%,transparent)] backdrop-blur-lg">
      <div className="wrap flex h-16 items-center gap-6">
        <Link href="/" className="rounded-sm" aria-label={x('PC Academy home', 'Laman utama PC Academy')}><Logo /></Link>
        <nav aria-label={x('Main', 'Utama')} className="hidden gap-1 lg:flex">
          {NAV.map((g) => (
            <div key={g.id} className="relative">
              <button type="button" id={`nav-${g.id}`} aria-expanded={open === g.id} aria-controls={`menu-${g.id}`} onClick={() => setOpen(open === g.id ? null : g.id)} className={`flex items-center gap-1.5 rounded-sm px-3 py-2 text-[0.95rem] font-semibold hover:text-text ${open === g.id || g.items.some((i) => here(i.href)) ? 'text-text' : 'text-muted'}`}>{l(g.name)}<svg viewBox="0 0 12 12" className={`size-3 transition-transform ${open === g.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m2 4 4 4 4-4" /></svg></button>
              {open === g.id && <div id={`menu-${g.id}`} className="absolute left-0 top-full mt-2 w-80 rounded-md border border-line bg-panel p-2 shadow-2xl">{g.items.map(entry)}</div>}
            </div>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" className="btn btn-sm btn-quiet" onClick={() => set({ lang: lang === 'en' ? 'ms' : 'en' })} lang={lang === 'en' ? 'ms' : 'en'} data-testid="language">{lang === 'en' ? 'Bahasa Melayu' : 'English'}</button>
          <button type="button" className="btn btn-sm btn-quiet hidden sm:inline-flex" onClick={() => set({ theme: theme === 'dark' ? 'light' : 'dark' })} data-testid="theme">{theme === 'dark' ? x('Light theme', 'Tema cerah') : x('Dark theme', 'Tema gelap')}</button>
          <Link href="/settings" className="btn btn-sm btn-quiet hidden sm:inline-flex">{x('Settings', 'Tetapan')}</Link>
          <button type="button" className="btn btn-sm lg:hidden" aria-expanded={menu} aria-controls="menu-all" onClick={() => setMenu(!menu)}>{menu ? x('Close', 'Tutup') : x('Menu', 'Menu')}</button>
        </div>
      </div>
      {menu && (
        <nav id="menu-all" aria-label={x('Main', 'Utama')} className="scroll-thin max-h-[calc(100dvh-4rem)] space-y-5 overflow-y-auto border-t border-line bg-panel px-3 py-5 lg:hidden">
          {NAV.map((g) => <div key={g.id}><h2 className="px-3 pb-1 text-sm font-semibold text-muted">{l(g.name)}</h2>{g.items.map(entry)}</div>)}
          <div className="flex gap-2 px-3"><button type="button" className="btn btn-sm" onClick={() => set({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? x('Light theme', 'Tema cerah') : x('Dark theme', 'Tema gelap')}</button><Link href="/settings" className="btn btn-sm">{x('Settings', 'Tetapan')}</Link><Link href="/about" className="btn btn-sm">{x('About', 'Perihal')}</Link></div>
        </nav>
      )}
    </header>
  );
}
