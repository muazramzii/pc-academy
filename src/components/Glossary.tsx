'use client';
import Link from 'next/link';
import { useState } from 'react';
import { glossary, TOPICS, type Topic } from '@/data/glossary';
import { getLesson } from '@/data/lessons';
import { useLang } from '@/store/settings';
import { PageHead } from './ui';

export function Glossary() {
  const { x, l, lang } = useLang(); const [q, setQ] = useState(''); const [topic, setTopic] = useState<Topic | 'all'>('all');
  const find = q.trim().toLowerCase();
  const list = glossary.filter((t) => (topic === 'all' || t.topic === topic) && (!find || [t.term.en, t.term.ms, t.def[lang]].some((s) => s.toLowerCase().includes(find)))).sort((a, b) => a.term[lang].localeCompare(b.term[lang], lang, { numeric: true }));
  return (
    <>
      <PageHead title={x('Hardware glossary', 'Glosari perkakasan')}>{x('Short definitions of the words used in PC Academy.', 'Takrifan ringkas bagi perkataan yang digunakan dalam PC Academy.')}</PageHead>
      <div className="wrap pb-24">
        <div className="sticky top-16 z-10 -mx-1 flex flex-wrap items-end gap-3 bg-bg px-1 py-3">
          <label className="block min-w-56 flex-1 text-sm font-semibold">{x('Search', 'Cari')}<input type="search" className="field mt-1.5" value={q} onChange={(e) => setQ(e.target.value)} placeholder={x('For example, EPS or throttling', 'Contohnya, EPS atau pendikitan')} /></label>
          <label className="block min-w-56 text-sm font-semibold">{x('Topic', 'Topik')}<select className="field mt-1.5" value={topic} onChange={(e) => setTopic(e.target.value as Topic | 'all')}><option value="all">{x('All topics', 'Semua topik')}</option>{TOPICS.map((t) => <option key={t.id} value={t.id}>{l(t.name)}</option>)}</select></label>
          <p role="status" className="w-full text-sm text-muted md:w-auto md:pb-2.5" data-testid="term-count">{x(`${list.length} terms`, `${list.length} istilah`)}</p>
        </div>
        {list.length ? (
          <dl className="mt-4 divide-y divide-line border-y border-line">
            {list.map((t) => { const s = t.lesson ? getLesson(t.lesson) : null; return (
              <div key={t.id} data-term={t.id} className="grid gap-x-10 gap-y-1 py-4 md:grid-cols-[16rem_1fr]">
                <dt className="font-semibold">{l(t.term)}{t.term.en !== t.term.ms && <span lang={lang === 'en' ? 'ms' : 'en'} className="block text-sm font-normal text-muted">{lang === 'en' ? t.term.ms : t.term.en}</span>}</dt>
                <dd className="max-w-prose">{l(t.def)}{s && <Link href={`/academy/${s.id}`} className="link mt-1 block w-fit text-sm">{x('Lesson', 'Pelajaran')}: {l(s.title)}</Link>}</dd>
              </div>); })}
          </dl>
        ) : <div className="mt-6 border-y border-line py-10"><p className="font-semibold">{x(`No term matches “${q}”.`, `Tiada istilah sepadan dengan “${q}”.`)}</p><p className="mt-1 text-muted">{x('Check the spelling, or search in all topics.', 'Semak ejaan, atau cari dalam semua topik.')}</p><button type="button" className="btn btn-sm mt-4" onClick={() => { setQ(''); setTopic('all'); }}>{x('Show every term', 'Tunjuk semua istilah')}</button></div>}
      </div>
    </>
  );
}
