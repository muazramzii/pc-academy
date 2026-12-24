import type { Metadata } from 'next';
import { NotFound } from '@/components/NotFound';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = { title: 'Page not found' };

export default function Page() { return <Shell><NotFound /></Shell>; }
