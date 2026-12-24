'use client';
import Link from 'next/link';
import { useLang } from '@/store/settings';

export function NotFound() {
  const { x } = useLang();
  return (
    <div className="wrap py-24">
      <h1 className="text-4xl">{x('This page does not exist', 'Halaman ini tidak wujud')}</h1>
      <p className="mt-4 max-w-prose text-muted">{x('The address may be mistyped, or the page has moved. Your saved progress is not affected.', 'Alamat mungkin tersalah taip, atau halaman telah berpindah. Kemajuan yang disimpan tidak terjejas.')}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">{x('Go to the home page', 'Ke halaman utama')}</Link>
        <Link href="/academy" className="btn">{x('Open the academy', 'Buka akademi')}</Link>
      </div>
    </div>
  );
}
