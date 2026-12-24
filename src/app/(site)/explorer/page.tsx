import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Explorer } from '@/components/Explorer';

export const metadata: Metadata = { title: 'Hardware explorer', description: 'Inspect, take apart and compare computer parts in 3D.' };
export default function Page() { return <Suspense><Explorer /></Suspense>; }
